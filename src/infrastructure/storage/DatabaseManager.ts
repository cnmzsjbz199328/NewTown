/**
 * Database Manager - Handles D1 database health checks
 * 
 * Note: Tables should be created via `wrangler d1 execute ai-town-db --file=./schema.sql`
 * before deployment. Creating tables at runtime can cause Worker timeouts.
 */
export class DatabaseManager {
    constructor(private db: D1Database) { }

    /**
     * Initialize - just verify database is accessible
     * Tables are pre-created via wrangler d1 execute
     */
    async initialize(): Promise<void> {
        const healthy = await this.healthCheck();
        if (healthy) {
            console.log('[DatabaseManager] Database is ready');
        } else {
            console.warn('[DatabaseManager] Database health check failed');
        }
    }

    /**
     * Check if database is ready
     */
    async healthCheck(): Promise<boolean> {
        try {
            const result = await this.db.prepare('SELECT 1').first();
            return result !== null;
        } catch {
            return false;
        }
    }

    /**
     * Get database statistics
     */
    async getStats(): Promise<{ agents: number; memories: number }> {
        try {
            const agentsResult = await this.db.prepare('SELECT COUNT(*) as count FROM agents').first<{ count: number }>();
            const memoriesResult = await this.db.prepare('SELECT COUNT(*) as count FROM memories').first<{ count: number }>();

            return {
                agents: agentsResult?.count || 0,
                memories: memoriesResult?.count || 0
            };
        } catch (error) {
            console.error('[DatabaseManager] Failed to get stats:', error);
            return { agents: 0, memories: 0 };
        }
    }
}
