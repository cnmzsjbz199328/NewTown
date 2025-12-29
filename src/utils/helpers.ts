/**
 * Generate a UUID v4
 */
export function generateId(): string {
    return crypto.randomUUID();
}

/**
 * Create a JSON response
 */
export function jsonResponse(data: any, status: number = 200): Response {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        }
    });
}

/**
 * Parse URL parameters from request
 */
export function getParams(request: Request, pattern: string): Record<string, string> {
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/').filter(Boolean);
    const patternParts = pattern.split('/').filter(Boolean);

    const params: Record<string, string> = {};

    for (let i = 0; i < patternParts.length; i++) {
        if (patternParts[i].startsWith(':')) {
            const key = patternParts[i].slice(1);
            params[key] = pathParts[i] || '';
        }
    }

    return params;
}

/**
 * Parse query parameters from request
 */
export function getQueryParams(request: Request): Record<string, string> {
    const url = new URL(request.url);
    const params: Record<string, string> = {};

    url.searchParams.forEach((value, key) => {
        params[key] = value;
    });

    return params;
}

/**
 * Calculate Euclidean distance between two locations
 */
export function calculateDistance(
    loc1: { x: number; y: number },
    loc2: { x: number; y: number }
): number {
    const dx = loc1.x - loc2.x;
    const dy = loc1.y - loc2.y;
    return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculate time decay factor for memory importance
 * More recent memories have higher weight
 */
export function calculateTimeDecay(timestamp: number, now: number, halfLife: number = 86400000): number {
    const age = now - timestamp;
    return Math.exp(-age / halfLife);
}

/**
 * Normalize a vector to unit length
 */
export function normalizeVector(vector: number[]): number[] {
    const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
    return magnitude > 0 ? vector.map(val => val / magnitude) : vector;
}

/**
 * Calculate cosine similarity between two vectors
 */
export function cosineSimilarity(vec1: number[], vec2: number[]): number {
    if (vec1.length !== vec2.length) {
        throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let mag1 = 0;
    let mag2 = 0;

    for (let i = 0; i < vec1.length; i++) {
        dotProduct += vec1[i] * vec2[i];
        mag1 += vec1[i] * vec1[i];
        mag2 += vec2[i] * vec2[i];
    }

    mag1 = Math.sqrt(mag1);
    mag2 = Math.sqrt(mag2);

    if (mag1 === 0 || mag2 === 0) {
        return 0;
    }

    return dotProduct / (mag1 * mag2);
}

/**
 * Format error for response
 */
export function formatError(error: unknown): { error: string; details?: string } {
    if (error instanceof Error) {
        return {
            error: error.message,
            details: error.stack
        };
    }
    return {
        error: String(error)
    };
}

/**
 * Parse JSON safely
 */
export function safeJsonParse<T>(json: string, fallback: T): T {
    try {
        return JSON.parse(json);
    } catch {
        return fallback;
    }
}

/**
 * Extract JSON from LLM response that might have extra text
 */
export function extractJson(text: string): any {
    // Try to find JSON in the response
    const jsonMatch = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (jsonMatch) {
        try {
            return JSON.parse(jsonMatch[0]);
        } catch {
            throw new Error('Failed to parse JSON from response');
        }
    }
    throw new Error('No JSON found in response');
}
