// AI Services Configuration
export const AI_SERVICES = {
    CHAT_API: 'https://unified-ai-backend.tj15982183241.workers.dev',
    EMBEDDING_API: 'https://embedding.badtom.dpdns.org',
    EMBEDDING_DIM: 384,
    TIERS: ['small', 'medium', 'large', 'vision'] as const
} as const;

// Model tier type
export type ModelTier = typeof AI_SERVICES.TIERS[number];

// Agent status constants
export const AGENT_STATUS = {
    IDLE: 'idle',
    MOVING: 'moving',
    INTERACTING: 'interacting',
    PLANNING: 'planning'
} as const;

// Memory type constants
export const MEMORY_TYPE = {
    OBSERVATION: 'observation',
    REFLECTION: 'reflection',
    PLAN: 'plan'
} as const;

// Action type constants
export const ACTION_TYPE = {
    MOVE: 'move',
    TALK: 'talk',
    WORK: 'work',
    REST: 'rest'
} as const;
