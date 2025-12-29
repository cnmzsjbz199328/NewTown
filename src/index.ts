import type { Env } from './types';
import { jsonResponse } from './utils/helpers';
import { listAgents, getAgent, createAgent, updateAgent, updateAgentAction, deleteAgent } from './api/routes/agents';
import { getMemories, addMemory, searchMemories, generateReflection, getMemorySummary } from './api/routes/memories';
import { generateDailyPlan, getPlan, getTodayPlan, decomposeActivity } from './api/routes/planning';
import { perceiveEnvironment, observeEvent } from './api/routes/perception';

import { VectorStore } from './infrastructure/vector/VectorStore';

export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        const url = new URL(request.url);
        const path = url.pathname;
        const method = request.method;

        // Initialize VectorStore (load from KV)
        // This is necessary because Workers are stateless
        const vectorStore = new VectorStore(env.VECTOR_KV);
        await vectorStore.initialize();

        // CORS preflight
        if (method === 'OPTIONS') {
            return new Response(null, {
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type'
                }
            });
        }

        // Health check
        if (path === '/health') {
            return jsonResponse({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.2' });
        }

        // Root
        if (path === '/' || path === '') {
            return jsonResponse({
                name: 'AI Town Backend',
                message: 'Running with Manual Router',
                endpoints: {
                    health: 'GET /health',
                    agents: 'GET /api/agents',
                    health_check: 'GET /health'
                }
            });
        }

        // API Routes - Agents
        if (path === '/api/agents') {
            if (method === 'GET') return listAgents(request, env);
            if (method === 'POST') return createAgent(request, env);
        }

        const agentMatch = path.match(/^\/api\/agents\/([^/]+)$/);
        if (agentMatch) {
            const id = agentMatch[1];
            if (method === 'GET') return getAgent(request, env, id);
            if (method === 'PATCH') return updateAgent(request, env, id);
            if (method === 'DELETE') return deleteAgent(request, env, id);
        }

        const actionMatch = path.match(/^\/api\/agents\/([^/]+)\/action$/);
        if (actionMatch && method === 'PATCH') {
            return updateAgentAction(request, env, actionMatch[1]);
        }

        // API Routes - Memories
        const memoriesMatch = path.match(/^\/api\/agents\/([^/]+)\/memories$/);
        if (memoriesMatch) {
            if (method === 'GET') return getMemories(request, env, memoriesMatch[1]);
            if (method === 'POST') return addMemory(request, env, memoriesMatch[1]);
        }

        const memorySearchMatch = path.match(/^\/api\/agents\/([^/]+)\/memories\/search$/);
        if (memorySearchMatch && method === 'POST') {
            return searchMemories(request, env, memorySearchMatch[1]);
        }

        const memoryReflectMatch = path.match(/^\/api\/agents\/([^/]+)\/memories\/reflect$/);
        if (memoryReflectMatch && method === 'POST') {
            return generateReflection(request, env, memoryReflectMatch[1]);
        }

        const memorySummaryMatch = path.match(/^\/api\/agents\/([^/]+)\/memories\/summary$/);
        if (memorySummaryMatch && method === 'GET') {
            return getMemorySummary(request, env, memorySummaryMatch[1]);
        }

        // API Routes - Planning
        const planMatch = path.match(/^\/api\/agents\/([^/]+)\/plan$/);
        if (planMatch) {
            if (method === 'POST') return generateDailyPlan(request, env, planMatch[1]);
            if (method === 'GET') return getTodayPlan(request, env, planMatch[1]);
        }

        const planDateMatch = path.match(/^\/api\/agents\/([^/]+)\/plan\/([^/]+)$/);
        if (planDateMatch && method === 'GET') {
            return getPlan(request, env, planDateMatch[1], planDateMatch[2]);
        }

        const decomposeMatch = path.match(/^\/api\/agents\/([^/]+)\/plan\/decompose$/);
        if (decomposeMatch && method === 'POST') {
            return decomposeActivity(request, env, decomposeMatch[1]);
        }

        // API Routes - Perception
        const perceiveMatch = path.match(/^\/api\/agents\/([^/]+)\/perceive$/);
        if (perceiveMatch && method === 'POST') {
            return perceiveEnvironment(request, env, perceiveMatch[1]);
        }

        const observeMatch = path.match(/^\/api\/agents\/([^/]+)\/observe$/);
        if (observeMatch && method === 'POST') {
            return observeEvent(request, env, observeMatch[1]);
        }



        // Not Found
        return jsonResponse({ error: 'Not found', path, method }, 404);
    }
};
