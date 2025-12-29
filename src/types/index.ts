// Cloudflare Workers Environment
export interface Env {
    DB: D1Database;
    VECTOR_KV: KVNamespace;
    PLANS_KV: KVNamespace;
    STORAGE: R2Bucket;
    AI_BACKEND: Fetcher;
}

// Location
export interface Location {
    x: number;
    y: number;
}

// Emotional State
export interface EmotionalState {
    happiness: number;  // 1-10
    energy: number;     // 1-10
}

// Action
export interface Action {
    type: 'move' | 'talk' | 'work' | 'rest';
    target?: string;
    duration: number;  // milliseconds
    startTime: number; // timestamp
}

// Agent State
export interface AgentState {
    id: string;
    name: string;
    description: string;
    location: Location;
    status: 'idle' | 'moving' | 'interacting' | 'planning';
    currentAction?: Action;
    emotionalState: EmotionalState;
    createdAt: number;
    updatedAt: number;
}

// Memory
export interface Memory {
    id: string;
    agentId: string;
    content: string;
    type: 'observation' | 'reflection' | 'plan';
    importance: number;  // 1-10
    timestamp: number;
    embedding?: number[];  // 384 dimensions
    relatedMemories?: string[];
}

// Observation
export interface Observation {
    type: 'agent' | 'object' | 'event';
    target: string;
    description: string;
    importance: number;
}

// Perception Result
export interface PerceptionResult {
    agentId: string;
    timestamp: number;
    observations: Observation[];
}

// Schedule Item
export interface ScheduleItem {
    time: string;      // "08:00"
    duration: number;  // minutes
    activity: string;
    location: string;
    reasoning?: string;
}

// Daily Plan
export interface DailyPlan {
    agentId: string;
    date: string;
    schedule: ScheduleItem[];
}

// Retrieval Query
export interface RetrievalQuery {
    agentId: string;
    query: string;
    topK?: number;
    minImportance?: number;
    timeDecay?: boolean;
}

// Vector Search Result
export interface VectorSearchResult {
    id: string;
    score: number;
    metadata?: Record<string, any>;
}

// Chat Message
export interface ChatMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

// Chat Request
export interface ChatRequest {
    messages: ChatMessage[];
    tier?: 'small' | 'medium' | 'large' | 'vision';
}

// Chat Response
export interface ChatResponse {
    success: boolean;
    content: string;
    model: string;
    provider: string;
    timestamp?: string;
}

// Repository Interfaces
export interface IAgentRepository {
    save(agent: AgentState): Promise<void>;
    findById(id: string): Promise<AgentState | null>;
    findByLocation(location: Location, radius: number): Promise<AgentState[]>;
    findAll(): Promise<AgentState[]>;
    update(agent: AgentState): Promise<void>;
}

export interface IMemoryRepository {
    save(memory: Memory): Promise<void>;
    findById(id: string): Promise<Memory | null>;
    findByAgent(agentId: string, limit: number): Promise<Memory[]>;
    findRecent(agentId: string, hours: number): Promise<Memory[]>;
    updateImportance(memoryId: string, score: number): Promise<void>;
    count(agentId: string): Promise<number>;
}

export interface IVectorStore {
    add(id: string, vector: number[], metadata?: object): Promise<void>;
    addBatch(items: VectorItem[]): Promise<void>;
    search(query: number[], k: number): Promise<VectorSearchResult[]>;
    delete(id: string): Promise<void>;
}

export interface VectorItem {
    id: string;
    vector: number[];
    metadata?: object;
}
