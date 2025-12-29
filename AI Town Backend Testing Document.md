# AI Town Backend Architecture Document

> 基于 Cloudflare Workers 的生成式智能体后端系统设计文档
> 
> 参考：Stanford AI Town (Generative Agents)

---

## 1. 系统架构概览

### 1.1 技术栈
- **Runtime**: Cloudflare Workers
- **Database**: Cloudflare D1 (SQLite)
- **Storage**: Cloudflare R2 (对象存储)
- **Cache**: Cloudflare KV (键值存储)
- **Vector DB**: 内存 HNSW (HNSWLib) + KV 持久化

### 1.2 核心服务常量
```typescript
// src/config/constants.ts
export const AI_SERVICES = {
  CHAT_API: 'https://unified-ai-backend.tj15982183241.workers.dev',
  EMBEDDING_API: 'https://embedding.badtom.dpdns.org',
  EMBEDDING_DIM: 384,
  TIERS: ['small', 'medium', 'large', 'vision'] as const
} as const;
```

### 1.3 模块划分
```
src/
├── config/           # 配置常量
├── core/             # 核心领域逻辑
│   ├── agent/        # 智能体管理
│   ├── memory/       # 记忆系统
│   ├── planning/     # 计划生成
│   └── perception/   # 感知系统
├── infrastructure/   # 基础设施
│   ├── ai/           # AI 服务客户端
│   ├── storage/      # 存储抽象
│   └── vector/       # 向量检索
├── api/              # API 路由
└── utils/            # 工具函数
```

---

## 2. 核心领域模块设计

### 2.1 智能体模块 (Agent)

#### 文件: `src/core/agent/Agent.ts` (~150 行)
**职责**: 智能体状态管理和基本行为

```typescript
interface AgentState {
  id: string;
  name: string;
  description: string;
  location: Location;
  status: 'idle' | 'moving' | 'interacting' | 'planning';
  currentAction?: Action;
  emotionalState: EmotionalState;
}

interface Action {
  type: 'move' | 'talk' | 'work' | 'rest';
  target?: string;
  duration: number;
  startTime: number;
}

class Agent {
  constructor(private state: AgentState) {}
  
  updateLocation(location: Location): void;
  setAction(action: Action): void;
  getState(): AgentState;
  toJSON(): object;
}
```

#### 文件: `src/core/agent/AgentRepository.ts` (~180 行)
**职责**: 智能体持久化与查询

```typescript
interface IAgentRepository {
  save(agent: Agent): Promise<void>;
  findById(id: string): Promise<Agent | null>;
  findByLocation(location: Location): Promise<Agent[]>;
  findAll(): Promise<Agent[]>;
  update(agent: Agent): Promise<void>;
}

class D1AgentRepository implements IAgentRepository {
  constructor(private db: D1Database) {}
  
  async save(agent: Agent): Promise<void> {
    // SQL INSERT INTO agents
  }
  
  async findById(id: string): Promise<Agent | null> {
    // SQL SELECT * FROM agents WHERE id = ?
  }
}
```

---

### 2.2 记忆模块 (Memory)

#### 文件: `src/core/memory/Memory.ts` (~120 行)
**职责**: 记忆数据结构

```typescript
interface Memory {
  id: string;
  agentId: string;
  content: string;
  type: 'observation' | 'reflection' | 'plan';
  importance: number;  // 1-10
  timestamp: number;
  embedding?: number[];  // 384 维向量
  relatedMemories?: string[];  // 关联记忆 ID
}

class MemoryBuilder {
  static observation(agentId: string, content: string): Memory;
  static reflection(agentId: string, content: string): Memory;
  static plan(agentId: string, content: string): Memory;
}
```

#### 文件: `src/core/memory/MemoryStream.ts` (~190 行)
**职责**: 记忆流管理 (检索、打分、遗忘)

