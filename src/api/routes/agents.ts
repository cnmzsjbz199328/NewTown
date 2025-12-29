import type { Env, AgentState } from '../../types';
import { D1AgentRepository } from '../../core/agent/AgentRepository';
import { Agent } from '../../core/agent/Agent';
import { jsonResponse, generateId } from '../../utils/helpers';

/**
 * GET /api/agents - List all agents
 */
export async function listAgents(request: Request, env: Env): Promise<Response> {
    try {
        const repository = new D1AgentRepository(env.DB);
        const agents = await repository.findAll();

        return jsonResponse({
            success: true,
            data: agents,
            count: agents.length
        });
    } catch (error) {
        console.error('[API] List agents error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to list agents'
        }, 500);
    }
}

/**
 * GET /api/agents/:id - Get agent by ID
 */
export async function getAgent(request: Request, env: Env, id: string): Promise<Response> {
    try {
        const repository = new D1AgentRepository(env.DB);
        const agent = await repository.findById(id);

        if (!agent) {
            return jsonResponse({
                success: false,
                error: 'Agent not found'
            }, 404);
        }

        return jsonResponse({
            success: true,
            data: agent
        });
    } catch (error) {
        console.error('[API] Get agent error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to get agent'
        }, 500);
    }
}

/**
 * POST /api/agents - Create new agent
 */
export async function createAgent(request: Request, env: Env): Promise<Response> {
    try {
        const body = await request.json() as any;

        // Validate required fields
        if (!body.name || !body.description) {
            return jsonResponse({
                success: false,
                error: 'Missing required fields: name, description'
            }, 400);
        }

        // Create agent state
        const now = Date.now();
        const agentState: AgentState = {
            id: generateId(),
            name: body.name,
            description: body.description,
            location: body.location || { x: 0, y: 0 },
            status: 'idle',
            emotionalState: body.emotionalState || { happiness: 5, energy: 8 },
            createdAt: now,
            updatedAt: now
        };

        // Save to database
        const repository = new D1AgentRepository(env.DB);
        await repository.save(agentState);

        return jsonResponse({
            success: true,
            data: agentState,
            message: 'Agent created successfully'
        }, 201);
    } catch (error) {
        console.error('[API] Create agent error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to create agent'
        }, 500);
    }
}

/**
 * PATCH /api/agents/:id - Update agent
 */
export async function updateAgent(request: Request, env: Env, id: string): Promise<Response> {
    try {
        const body = await request.json() as any;
        const repository = new D1AgentRepository(env.DB);

        // Get existing agent
        const existingAgent = await repository.findById(id);
        if (!existingAgent) {
            return jsonResponse({
                success: false,
                error: 'Agent not found'
            }, 404);
        }

        // Update fields
        const updatedAgent: AgentState = {
            ...existingAgent,
            name: body.name || existingAgent.name,
            description: body.description || existingAgent.description,
            location: body.location || existingAgent.location,
            status: body.status || existingAgent.status,
            emotionalState: body.emotionalState || existingAgent.emotionalState,
            updatedAt: Date.now()
        };

        await repository.update(updatedAgent);

        return jsonResponse({
            success: true,
            data: updatedAgent,
            message: 'Agent updated successfully'
        });
    } catch (error) {
        console.error('[API] Update agent error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to update agent'
        }, 500);
    }
}

/**
 * PATCH /api/agents/:id/action - Update agent action
 */
export async function updateAgentAction(request: Request, env: Env, id: string): Promise<Response> {
    try {
        const body = await request.json() as any;
        const repository = new D1AgentRepository(env.DB);

        // Get existing agent
        const agentState = await repository.findById(id);
        if (!agentState) {
            return jsonResponse({
                success: false,
                error: 'Agent not found'
            }, 404);
        }

        // Create agent instance
        const agent = new Agent(agentState);

        // Set action
        if (body.action) {
            agent.setAction(body.action);
        } else {
            agent.clearAction();
        }

        // Save updated state
        await repository.update(agent.getState());

        return jsonResponse({
            success: true,
            data: agent.toJSON(),
            message: 'Agent action updated successfully'
        });
    } catch (error) {
        console.error('[API] Update agent action error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to update agent action'
        }, 500);
    }
}

/**
 * DELETE /api/agents/:id - Delete agent
 */
export async function deleteAgent(request: Request, env: Env, id: string): Promise<Response> {
    try {
        const repository = new D1AgentRepository(env.DB);

        // Check if agent exists
        const agent = await repository.findById(id);
        if (!agent) {
            return jsonResponse({
                success: false,
                error: 'Agent not found'
            }, 404);
        }

        await repository.delete(id);

        return jsonResponse({
            success: true,
            message: 'Agent deleted successfully'
        });
    } catch (error) {
        console.error('[API] Delete agent error:', error);
        return jsonResponse({
            success: false,
            error: 'Failed to delete agent'
        }, 500);
    }
}
