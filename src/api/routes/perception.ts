import type { Env } from '../../types';
import { D1AgentRepository } from '../../core/agent/AgentRepository';
import { D1MemoryRepository } from '../../core/memory/MemoryRepository';
import { PerceptionEngine } from '../../core/perception/PerceptionEngine';
import { MemoryStream } from '../../core/memory/MemoryStream';
import { VectorStore } from '../../infrastructure/vector/VectorStore';
import { EmbeddingService } from '../../infrastructure/ai/EmbeddingService';
import { ChatService } from '../../infrastructure/ai/ChatService';
import { MemoryBuilder } from '../../core/memory/Memory';
import { jsonResponse } from '../../utils/helpers';

/**
 * Create MemoryStream instance (internal helper)
 */
async function createMemoryStream(env: Env, chatService: ChatService): Promise<MemoryStream> {
    const vectorStore = new VectorStore(env.VECTOR_KV);
    await vectorStore.initialize();
    const memoryRepository = new D1MemoryRepository(env.DB);
    const embeddingService = new EmbeddingService();
    return new MemoryStream(vectorStore, memoryRepository, embeddingService, chatService);
}

/**
 * POST /api/agents/:agentId/perceive - Trigger perception
 */
export async function perceiveEnvironment(request: Request, env: Env, agentId: string): Promise<Response> {
    try {
        // Get agent
        const agentRepo = new D1AgentRepository(env.DB);
        const agent = await agentRepo.findById(agentId);

        if (!agent) {
            return jsonResponse({
                success: false,
                error: 'Agent not found'
            }, 404);
        }

        // Create perception engine
        const chatService = new ChatService(env.AI_BACKEND);
        const perceptionEngine = new PerceptionEngine(agentRepo, chatService);

        // Perceive environment
        const result = await perceptionEngine.perceive(agent);

        // Convert important observations to memories
        const memoryStream = await createMemoryStream(env, chatService);

        const savedMemories = [];
        for (const obs of result.observations) {
            if (obs.importance >= 5) {
                const memory = MemoryBuilder.observation(agentId, obs.description, obs.importance);
                await memoryStream.addMemory(memory);
                savedMemories.push(memory);
            }
        }

        return jsonResponse({
            success: true,
            data: {
                perceptions: result,
                memoriesSaved: savedMemories.length
            },
            message: `Perceived ${result.observations.length} observations, saved ${savedMemories.length} as memories`
        });
    } catch (error) {
        console.error('[API] Perceive environment error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to perceive environment'
        }, 500);
    }
}

/**
 * POST /api/agents/:agentId/observe - Observe a specific event
 */
export async function observeEvent(request: Request, env: Env, agentId: string): Promise<Response> {
    try {
        const body = await request.json() as any;

        if (!body.event) {
            return jsonResponse({
                success: false,
                error: 'Missing required field: event'
            }, 400);
        }

        // Get agent
        const agentRepo = new D1AgentRepository(env.DB);
        const agent = await agentRepo.findById(agentId);

        if (!agent) {
            return jsonResponse({
                success: false,
                error: 'Agent not found'
            }, 404);
        }

        // Create observation
        const chatService = new ChatService(env.AI_BACKEND);
        const perceptionEngine = new PerceptionEngine(agentRepo, chatService);
        const observation = await perceptionEngine.observeEvent(agent, body.event);

        // Save as memory if important
        if (observation.importance >= 5) {
            const memoryStream = await createMemoryStream(env, chatService);

            const memory = MemoryBuilder.observation(agentId, observation.description, observation.importance);
            await memoryStream.addMemory(memory);

            return jsonResponse({
                success: true,
                data: {
                    observation,
                    memory
                },
                message: 'Event observed and saved as memory'
            }, 201);
        }

        return jsonResponse({
            success: true,
            data: { observation },
            message: 'Event observed (not saved as memory due to low importance)'
        });
    } catch (error) {
        console.error('[API] Observe event error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to observe event'
        }, 500);
    }
}