```typescript
interface RetrievalQuery {
  agentId: string;
  query: string;
  topK?: number;
  minImportance?: number;
  timeDecay?: boolean;  // 时间衰减
}

class MemoryStream {
  constructor(
    private vectorStore: VectorStore,
    private repository: MemoryRepository
  ) {}
  
  async addMemory(memory: Memory): Promise<void>;
  
  async retrieve(query: RetrievalQuery): Promise<Memory[]> {
    // 1. 向量相似度检索
    // 2. 重要性打分
    // 3. 时间衰减计算
    // 4. 综合排序
  }
  
  async generateReflection(agentId: string): Promise<Memory> {
    // 检索近期高重要性记忆 → 调用 LLM 生成反思
  }
}
```

#### 文件: `src/core/memory/MemoryRepository.ts` (~160 行)
**职责**: 记忆持久化

```typescript
class D1MemoryRepository {
  async save(memory: Memory): Promise<void>;
  async findByAgent(agentId: string, limit: number): Promise<Memory[]>;
  async findRecent(agentId: string, hours: number): Promise<Memory[]>;
  async updateImportance(memoryId: string, score: number): Promise<void>;
}
```

---

### 2.3 计划模块 (Planning)

#### 文件: `src/core/planning/DailyPlanner.ts` (~180 行)
**职责**: 生成每日计划

```typescript
interface DailyPlan {
  agentId: string;
  date: string;
  schedule: ScheduleItem[];
}

interface ScheduleItem {
  time: string;      // "08:00"
  duration: number;  // 分钟
  activity: string;
  location: string;
  reasoning?: string;
}

class DailyPlanner {
  constructor(
    private chatService: ChatService,
    private memoryStream: MemoryStream
  ) {}
  
  async generatePlan(agent: Agent): Promise<DailyPlan> {
    // 1. 检索相关记忆
    const memories = await this.memoryStream.retrieve({
      agentId: agent.id,
      query: "recent activities and plans",
      topK: 20
    });
    
    // 2. 构造 Prompt
    const prompt = this.buildPlanPrompt(agent, memories);
    
    // 3. 调用 LLM (medium tier)
    const response = await this.chatService.generate({
      messages: [
        { role: "system", content: agent.description },
        { role: "user", content: prompt }
      ],
      tier: "medium"
    });
    
    // 4. 解析并返回
    return this.parsePlan(response.content);
  }
}
```

#### 文件: `src/core/planning/ActionDecomposer.ts` (~150 行)
**职责**: 将高层计划分解为具体动作

```typescript
class ActionDecomposer {
  async decompose(
    scheduleItem: ScheduleItem,
    agent: Agent
  ): Promise<Action[]> {
    // "make breakfast" → ["walk to kitchen", "cook eggs", "eat"]
  }
}
```

---

### 2.4 感知模块 (Perception)

#### 文件: `src/core/perception/PerceptionEngine.ts` (~170 行)
**职责**: 感知周围环境和其他智能体

```typescript
interface PerceptionResult {
  agentId: string;
  timestamp: number;
  observations: Observation[];
}

interface Observation {
  type: 'agent' | 'object' | 'event';
  target: string;
  description: string;
  importance: number;
}

class PerceptionEngine {
  async perceive(agent: Agent): Promise<PerceptionResult> {
    // 1. 查询附近智能体
    const nearbyAgents = await this.findNearbyAgents(agent);
    
    // 2. 生成观察描述
    const observations = await this.generateObservations(
      agent,
      nearbyAgents
    );
    
    // 3. 评估重要性
    for (const obs of observations) {
      obs.importance = await this.scoreImportance(agent, obs);
    }
    
    return { agentId: agent.id, timestamp: Date.now(), observations };
  }
  
  private async scoreImportance(
    agent: Agent,
    observation: Observation
  ): Promise<number> {
    // 调用 small tier LLM 快速打分
  }
}
```

---

## 3. 基础设施层设计

### 3.1 AI 服务客户端

