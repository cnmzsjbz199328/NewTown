import { AI_SERVICES } from '../../config/constants';

/**
 * Custom error for embedding service failures
 */
export class EmbeddingServiceError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'EmbeddingServiceError';
    }
}

/**
 * Embedding Service - Wrapper for embedding API
 */
export class EmbeddingService {
    private baseUrl: string;

    constructor(baseUrl: string = AI_SERVICES.EMBEDDING_API) {
        this.baseUrl = baseUrl;
    }

    /**
     * Generate embedding for a single text
     */
    async embed(text: string): Promise<number[]> {
        try {
            const response = await fetch(`${this.baseUrl}/embed`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ text })
            });

            if (!response.ok) {
                throw new EmbeddingServiceError(
                    `HTTP ${response.status}: ${response.statusText}`
                );
            }

            const data = await response.json();

            if (!data.embedding || !Array.isArray(data.embedding)) {
                throw new EmbeddingServiceError('Invalid embedding response format');
            }

            // Verify dimension
            if (data.embedding.length !== AI_SERVICES.EMBEDDING_DIM) {
                throw new EmbeddingServiceError(
                    `Expected ${AI_SERVICES.EMBEDDING_DIM} dimensions, got ${data.embedding.length}`
                );
            }

            return data.embedding;
        } catch (error) {
            if (error instanceof EmbeddingServiceError) {
                throw error;
            }
            throw new EmbeddingServiceError(
                `Failed to generate embedding: ${error instanceof Error ? error.message : String(error)}`
            );
        }
    }

    /**
     * Generate embeddings for multiple texts (batch)
     */
    async embedBatch(texts: string[]): Promise<number[][]> {
        if (texts.length === 0) {
            return [];
        }

        try {
            const response = await fetch(`${this.baseUrl}/embed/batch`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ texts })
            });

            if (!response.ok) {
                throw new EmbeddingServiceError(
                    `HTTP ${response.status}: ${response.statusText}`
                );
            }

            const data = await response.json();

            if (!data.embeddings || !Array.isArray(data.embeddings)) {
                throw new EmbeddingServiceError('Invalid batch embedding response format');
            }

            // Verify all embeddings have correct dimension
            for (const embedding of data.embeddings) {
                if (!Array.isArray(embedding) || embedding.length !== AI_SERVICES.EMBEDDING_DIM) {
                    throw new EmbeddingServiceError('Invalid embedding dimension in batch');
                }
            }

            return data.embeddings;
        } catch (error) {
            if (error instanceof EmbeddingServiceError) {
                throw error;
            }
            throw new EmbeddingServiceError(
                `Failed to generate batch embeddings: ${error instanceof Error ? error.message : String(error)}`
            );
        }
    }

    /**
     * Generate embedding with retry logic
     */
    async embedWithRetry(text: string, maxRetries: number = 2): Promise<number[]> {
        let lastError: Error | null = null;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return await this.embed(text);
            } catch (error) {
                lastError = error as Error;
                if (attempt < maxRetries) {
                    // Wait before retry (exponential backoff)
                    await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
                }
            }
        }

        throw lastError || new EmbeddingServiceError('All retry attempts failed');
    }
}
