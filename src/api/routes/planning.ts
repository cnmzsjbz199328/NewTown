import type { Env, DailyPlan } from '../../types';
import { D1AgentRepository } from '../../core/agent/AgentRepository';
import { DailyPlanner } from '../../core/planning/DailyPlanner';
import { ActionDecomposer } from '../../core/planning/ActionDecomposer';
import { MemoryStream } from '../../core/memory/MemoryStream';
import { D1MemoryRepository } from '../../core/memory/MemoryRepository';
import { VectorStore } from '../../infrastructure/vector/VectorStore';
import { EmbeddingService } from '../../infrastructure/ai/EmbeddingService';
import { ChatService } from '../../infrastructure/ai/ChatService';
import { jsonResponse } from '../../utils/helpers';

/**
 * Create DailyPlanner instance
 */
async function createDailyPlanner(env: Env): Promise<DailyPlanner> {
    const chatService = new ChatService(env.AI_BACKEND);
    const vectorStore = new VectorStore(env.VECTOR_KV);
    await vectorStore.initialize();
    const memoryRepository = new D1MemoryRepository(env.DB);
    const embeddingService = new EmbeddingService();
    const memoryStream = new MemoryStream(vectorStore, memoryRepository, embeddingService, chatService);

    return new DailyPlanner(chatService, memoryStream);
}

/**
 * POST /api/agents/:agentId/plan - Generate daily plan
 */
export async function generateDailyPlan(request: Request, env: Env, agentId: string): Promise<Response> {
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

        // Generate plan
        const planner = await createDailyPlanner(env);
        const plan = await planner.generatePlan(agent);

        // Cache plan in KV
        const cacheKey = `plan:${agentId}:${plan.date}`;
        await env.PLANS_KV.put(cacheKey, JSON.stringify(plan), {
            expirationTtl: 86400 * 7 // 7 days
        });

        return jsonResponse({
            success: true,
            data: plan,
            message: 'Daily plan generated successfully'
        }, 201);
    } catch (error) {
        console.error('[API] Generate daily plan error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to generate daily plan'
        }, 500);
    }
}

/**
 * GET /api/agents/:agentId/plan/:date - Get cached plan
 */
export async function getPlan(request: Request, env: Env, agentId: string, date: string): Promise<Response> {
    try {
        const cacheKey = `plan:${agentId}:${date}`;
        const cached = await env.PLANS_KV.get(cacheKey);

        if (!cached) {
            return jsonResponse({
                success: false,
                error: 'Plan not found'
            }, 404);
        }

        const plan = JSON.parse(cached) as DailyPlan;

        return jsonResponse({
            success: true,
            data: plan
        });
    } catch (error) {
        console.error('[API] Get plan error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to get plan'
        }, 500);
    }
}

/**
 * GET /api/agents/:agentId/plan - Get today's plan
 */
export async function getTodayPlan(request: Request, env: Env, agentId: string): Promise<Response> {
    const today = new Date().toISOString().split('T')[0];
    return getPlan(request, env, agentId, today);
}

/**
 * POST /api/agents/:agentId/plan/decompose - Decompose activity into actions
 */
export async function decomposeActivity(request: Request, env: Env, agentId: string): Promise<Response> {
    try {
        const body = await request.json() as any;

        if (!body.activity) {
            return jsonResponse({
                success: false,
                error: 'Missing required field: activity'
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

        // Create schedule item
        const scheduleItem = {
            time: body.time || '00:00',
            duration: body.duration || 60,
            activity: body.activity,
            location: body.location || 'unknown'
        };

        // Decompose
        const chatService = new ChatService(env.AI_BACKEND);
        const decomposer = new ActionDecomposer(chatService);
        const actions = await decomposer.decompose(scheduleItem, agent);

        return jsonResponse({
            success: true,
            data: actions,
            count: actions.length
        });
    } catch (error) {
        console.error('[API] Decompose activity error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to decompose activity'
        }, 500);
    }
}