#### 文件: `src/infrastructure/ai/ChatService.ts` (~150 行)
**职责**: 对话生成服务封装

```typescript
interface ChatRequest {
  messages: Message[];
  tier?: 'small' | 'medium' | 'large' | 'vision';
}

interface ChatResponse {
  success: boolean;
  content: string;
  model: string;
  provider: string;
}

class ChatService {
  private baseUrl = AI_SERVICES.CHAT_API;
  
  async generate(request: ChatRequest): Promise<ChatResponse> {
    const tier = request.tier || 'medium';
    const url = `${this.baseUrl}/v1/models/${tier}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: request.messages })
    });
    
    if (!response.ok) {
      throw new ChatServiceError(`HTTP ${response.status}`);
    }
    
    return response.json();
  }
}
```

#### 文件: `src/infrastructure/ai/EmbeddingService.ts` (~120 行)
**职责**: 向量嵌入服务封装

```typescript
class EmbeddingService {
  private baseUrl = AI_SERVICES.EMBEDDING_API;
  
  async embed(text: string): Promise<number[]> {
    const response = await fetch(`${this.baseUrl}/embed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    
    const data = await response.json();
    return data.embedding;
  }
  
  async embedBatch(texts: string[]): Promise<number[][]> {
    const response = await fetch(`${this.baseUrl}/embed/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts })
    });
    
    const data = await response.json();
    return data.embeddings;
  }
}
```

---

### 3.2 向量存储

#### 文件: `src/infrastructure/vector/VectorStore.ts` (~180 行)
**职责**: 向量检索抽象层

```typescript
interface VectorSearchResult {
  id: string;
  score: number;
  metadata?: Record<string, any>;
}

interface IVectorStore {
  add(id: string, vector: number[], metadata?: object): Promise<void>;
  addBatch(items: VectorItem[]): Promise<void>;
  search(query: number[], k: number): Promise<VectorSearchResult[]>;
  delete(id: string): Promise<void>;
}

class HNSWVectorStore implements IVectorStore {
  private index: any;  // HNSWLib instance
  
  constructor(private kv: KVNamespace) {
    this.index = this.initHNSW();
  }
  
  async add(id: string, vector: number[]): Promise<void> {
    this.index.addPoint(vector, id);
    await this.persistToKV();
  }
  
  async search(query: number[], k: number): Promise<VectorSearchResult[]> {
    const result = this.index.searchKnn(query, k);
    return result.neighbors.map((id, i) => ({
      id,
      score: result.distances[i]
    }));
  }
  
  private async persistToKV(): Promise<void> {
    const serialized = this.index.serialize();
    await this.kv.put('vector_index', serialized);
  }
}
```

---

### 3.3 存储抽象

#### 文件: `src/infrastructure/storage/Database.ts` (~100 行)
**职责**: D1 数据库初始化和迁移

```typescript
class DatabaseManager {
  constructor(private db: D1Database) {}
  
  async initialize(): Promise<void> {
    await this.createTables();
  }
  
  private async createTables(): Promise<void> {
    await this.db.exec(`
      CREATE TABLE IF NOT EXISTS agents (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        location_x REAL,
        location_y REAL,
        status TEXT,
        state JSON,
        created_at INTEGER
      );
      
      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        agent_id TEXT NOT NULL,
        content TEXT NOT NULL,
        type TEXT NOT NULL,
        importance REAL,
        timestamp INTEGER,
        embedding BLOB,
        FOREIGN KEY (agent_id) REFERENCES agents(id)
      );
      
      CREATE INDEX idx_memories_agent ON memories(agent_id);
      CREATE INDEX idx_memories_time ON memories(timestamp);
    `);
  }
}
```

---

## 4. API 路由设计

### 4.1 智能体 API

#### 文件: `src/api/routes/agents.ts` (~180 行)
**职责**: 智能体相关端点

```typescript
// GET /api/agents
async function listAgents(request: Request, env: Env): Promise<Response> {
  const repository = new D1AgentRepository(env.DB);
  const agents = await repository.findAll();
  return jsonResponse(agents);
}

