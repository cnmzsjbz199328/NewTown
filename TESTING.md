# AI Town Backend - Testing Guide

## 测试环境设置

### 1. 本地开发服务器

```bash
npm run dev
```

服务将在 `http://localhost:8787` 启动。

## 测试场景

### 场景 1: 创建智能体

```bash
curl -X POST http://localhost:8787/api/agents \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice",
    "description": "A friendly librarian who loves books and helping people find information. She is patient, knowledgeable, and enjoys quiet conversations.",
    "location": { "x": 10, "y": 20 },
    "emotionalState": { "happiness": 8, "energy": 7 }
  }'
```

**预期响应**:
```json
{
  "success": true,
  "data": {
    "id": "uuid-here",
    "name": "Alice",
    "description": "...",
    "location": { "x": 10, "y": 20 },
    "status": "idle",
    "emotionalState": { "happiness": 8, "energy": 7 },
    "createdAt": 1704067200000,
    "updatedAt": 1704067200000
  },
  "message": "Agent created successfully"
}
```

### 场景 2: 获取所有智能体

```bash
curl http://localhost:8787/api/agents
```

### 场景 3: 添加观察记忆

```bash
curl -X POST http://localhost:8787/api/agents/{AGENT_ID}/memories \
  -H "Content-Type: application/json" \
  -d '{
    "content": "I organized the history section today and found a rare book about ancient civilizations",
    "type": "observation",
    "importance": 7
  }'
```

### 场景 4: 搜索相关记忆

```bash
curl -X POST http://localhost:8787/api/agents/{AGENT_ID}/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "query": "books and organizing",
    "topK": 5,
    "minImportance": 5
  }'
```

### 场景 5: 生成每日计划

```bash
curl -X POST http://localhost:8787/api/agents/{AGENT_ID}/plan
```

**预期响应**:
```json
{
  "success": true,
  "data": {
    "agentId": "uuid-here",
    "date": "2025-12-29",
    "schedule": [
      {
        "time": "08:00",
        "duration": 60,
        "activity": "Open library and prepare for the day",
        "location": "library",
        "reasoning": "Start the day by setting up the workspace"
      },
      {
        "time": "09:00",
        "duration": 180,
        "activity": "Help visitors find books",
        "location": "library",
        "reasoning": "Main work activity"
      }
    ]
  }
}
```

### 场景 6: 感知环境

首先创建第二个智能体：

```bash
curl -X POST http://localhost:8787/api/agents \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Bob",
    "description": "A curious student who loves learning new things",
    "location": { "x": 12, "y": 22 }
  }'
```

然后让 Alice 感知环境：

```bash
curl -X POST http://localhost:8787/api/agents/{ALICE_ID}/perceive
```

### 场景 7: 生成反思

添加多个记忆后：

```bash
curl -X POST http://localhost:8787/api/agents/{AGENT_ID}/memories/reflect
```

### 场景 8: 获取记忆摘要

```bash
curl http://localhost:8787/api/agents/{AGENT_ID}/memories/summary?hours=24
```

## 完整测试流程

### PowerShell 测试脚本

```powershell
# 设置基础 URL
$baseUrl = "http://localhost:8787"

# 1. 健康检查
Write-Host "Testing health endpoint..." -ForegroundColor Green
$health = Invoke-RestMethod -Uri "$baseUrl/health" -Method Get
$health | ConvertTo-Json

# 2. 创建智能体
Write-Host "`nCreating agent Alice..." -ForegroundColor Green
$aliceBody = @{
    name = "Alice"
    description = "A friendly librarian who loves books"
    location = @{ x = 10; y = 20 }
    emotionalState = @{ happiness = 8; energy = 7 }
} | ConvertTo-Json

$alice = Invoke-RestMethod -Uri "$baseUrl/api/agents" -Method Post -Body $aliceBody -ContentType "application/json"
$aliceId = $alice.data.id
Write-Host "Alice ID: $aliceId"

# 3. 添加记忆
Write-Host "`nAdding memories..." -ForegroundColor Green
$memories = @(
    "I organized the history section and found a rare book",
    "A student asked me about ancient civilizations today",
    "I recommended three books about Roman history"
)

foreach ($content in $memories) {
    $memoryBody = @{
        content = $content
        type = "observation"
        importance = 7
    } | ConvertTo-Json
    
    Invoke-RestMethod -Uri "$baseUrl/api/agents/$aliceId/memories" -Method Post -Body $memoryBody -ContentType "application/json"
    Start-Sleep -Seconds 2
}

# 4. 搜索记忆
Write-Host "`nSearching memories..." -ForegroundColor Green
$searchBody = @{
    query = "books and history"
    topK = 5
} | ConvertTo-Json

$searchResults = Invoke-RestMethod -Uri "$baseUrl/api/agents/$aliceId/memories/search" -Method Post -Body $searchBody -ContentType "application/json"
$searchResults | ConvertTo-Json -Depth 5

# 5. 生成计划
Write-Host "`nGenerating daily plan..." -ForegroundColor Green
$plan = Invoke-RestMethod -Uri "$baseUrl/api/agents/$aliceId/plan" -Method Post
$plan | ConvertTo-Json -Depth 5

# 6. 创建第二个智能体
Write-Host "`nCreating agent Bob..." -ForegroundColor Green
$bobBody = @{
    name = "Bob"
    description = "A curious student"
    location = @{ x = 12; y = 22 }
} | ConvertTo-Json

$bob = Invoke-RestMethod -Uri "$baseUrl/api/agents" -Method Post -Body $bobBody -ContentType "application/json"
$bobId = $bob.data.id

# 7. 感知环境
Write-Host "`nAlice perceiving environment..." -ForegroundColor Green
$perception = Invoke-RestMethod -Uri "$baseUrl/api/agents/$aliceId/perceive" -Method Post
$perception | ConvertTo-Json -Depth 5

Write-Host "`nAll tests completed!" -ForegroundColor Green
```

## 验证清单

- [ ] 健康检查返回正常状态
- [ ] 可以创建智能体
- [ ] 可以获取智能体列表
- [ ] 可以添加记忆并生成向量嵌入
- [ ] 向量搜索返回相关记忆
- [ ] 可以生成每日计划
- [ ] 感知系统可以检测附近智能体
- [ ] 可以生成反思记忆
- [ ] 记忆摘要显示正确统计

## 性能测试

### 记忆检索性能

```bash
# 添加 100 个记忆
for i in {1..100}; do
  curl -X POST http://localhost:8787/api/agents/{AGENT_ID}/memories \
    -H "Content-Type: application/json" \
    -d "{\"content\": \"Memory $i\", \"importance\": $((RANDOM % 10 + 1))}"
done

# 测试检索速度
time curl -X POST http://localhost:8787/api/agents/{AGENT_ID}/memories/search \
  -H "Content-Type: application/json" \
  -d '{"query": "test", "topK": 10}'
```

## 故障排查

### 常见问题

1. **数据库未初始化**
   ```bash
   npx wrangler d1 execute ai-town-db --file=./schema.sql
   ```

2. **向量服务不可用**
   - 检查 `https://embedding.badtom.dpdns.org` 是否可访问

3. **AI 服务超时**
   - 检查 `https://unified-ai-backend.tj15982183241.workers.dev/health`

## 下一步

完成测试后，可以：
1. 部署到 Cloudflare: `npm run deploy`
2. 集成到 Unity 前端
3. 添加更多智能体和场景
