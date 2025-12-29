import type { Memory, RetrievalQuery } from '../../types';
import type { IMemoryRepository } from '../../types';
import { VectorStore } from '../../infrastructure/vector/VectorStore';
import { EmbeddingService } from '../../infrastructure/ai/EmbeddingService';
import { ChatService } from '../../infrastructure/ai/ChatService';
import { MemoryBuilder } from './Memory';
import { PromptTemplates } from '../../utils/prompt-templates';
import { calculateTimeDecay, extractJson } from '../../utils/helpers';

/**
 * Memory Stream - Manages memory retrieval, scoring, and reflection generation
 */
export class MemoryStream {
    constructor(
        private vectorStore: VectorStore,
        private repository: IMemoryRepository,
        private embeddingService: EmbeddingService,
        private chatService: ChatService
    ) { }

    /**
     * Add a memory to the stream
     */
    async addMemory(memory: Memory): Promise<void> {
        // Generate embedding if not provided
        if (!memory.embedding) {
            memory.embedding = await this.embeddingService.embed(memory.content);
        }

        // Save to database
        await this.repository.save(memory);

        // Add to vector store
        await this.vectorStore.add(memory.id, memory.embedding, {
            agentId: memory.agentId,
            timestamp: memory.timestamp,
            importance: memory.importance,
            type: memory.type
        });

        console.log(`[MemoryStream] Added memory: ${memory.id}`);
    }

    /**
     * Retrieve relevant memories based on query
     */
    async retrieve(query: RetrievalQuery): Promise<Memory[]> {
        const {
            agentId,
            query: queryText,
            topK = 10,
            minImportance = 0,
            timeDecay = true
        } = query;

        // Generate query embedding
        const queryEmbedding = await this.embeddingService.embed(queryText);

        // Search vector store with agent filter
        const vectorResults = await this.vectorStore.searchWithFilter(
            queryEmbedding,
            topK * 2, // Get more results for filtering
            (metadata: any) => metadata?.agentId === agentId
        );

        // Fetch full memories from database
        const memoryPromises = vectorResults.map(result =>
            this.repository.findById(result.id)
        );
        const memories = (await Promise.all(memoryPromises)).filter(
            (m): m is Memory => m !== null
        );

        // Score and rank memories
        const scoredMemories = memories.map(memory => {
            const vectorResult = vectorResults.find(r => r.id === memory.id);
            const relevanceScore = vectorResult?.score || 0;

            // Calculate time decay if enabled
            const timeScore = timeDecay
                ? calculateTimeDecay(memory.timestamp, Date.now())
                : 1;

            // Normalize importance (0-1)
            const importanceScore = memory.importance / 10;

            // Combined score: weighted average
            const combinedScore = (
                relevanceScore * 0.5 +
                importanceScore * 0.3 +
                timeScore * 0.2
            );

            return {
                memory,
                score: combinedScore
            };
        });

        // Filter by minimum importance and sort by score
        const filtered = scoredMemories
            .filter(item => item.memory.importance >= minImportance)
            .sort((a, b) => b.score - a.score)
            .slice(0, topK);

        return filtered.map(item => item.memory);
    }

    /**
     * Generate reflection based on recent memories
     */
    async generateReflection(agentId: string): Promise<Memory> {
        // Get recent high-importance memories
        const recentMemories = await this.repository.findRecent(agentId, 24); // Last 24 hours
        const highImportance = recentMemories
            .filter(m => m.importance >= 5)
            .slice(0, 20);

        if (highImportance.length === 0) {
            throw new Error('Not enough memories to generate reflection');
        }

        // Generate reflection using LLM
        const prompt = PromptTemplates.reflection(highImportance);
        const response = await this.chatService.ask(prompt, 'medium');

        // Parse reflection
        const parsed = extractJson(response);
        const reflections = parsed.reflections || [];

        if (reflections.length === 0) {
            throw new Error('Failed to generate reflections');
        }

        // Create reflection memory (combine all reflections)
        const reflectionContent = reflections.join(' ');
        const reflection = MemoryBuilder.reflection(agentId, reflectionContent, 8);

        // Link to source memories
        reflection.relatedMemories = highImportance.map(m => m.id);

        // Add to stream
        await this.addMemory(reflection);

        console.log(`[MemoryStream] Generated reflection for agent: ${agentId}`);
        return reflection;
    }

    /**
     * Get memory summary for an agent
     */
    async getSummary(agentId: string, hours: number = 24): Promise<{
        total: number;
        byType: Record<string, number>;
        avgImportance: number;
        recent: Memory[];
    }> {
        const recentMemories = await this.repository.findRecent(agentId, hours);
        const total = await this.repository.count(agentId);

        const byType: Record<string, number> = {
            observation: 0,
            reflection: 0,
            plan: 0
        };

        let totalImportance = 0;

        for (const memory of recentMemories) {
            byType[memory.type]++;
            totalImportance += memory.importance;
        }

        const avgImportance = recentMemories.length > 0
            ? totalImportance / recentMemories.length
            : 0;

        return {
            total,
            byType,
            avgImportance,
            recent: recentMemories.slice(0, 10)
        };
    }

    /**
     * Find related memories
     */
    async findRelated(memoryId: string, topK: number = 5): Promise<Memory[]> {
        const memory = await this.repository.findById(memoryId);

        if (!memory || !memory.embedding) {
            return [];
        }

        // Search for similar memories
        const results = await this.vectorStore.searchWithFilter(
            memory.embedding,
            topK + 1, // +1 to exclude the query memory itself
            (metadata: any) => metadata?.agentId === memory.agentId
        );

        // Fetch memories and exclude the query memory
        const memoryPromises = results
            .filter(r => r.id !== memoryId)
            .slice(0, topK)
            .map(result => this.repository.findById(result.id));

        const memories = await Promise.all(memoryPromises);
        return memories.filter((m): m is Memory => m !== null);
    }
}