// GET /api/agents/:id
async function getAgent(request: Request, env: Env): Promise<Response> {
  const { id } = getParams(request);
  const repository = new D1AgentRepository(env.DB);
  const agent = await repository.findById(id);
  
  if (!agent) {
    return jsonResponse({ error: 'Not found' }, 404);
  }
  
  return jsonResponse(agent);
}

// POST /api/agents
async function createAgent(request: Request, env: Env): Promise<Response> {
  const data = await request.json();
  const agent = new Agent({
    id: generateId(),
    name: data.name,
    description: data.description,
    location: data.location,
    status: 'idle',
    emotionalState: { happiness: 5, energy: 8 }
  });
  
  const repository = new D1AgentRepository(env.DB);
  await repository.save(agent);
  
  return jsonResponse(agent, 201);
}

// PATCH /api/agents/:id/action
async function updateAgentAction(
  request: Request,
  env: Env
): Promise<Response> {
  const { id } = getParams(request);
  const { action } = await request.json();
  
  const repository = new D1AgentRepository(env.DB);
  const agent = await repository.findById(id);
  
  if (!agent) {
    return jsonResponse({ error: 'Not found' }, 404);
  }
  
  agent.setAction(action);
  await repository.update(agent);
  
  return jsonResponse(agent);
}
```

---

### 4.2 记忆 API

#### 文件: `src/api/routes/memories.ts` (~160 行)

```typescript
// GET /api/agents/:agentId/memories
async function getMemories(request: Request, env: Env): Promise<Response> {
  const { agentId } = getParams(request);
  const { limit = 50 } = getQueryParams(request);
  
  const repository = new D1MemoryRepository(env.DB);
  const memories = await repository.findByAgent(agentId, limit);
  
  return jsonResponse(memories);
}

// POST /api/agents/:agentId/memories
async function addMemory(request: Request, env: Env): Promise<Response> {
  const { agentId } = getParams(request);
  const data = await request.json();
  
  // 生成向量
  const embeddingService = new EmbeddingService();
  const embedding = await embeddingService.embed(data.content);
  
  const memory: Memory = {
    id: generateId(),
    agentId,
    content: data.content,
    type: data.type || 'observation',
    importance: data.importance || 5,
    timestamp: Date.now(),
    embedding
  };
  
  // 保存到数据库
  const repository = new D1MemoryRepository(env.DB);
  await repository.save(memory);
  
  // 添加到向量库
  const vectorStore = new HNSWVectorStore(env.VECTOR_KV);
  await vectorStore.add(memory.id, embedding, {
    agentId: memory.agentId,
    timestamp: memory.timestamp
  });
  
  return jsonResponse(memory, 201);
}

// POST /api/agents/:agentId/memories/search
async function searchMemories(request: Request, env: Env): Promise<Response> {
  const { agentId } = getParams(request);
  const { query, topK = 10 } = await request.json();
  
  const memoryStream = createMemoryStream(env);
  const results = await memoryStream.retrieve({
    agentId,
    query,
    topK
  });
  
  return jsonResponse(results);
}
```

---

### 4.3 计划 API

#### 文件: `src/api/routes/planning.ts` (~140 行)

```typescript
// POST /api/agents/:agentId/plan
async function generateDailyPlan(
  request: Request,
  env: Env
): Promise<Response> {
  const { agentId } = getParams(request);
  
  const agentRepo = new D1AgentRepository(env.DB);
  const agent = await agentRepo.findById(agentId);
  
  if (!agent) {
    return jsonResponse({ error: 'Agent not found' }, 404);
  }
  
  const planner = new DailyPlanner(
    new ChatService(),
    createMemoryStream(env)
  );
  
  const plan = await planner.generatePlan(agent);
  
  // 保存计划到 KV
  await env.PLANS_KV.put(
    `plan:${agentId}:${plan.date}`,
    JSON.stringify(plan),
    { expirationTtl: 86400 * 7 }  // 7 天过期
  );
  
  return jsonResponse(plan);
}

