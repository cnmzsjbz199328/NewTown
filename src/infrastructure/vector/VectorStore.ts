import type { IVectorStore, VectorSearchResult, VectorItem } from '../../types';
import { cosineSimilarity } from '../../utils/helpers';

/**
 * Simple in-memory vector store with KV persistence
 * Uses brute-force search (suitable for small datasets)
 * For production, consider using a proper vector database
 */
export class VectorStore implements IVectorStore {
    private vectors: Map<string, { vector: number[]; metadata?: object }>;
    private kv: KVNamespace;
    private storageKey: string;
    private isDirty: boolean;

    constructor(kv: KVNamespace, storageKey: string = 'vector_index') {
        this.vectors = new Map();
        this.kv = kv;
        this.storageKey = storageKey;
        this.isDirty = false;
    }

    /**
     * Initialize from KV storage
     */
    async initialize(): Promise<void> {
        try {
            const stored = await this.kv.get(this.storageKey, 'json');
            if (stored && Array.isArray(stored)) {
                for (const item of stored) {
                    this.vectors.set(item.id, {
                        vector: item.vector,
                        metadata: item.metadata
                    });
                }
                console.log(`[VectorStore] Loaded ${this.vectors.size} vectors from KV`);
            }
        } catch (error) {
            console.error('[VectorStore] Failed to load from KV:', error);
        }
    }

    /**
     * Add a single vector
     */
    async add(id: string, vector: number[], metadata?: object): Promise<void> {
        this.vectors.set(id, { vector, metadata });
        this.isDirty = true;
        await this.persistToKV();
    }

    /**
     * Add multiple vectors in batch
     */
    async addBatch(items: VectorItem[]): Promise<void> {
        for (const item of items) {
            this.vectors.set(item.id, {
                vector: item.vector,
                metadata: item.metadata
            });
        }
        this.isDirty = true;
        await this.persistToKV();
    }

    /**
     * Search for similar vectors using cosine similarity
     */
    async search(query: number[], k: number): Promise<VectorSearchResult[]> {
        const results: VectorSearchResult[] = [];

        // Calculate similarity for all vectors
        for (const [id, data] of this.vectors.entries()) {
            const similarity = cosineSimilarity(query, data.vector);
            results.push({
                id,
                score: similarity,
                metadata: data.metadata
            });
        }

        // Sort by similarity (descending) and take top k
        results.sort((a, b) => b.score - a.score);
        return results.slice(0, k);
    }

    /**
     * Delete a vector
     */
    async delete(id: string): Promise<void> {
        if (this.vectors.delete(id)) {
            this.isDirty = true;
            await this.persistToKV();
        }
    }

    /**
     * Get vector by ID
     */
    get(id: string): { vector: number[]; metadata?: object } | undefined {
        return this.vectors.get(id);
    }

    /**
     * Get total number of vectors
     */
    size(): number {
        return this.vectors.size;
    }

    /**
     * Clear all vectors
     */
    async clear(): Promise<void> {
        this.vectors.clear();
        this.isDirty = true;
        await this.persistToKV();
    }

    /**
     * Persist to KV storage
     */
    private async persistToKV(): Promise<void> {
        if (!this.isDirty) {
            return;
        }

        try {
            const data = Array.from(this.vectors.entries()).map(([id, { vector, metadata }]) => ({
                id,
                vector,
                metadata
            }));

            await this.kv.put(this.storageKey, JSON.stringify(data));
            this.isDirty = false;
            console.log(`[VectorStore] Persisted ${data.length} vectors to KV`);
        } catch (error) {
            console.error('[VectorStore] Failed to persist to KV:', error);
        }
    }

    /**
     * Filter vectors by metadata
     */
    async searchWithFilter(
        query: number[],
        k: number,
        filter: (metadata?: object) => boolean
    ): Promise<VectorSearchResult[]> {
        const results: VectorSearchResult[] = [];

        for (const [id, data] of this.vectors.entries()) {
            if (filter(data.metadata)) {
                const similarity = cosineSimilarity(query, data.vector);
                results.push({
                    id,
                    score: similarity,
                    metadata: data.metadata
                });
            }
        }

        results.sort((a, b) => b.score - a.score);
        return results.slice(0, k);
    }
}
