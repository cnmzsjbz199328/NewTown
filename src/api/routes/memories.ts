import type { Env, Memory } from '../../types';
import { D1MemoryRepository } from '../../core/memory/MemoryRepository';
import { MemoryStream } from '../../core/memory/MemoryStream';
import { VectorStore } from '../../infrastructure/vector/VectorStore';
import { EmbeddingService } from '../../infrastructure/ai/EmbeddingService';
import { ChatService } from '../../infrastructure/ai/ChatService';
import { MemoryBuilder } from '../../core/memory/Memory';
import { jsonResponse, generateId } from '../../utils/helpers';

/**
 * Create MemoryStream instance
 */
async function createMemoryStream(env: Env): Promise<MemoryStream> {
    const vectorStore = new VectorStore(env.VECTOR_KV);
    await vectorStore.initialize();
    const repository = new D1MemoryRepository(env.DB);
    const embeddingService = new EmbeddingService();
    const chatService = new ChatService(env.AI_BACKEND);

    return new MemoryStream(vectorStore, repository, embeddingService, chatService);
}

/**
 * GET /api/agents/:agentId/memories - Get agent memories
 */
export async function getMemories(request: Request, env: Env, agentId: string): Promise<Response> {
    try {
        const url = new URL(request.url);
        const limit = parseInt(url.searchParams.get('limit') || '50', 10);
        const type = url.searchParams.get('type') as Memory['type'] | null;

        const repository = new D1MemoryRepository(env.DB);

        let memories: Memory[];
        if (type) {
            memories = await repository.findByType(agentId, type, limit);
        } else {
            memories = await repository.findByAgent(agentId, limit);
        }

        return jsonResponse({
            success: true,
            data: memories,
            count: memories.length
        });
    } catch (error) {
        console.error('[API] Get memories error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to get memories'
        }, 500);
    }
}

/**
 * POST /api/agents/:agentId/memories - Add memory
 */
export async function addMemory(request: Request, env: Env, agentId: string): Promise<Response> {
    try {
        const body = await request.json() as any;

        // Validate required fields
        if (!body.content) {
            return jsonResponse({
                success: false,
                error: 'Missing required field: content'
            }, 400);
        }

        // Create memory
        const memory = MemoryBuilder.create(
            agentId,
            body.content,
            body.type || 'observation',
            body.importance || 5
        );

        // Add to memory stream (will generate embedding and save)
        const memoryStream = await createMemoryStream(env);
        await memoryStream.addMemory(memory);

        return jsonResponse({
            success: true,
            data: memory,
            message: 'Memory added successfully'
        }, 201);
    } catch (error) {
        console.error('[API] Add memory error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to add memory'
        }, 500);
    }
}

/**
 * POST /api/agents/:agentId/memories/search - Search memories
 */
export async function searchMemories(request: Request, env: Env, agentId: string): Promise<Response> {
    try {
        const body = await request.json() as any;

        if (!body.query) {
            return jsonResponse({
                success: false,
                error: 'Missing required field: query'
            }, 400);
        }

        const memoryStream = await createMemoryStream(env);

        const memories = await memoryStream.retrieve({
            agentId,
            query: body.query,
            topK: body.topK || 10,
            minImportance: body.minImportance || 0,
            timeDecay: body.timeDecay !== false
        });

        return jsonResponse({
            success: true,
            data: memories,
            count: memories.length
        });
    } catch (error) {
        console.error('[API] Search memories error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to search memories'
        }, 500);
    }
}

/**
 * POST /api/agents/:agentId/memories/reflect - Generate reflection
 */
export async function generateReflection(request: Request, env: Env, agentId: string): Promise<Response> {
    try {
        const memoryStream = await createMemoryStream(env);
        const reflection = await memoryStream.generateReflection(agentId);

        return jsonResponse({
            success: true,
            data: reflection,
            message: 'Reflection generated successfully'
        }, 201);
    } catch (error) {
        console.error('[API] Generate reflection error:', error);
        return jsonResponse({
            success: false,
            error: error instanceof Error ? error.message : 'Failed to generate reflection'
        }, 500);
    }
}

/**
 * GET /api/agents/:agentId/memories/summary - Get memory summary
 */
export async function getMemorySummary(request: Request, env: Env, agentId: string): Promise<Response> {
    try {
        const url = new URL(request.url);
        const hours = parseInt(url.searchParams.get('hours') || '24', 10);

        const memoryStream = await createMemoryStream(env);
        const summary = await memoryStream.getSummary(agentId, hours);

        return jsonResponse({
            success: true,
            data: summary
        });
    } catch (error) {
        console.error('[API] Get memory summary error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to get memory summary'
        }, 500);
    }
}
