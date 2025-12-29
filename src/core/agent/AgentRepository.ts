import type { IAgentRepository, AgentState, Location } from '../../types';
import { Agent } from './Agent';
import { calculateDistance } from '../../utils/helpers';

/**
 * D1-backed Agent Repository
 */
export class D1AgentRepository implements IAgentRepository {
    constructor(private db: D1Database) { }

    /**
     * Save a new agent
     */
    async save(agentState: AgentState): Promise<void> {
        const stmt = this.db.prepare(`
      INSERT INTO agents (
        id, name, description, location_x, location_y, 
        status, state, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

        await stmt.bind(
            agentState.id,
            agentState.name,
            agentState.description,
            agentState.location.x,
            agentState.location.y,
            agentState.status,
            JSON.stringify({
                currentAction: agentState.currentAction,
                emotionalState: agentState.emotionalState
            }),
            agentState.createdAt,
            agentState.updatedAt
        ).run();

        console.log(`[AgentRepository] Saved agent: ${agentState.id}`);
    }

    /**
     * Find agent by ID
     */
    async findById(id: string): Promise<AgentState | null> {
        const stmt = this.db.prepare('SELECT * FROM agents WHERE id = ?');
        const result = await stmt.bind(id).first();

        if (!result) {
            return null;
        }

        return this.rowToAgentState(result);
    }

    /**
     * Find agents near a location
     */
    async findByLocation(location: Location, radius: number): Promise<AgentState[]> {
        // Get all agents and filter by distance
        // Note: For better performance with large datasets, consider using spatial indexes
        const stmt = this.db.prepare('SELECT * FROM agents');
        const results = await stmt.all();

        const agents: AgentState[] = [];

        for (const row of results.results) {
            const agent = this.rowToAgentState(row);
            const distance = calculateDistance(location, agent.location);

            if (distance <= radius) {
                agents.push(agent);
            }
        }

        return agents;
    }

    /**
     * Find all agents
     */
    async findAll(): Promise<AgentState[]> {
        const stmt = this.db.prepare('SELECT * FROM agents ORDER BY created_at DESC');
        const results = await stmt.all();

        return results.results.map(row => this.rowToAgentState(row));
    }

    /**
     * Update an existing agent
     */
    async update(agentState: AgentState): Promise<void> {
        const stmt = this.db.prepare(`
      UPDATE agents 
      SET name = ?, description = ?, location_x = ?, location_y = ?,
          status = ?, state = ?, updated_at = ?
      WHERE id = ?
    `);

        await stmt.bind(
            agentState.name,
            agentState.description,
            agentState.location.x,
            agentState.location.y,
            agentState.status,
            JSON.stringify({
                currentAction: agentState.currentAction,
                emotionalState: agentState.emotionalState
            }),
            agentState.updatedAt,
            agentState.id
        ).run();

        console.log(`[AgentRepository] Updated agent: ${agentState.id}`);
    }

    /**
     * Delete an agent
     */
    async delete(id: string): Promise<void> {
        const stmt = this.db.prepare('DELETE FROM agents WHERE id = ?');
        await stmt.bind(id).run();
        console.log(`[AgentRepository] Deleted agent: ${id}`);
    }

    /**
     * Count total agents
     */
    async count(): Promise<number> {
        const stmt = this.db.prepare('SELECT COUNT(*) as count FROM agents');
        const result = await stmt.first<{ count: number }>();
        return result?.count || 0;
    }

    /**
     * Find agents by status
     */
    async findByStatus(status: AgentState['status']): Promise<AgentState[]> {
        const stmt = this.db.prepare('SELECT * FROM agents WHERE status = ?');
        const results = await stmt.bind(status).all();
        return results.results.map(row => this.rowToAgentState(row));
    }

    /**
     * Convert database row to AgentState
     */
    private rowToAgentState(row: any): AgentState {
        const state = row.state ? JSON.parse(row.state as string) : {};

        return {
            id: row.id as string,
            name: row.name as string,
            description: row.description as string,
            location: {
                x: row.location_x as number,
                y: row.location_y as number
            },
            status: row.status as AgentState['status'],
            currentAction: state.currentAction,
            emotionalState: state.emotionalState || { happiness: 5, energy: 5 },
            createdAt: row.created_at as number,
            updatedAt: row.updated_at as number
        };
    }
}