// GET /api/agents/:agentId/plan/:date
async function getPlan(request: Request, env: Env): Promise<Response> {
  const { agentId, date } = getParams(request);
  const key = `plan:${agentId}:${date}`;
  const cached = await env.PLANS_KV.get(key);
  
  if (!cached) {
    return jsonResponse({ error: 'Plan not found' }, 404);
  }
  
  return jsonResponse(JSON.parse(cached));
}
```

---

### 4.4 感知 API

#### 文件: `src/api/routes/perception.ts` (~120 行)

```typescript
// POST /api/agents/:agentId/perceive
async function perceiveEnvironment(
  request: Request,
  env: Env
): Promise<Response> {
  const { agentId } = getParams(request);
  
  const agentRepo = new D1AgentRepository(env.DB);
  const agent = await agentRepo.findById(agentId);
  
  if (!agent) {
    return jsonResponse({ error: 'Agent not found' }, 404);
  }
  
  const perceptionEngine = new PerceptionEngine(
    agentRepo,
    new ChatService()
  );
  
  const result = await perceptionEngine.perceive(agent);
  
  // 将重要观察转为记忆
  const memoryStream = createMemoryStream(env);
  for (const obs of result.observations) {
    if (obs.importance >= 5) {
      const memory = MemoryBuilder.observation(
        agentId,
        obs.description
      );
      memory.importance = obs.importance;
      await memoryStream.addMemory(memory);
    }
  }
  
  return jsonResponse(result);
}
```

---

## 5. 工具函数

#### 文件: `src/utils/prompt-templates.ts` (~180 行)
**职责**: 统一的 Prompt 模板

```typescript
export class PromptTemplates {
  static dailyPlan(agent: Agent, memories: Memory[]): string {
    return `
You are ${agent.name}. ${agent.description}

Recent memories:
${memories.map(m => `- ${m.content}`).join('\n')}

Generate a realistic daily schedule. Output JSON:
{
  "schedule": [
    {"time": "08:00", "duration": 60, "activity": "...", "location": "..."}
  ]
}
    `.trim();
  }
  
  static actionDecomposition(activity: string, context: string): string {
    return `
Break down "${activity}" into specific atomic actions.
Context: ${context}

Output JSON array: ["action1", "action2", ...]
    `.trim();
  }
  
  static importanceScoring(agent: Agent, observation: string): string {
    return `
On a scale of 1-10, how important is this to ${agent.name}?
Observation: ${observation}

Output only the number.
    `.trim();
  }
  
  static reflection(memories: Memory[]): string {
    return `
Given these recent experiences:
${memories.map(m => `- ${m.content}`).join('\n')}

Generate 3 high-level insights or patterns. Output JSON:
{"reflections": ["insight1", "insight2", "insight3"]}
    `.trim();
  }
}
```

---

## 6. 主入口

#### 文件: `src/index.ts` (~100 行)

```typescript
import { Router } from 'itty-router';

export interface Env {
  DB: D1Database;
  VECTOR_KV: KVNamespace;
  PLANS_KV: KVNamespace;
  STORAGE: R2Bucket;
}

const router = Router();

// 智能体路由
router.get('/api/agents', listAgents);
router.get('/api/agents/:id', getAgent);
router.post('/api/agents', createAgent);
router.patch('/api/agents/:id/action', updateAgentAction);

// 记忆路由
router.get('/api/agents/:agentId/memories', getMemories);
router.post('/api/agents/:agentId/memories', addMemory);
router.post('/api/agents/:agentId/memories/search', searchMemories);

