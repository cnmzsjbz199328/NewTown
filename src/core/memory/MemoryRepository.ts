import type { IMemoryRepository, Memory } from '../../types';

/**
 * D1-backed Memory Repository
 */
export class D1MemoryRepository implements IMemoryRepository {
    constructor(private db: D1Database) { }

    /**
     * Save a new memory
     */
    async save(memory: Memory): Promise<void> {
        const stmt = this.db.prepare(`
      INSERT INTO memories (
        id, agent_id, content, type, importance, 
        timestamp, embedding, related_memories
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

        // Convert embedding array to blob
        const embeddingBlob = memory.embedding
            ? new Uint8Array(new Float32Array(memory.embedding).buffer)
            : null;

        const relatedMemoriesJson = memory.relatedMemories
            ? JSON.stringify(memory.relatedMemories)
            : null;

        await stmt.bind(
            memory.id,
            memory.agentId,
            memory.content,
            memory.type,
            memory.importance,
            memory.timestamp,
            embeddingBlob,
            relatedMemoriesJson
        ).run();

        console.log(`[MemoryRepository] Saved memory: ${memory.id} for agent: ${memory.agentId}`);
    }

    /**
     * Find memory by ID
     */
    async findById(id: string): Promise<Memory | null> {
        const stmt = this.db.prepare('SELECT * FROM memories WHERE id = ?');
        const result = await stmt.bind(id).first();

        if (!result) {
            return null;
        }

        return this.rowToMemory(result);
    }

    /**
     * Find memories by agent ID
     */
    async findByAgent(agentId: string, limit: number = 50): Promise<Memory[]> {
        const stmt = this.db.prepare(`
      SELECT * FROM memories 
      WHERE agent_id = ? 
      ORDER BY timestamp DESC 
      LIMIT ?
    `);

        const results = await stmt.bind(agentId, limit).all();
        return results.results.map(row => this.rowToMemory(row));
    }

    /**
     * Find recent memories within specified hours
     */
    async findRecent(agentId: string, hours: number): Promise<Memory[]> {
        const cutoffTime = Date.now() - (hours * 60 * 60 * 1000);

        const stmt = this.db.prepare(`
      SELECT * FROM memories 
      WHERE agent_id = ? AND timestamp >= ?
      ORDER BY timestamp DESC
    `);

        const results = await stmt.bind(agentId, cutoffTime).all();
        return results.results.map(row => this.rowToMemory(row));
    }

    /**
     * Update memory importance
     */
    async updateImportance(memoryId: string, score: number): Promise<void> {
        const stmt = this.db.prepare(`
      UPDATE memories 
      SET importance = ? 
      WHERE id = ?
    `);

        await stmt.bind(score, memoryId).run();
        console.log(`[MemoryRepository] Updated importance for memory: ${memoryId}`);
    }

    /**
     * Find memories by type
     */
    async findByType(agentId: string, type: Memory['type'], limit: number = 50): Promise<Memory[]> {
        const stmt = this.db.prepare(`
      SELECT * FROM memories 
      WHERE agent_id = ? AND type = ?
      ORDER BY timestamp DESC 
      LIMIT ?
    `);

        const results = await stmt.bind(agentId, type, limit).all();
        return results.results.map(row => this.rowToMemory(row));
    }

    /**
     * Find high-importance memories
     */
    async findHighImportance(agentId: string, minImportance: number = 7, limit: number = 20): Promise<Memory[]> {
        const stmt = this.db.prepare(`
      SELECT * FROM memories 
      WHERE agent_id = ? AND importance >= ?
      ORDER BY importance DESC, timestamp DESC 
      LIMIT ?
    `);

        const results = await stmt.bind(agentId, minImportance, limit).all();
        return results.results.map(row => this.rowToMemory(row));
    }

    /**
     * Delete old memories (cleanup)
     */
    async deleteOlderThan(agentId: string, days: number): Promise<number> {
        const cutoffTime = Date.now() - (days * 24 * 60 * 60 * 1000);

        const stmt = this.db.prepare(`
      DELETE FROM memories 
      WHERE agent_id = ? AND timestamp < ? AND importance < 5
    `);

        const result = await stmt.bind(agentId, cutoffTime).run();
        const deleted = result.meta.changes || 0;

        console.log(`[MemoryRepository] Deleted ${deleted} old memories for agent: ${agentId}`);
        return deleted;
    }

    /**
     * Count memories for an agent
     */
    async count(agentId: string): Promise<number> {
        const stmt = this.db.prepare('SELECT COUNT(*) as count FROM memories WHERE agent_id = ?');
        const result = await stmt.bind(agentId).first<{ count: number }>();
        return result?.count || 0;
    }

    /**
     * Convert database row to Memory
     */
    private rowToMemory(row: any): Memory {
        // Convert blob back to number array
        let embedding: number[] | undefined;
        if (row.embedding) {
            const buffer = row.embedding as ArrayBuffer;
            const float32Array = new Float32Array(buffer);
            embedding = Array.from(float32Array);
        }

        const relatedMemories = row.related_memories
            ? JSON.parse(row.related_memories as string)
            : undefined;

        return {
            id: row.id as string,
            agentId: row.agent_id as string,
            content: row.content as string,
            type: row.type as Memory['type'],
            importance: row.importance as number,
            timestamp: row.timestamp as number,
            embedding,
            relatedMemories
        };
    }
}
