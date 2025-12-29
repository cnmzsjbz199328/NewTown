# AI Town Backend

基于 Cloudflare Workers 的生成式智能体后端系统，为 AI Town 提供角色创建、记忆管理、计划生成和感知功能。

## 功能特性

- ✅ **智能体管理** - 创建和管理 AI 角色
- ✅ **记忆系统** - 基于向量的记忆检索和反思生成
- ✅ **计划生成** - LLM 驱动的每日计划生成
- ✅ **感知系统** - 环境和其他智能体的感知
- ✅ **向量检索** - 384 维向量嵌入和相似度搜索

## 技术栈

- **Runtime**: Cloudflare Workers
- **Database**: Cloudflare D1 (SQLite)
- **Storage**: Cloudflare KV (向量索引和计划缓存)
- **AI Services**: 
  - Chat API: `https://unified-ai-backend.tj15982183241.workers.dev`
  - Embedding API: `https://embedding.badtom.dpdns.org`

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 创建 Cloudflare 资源

```bash
# 创建 D1 数据库
npx wrangler d1 create ai-town-db

# 创建 KV 命名空间
npx wrangler kv:namespace create VECTOR_KV
npx wrangler kv:namespace create PLANS_KV

# 创建 R2 存储桶（可选）
npx wrangler r2 bucket create ai-town-storage
```

### 3. 更新 wrangler.toml

将创建的资源 ID 更新到 `wrangler.toml` 文件中。

### 4. 初始化数据库

```bash
npx wrangler d1 execute ai-town-db --file=./schema.sql
```

### 5. 本地开发

```bash
npm run dev
```

服务将在 `http://localhost:8787` 启动。

### 6. 部署到 Cloudflare

```bash
npm run deploy
```

## API 文档

### 健康检查

```bash
GET /health
```

### 智能体 API

#### 创建智能体

```bash
POST /api/agents
Content-Type: application/json

{
  "name": "Alice",
  "description": "A friendly AI assistant who loves helping people",
  "location": { "x": 10, "y": 20 },
  "emotionalState": { "happiness": 8, "energy": 7 }
}
```

#### 获取所有智能体

```bash
GET /api/agents
```

#### 获取单个智能体

```bash
GET /api/agents/:id
```

#### 更新智能体动作

```bash
PATCH /api/agents/:id/action
Content-Type: application/json

{
  "action": {
    "type": "move",
    "target": "kitchen",
    "duration": 60000,
    "startTime": 1704067200000
  }
}
```

### 记忆 API

#### 添加记忆

```bash
POST /api/agents/:agentId/memories
Content-Type: application/json

{
  "content": "I met Bob at the park today",
  "type": "observation",
  "importance": 7
}
```

#### 搜索记忆

```bash
POST /api/agents/:agentId/memories/search
Content-Type: application/json

{
  "query": "interactions with Bob",
  "topK": 10,
  "minImportance": 5
}
```

#### 生成反思

```bash
POST /api/agents/:agentId/memories/reflect
```

### 计划 API

#### 生成每日计划

```bash
POST /api/agents/:agentId/plan
```

#### 获取计划

```bash
GET /api/agents/:agentId/plan/2025-12-29
```

### 感知 API

#### 感知环境

```bash
POST /api/agents/:agentId/perceive
```

#### 观察事件

```bash
POST /api/agents/:agentId/observe
Content-Type: application/json

{
  "event": "A loud noise came from the kitchen"
}
```

## 项目结构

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
│   └── routes/       # 路由处理器
├── utils/            # 工具函数
└── index.ts          # 主入口
```

## 测试

### 单元测试

```bash
npm test
```

### 集成测试

参见 `AI Town Backend Testing Document.md` 获取完整的测试指南。

## 开发建议

1. **批量操作** - 使用 `embedBatch` 而不是循环调用 `embed`
2. **缓存策略** - 利用 KV 缓存每日计划（7天过期）
3. **并行处理** - 使用 `Promise.all` 并行处理多个智能体
4. **错误处理** - 所有 API 都有完整的错误处理和日志

## 性能优化

- 向量检索使用余弦相似度
- 记忆检索结合重要性、相关性和时间衰减
- D1 数据库索引优化查询性能
- KV 缓存减少重复计算

## 许可证

MIT

## 作者

AI Town Backend Team