// 计划路由
router.post('/api/agents/:agentId/plan', generateDailyPlan);
router.get('/api/agents/:agentId/plan/:date', getPlan);

// 感知路由
router.post('/api/agents/:agentId/perceive', perceiveEnvironment);

// 健康检查
router.get('/health', () => jsonResponse({ status: 'ok' }));

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await router.handle(request, env);
    } catch (error) {
      console.error(error);
      return jsonResponse({ error: 'Internal Server Error' }, 500);
    }
  }
};
```

---

## 7. 部署配置

#### 文件: `wrangler.toml`

```toml
name = "ai-town-backend"
main = "src/index.ts"
compatibility_date = "2024-01-01"

[[d1_databases]]
binding = "DB"
database_name = "ai-town-db"
database_id = "<YOUR_D1_ID>"

[[kv_namespaces]]
binding = "VECTOR_KV"
id = "<YOUR_KV_ID>"

[[kv_namespaces]]
binding = "PLANS_KV"
id = "<YOUR_KV_ID_2>"

[[r2_buckets]]
binding = "STORAGE"
bucket_name = "ai-town-storage"
```

---

## 8. 开发流程建议

### 8.1 第一阶段：基础设施
1. 实现 `ChatService` 和 `EmbeddingService`
2. 实现 `DatabaseManager` 和 `VectorStore`
3. 编写单元测试

### 8.2 第二阶段：核心领域
1. 实现 `Agent` 和 `AgentRepository`
2. 实现 `Memory` 和 `MemoryStream`
3. 实现 `PerceptionEngine`

### 8.3 第三阶段：高级功能
1. 实现 `DailyPlanner`
2. 实现 `ActionDecomposer`
3. 优化向量检索性能

### 8.4 第四阶段：API 与集成
1. 实现所有 API 路由
2. 编写集成测试
3. 性能优化和监控

---

## 9. 性能优化建议

### 9.1 批量操作
```typescript
// ❌ 避免
for (const text of texts) {
  await embeddingService.embed(text);
}

// ✅ 推荐
await embeddingService.embedBatch(texts);
```

### 9.2 缓存策略
```typescript
// 缓存每日计划 (7 天)
await env.PLANS_KV.put(key, data, { expirationTtl: 604800 });

// 缓存智能体状态 (1 小时)
await env.CACHE_KV.put(key, data, { expirationTtl: 3600 });
```

### 9.3 并行处理
```typescript
// 并行处理多个智能体感知
const results = await Promise.all(
  agents.map(agent => perceptionEngine.perceive(agent))
);
```

---

## 10. 监控与调试

### 10.1 日志规范
```typescript
console.log('[Agent]', agent.id, 'action:', action.type);
console.error('[Memory]', 'Failed to retrieve:', error.message);
console.warn('[Planner]', 'Fallback to default plan');
```

### 10.2 性能追踪
```typescript
const start = Date.now();
const result = await heavyOperation();
console.log('[Perf]', 'Operation took', Date.now() - start, 'ms');
```

---

## 附录：Unity 通信协议

### WebSocket 广播格式
```json
{
  "type": "agent_update",
  "data": {
    "agentId": "agent_123",
    "location": {"x": 10, "y": 20},
    "action": "walking",
    "timestamp": 1704067200000
  }
}
```

### REST API 调用示例 (Unity C#)
```csharp
// GET Agent
var response = await httpClient.GetAsync(
  "https://your-worker.workers.dev/api/agents/agent_123"
);
var agent = JsonUtility.FromJson<Agent>(await response.Content.ReadAsStringAsync());

// POST Perceive
var payload = JsonUtility.ToJson(new { agentId = "agent_123" });
await httpClient.PostAsync(
  "https://your-worker.workers.dev/api/agents/agent_123/perceive",
  new StringContent(payload, Encoding.UTF8, "application/json")
);
```

---

**文档版本**: v1.0  
**最后更新**: 2025-12-29