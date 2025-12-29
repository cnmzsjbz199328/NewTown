# API 参考文档

**版本**: 3.2  
**基础 URL**: `https://unified-ai-backend.tj15982183241.workers.dev`  
**协议**: HTTPS  
**格式**: JSON  
**最后更新**: 2025年12月29日

---

## 📚 目录

- [快速开始](#快速开始)
- [认证](#认证)
- [端点列表](#端点列表)
- [通用规范](#通用规范)
- [Small 档位](#small-档位---轻量级对话)
- [Medium 档位](#medium-档位---平衡型对话)
- [Large 档位](#large-档位---旗舰级推理)
- [Vision 档位](#vision-档位---视觉多模态)
- [健康检查](#健康检查)
- [错误处理](#错误处理)
- [速率限制](#速率限制)
- [最佳实践](#最佳实践)

---

## 🚀 快速开始

### 最简单的调用

```bash
curl -X POST https://unified-ai-backend.tj15982183241.workers.dev/v1/models/small \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Hello"}]}'
```

### 响应示例

```json
{
  "success": true,
  "content": "Hi! How can I help you today?",
  "model": "llama-3.1-8b-instant",
  "provider": "Groq",
  "timestamp": "2025-12-29T10:30:00.000Z"
}
```

---

## 🔐 认证

**当前版本无需认证**。API 完全开放，适合原型开发和测试。

> ⚠️ **生产环境建议**: 如需认证机制，请联系部署管理员配置 API Key。

---

## 📋 端点列表

| 端点 | 方法 | 功能 | 响应速度 | 成本 |
|------|------|------|----------|------|
| `/` | GET | 服务信息 | ⚡⚡⚡ 瞬时 | 免费 |
| `/v1/health` | GET | 健康检查 | ⚡⚡⚡ < 1s | 免费 |
| `/v1/models/small` | POST | 轻量级对话 | ⚡⚡⚡ < 5s | 免费 |
| `/v1/models/medium` | POST | 平衡型对话 | ⚡⚡ 5-10s | 免费 |
| `/v1/models/large` | POST | 旗舰级推理 | ⚡ 10-20s | 免费 |
| `/v1/models/vision` | POST | 视觉多模态 | ⚡ 10-35s | 免费 |

---

## 📐 通用规范

### 请求头

```http
Content-Type: application/json
```

### 通用请求体格式

```json
{
  "messages": [
    {
      "role": "system|user|assistant",
      "content": "消息内容"
    }
  ]
}
```

### 通用响应格式

#### 成功响应 (200 OK)

```json
{
  "success": true,
  "content": "AI生成的响应内容",
  "model": "使用的模型名称",
  "provider": "供应商名称",
  "timestamp": "ISO 8601 时间戳"
}
```

#### 失败响应 (500 Internal Server Error)

```json
{
  "success": false,
  "message": "All providers failed",
  "errors": [
    {
      "provider": "Gemini",
      "error": "API key invalid"
    }
  ],
  "timestamp": "ISO 8601 时间戳"
}
```

### 消息角色说明

| 角色 | 说明 | 是否必需 |
|------|------|----------|
| `system` | 系统提示词，定义 AI 行为 | 可选 |
| `user` | 用户消息 | **必需** |
| `assistant` | AI 历史回复（多轮对话） | 可选 |

---

## 🚀 Small 档位 - 轻量级对话

### 端点

```
POST /v1/models/small
```

### 适用场景

- ✅ 快速问答
- ✅ 简单对话
- ✅ 轻量级任务
- ✅ 实时聊天机器人

### 供应商优先级

1. **Groq** (llama-3.1-8b-instant) - 560 tokens/s
2. **Gemini** (gemini-2.5-flash-lite) - JSON Schema 支持
3. **Cohere** (command-r-08-2024) - 128K 上下文
4. **Mistral** (mistral-small-latest) - 多语言支持
5. **DeepSeek** (deepseek-chat) - 付费备选
6. **WorkersAI** (llama-3.1-8b) - 边缘计算

### 性能指标

| 指标 | 值 |
|------|-----|
| 平均响应时间 | < 5 秒 |
| 上下文窗口 | 8K - 128K tokens |
| 并发支持 | 高 |

### 请求示例

#### cURL

```bash
curl -X POST https://unified-ai-backend.tj15982183241.workers.dev/v1/models/small \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "user", "content": "What is 2+2?"}
    ]
  }'
```

#### JavaScript/TypeScript

```javascript
const response = await fetch(
  'https://unified-ai-backend.tj15982183241.workers.dev/v1/models/small',
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [
        { role: 'user', content: 'What is 2+2?' }
      ]
    })
  }
);

const data = await response.json();
console.log(data.content);
```

#### Python

```python
import requests

response = requests.post(
    'https://unified-ai-backend.tj15982183241.workers.dev/v1/models/small',
    json={
        'messages': [
            {'role': 'user', 'content': 'What is 2+2?'}
        ]
    }
)

print(response.json()['content'])
```

#### Go

```go
package main

import (
    "bytes"
    "encoding/json"
    "fmt"
    "net/http"
)

type Message struct {
    Role    string `json:"role"`
    Content string `json:"content"`
}

type Request struct {
    Messages []Message `json:"messages"`
}

type Response struct {
    Success   bool   `json:"success"`
    Content   string `json:"content"`
    Model     string `json:"model"`
    Provider  string `json:"provider"`
    Timestamp string `json:"timestamp"`
}

func main() {
    url := "https://unified-ai-backend.tj15982183241.workers.dev/v1/models/small"
    
    reqBody := Request{
        Messages: []Message{
            {Role: "user", Content: "What is 2+2?"},
        },
    }
    
    jsonData, _ := json.Marshal(reqBody)
    resp, _ := http.Post(url, "application/json", bytes.NewBuffer(jsonData))
    defer resp.Body.Close()
    
    var result Response
    json.NewDecoder(resp.Body).Decode(&result)
    fmt.Println(result.Content)
}
```

### 多轮对话示例

```bash
curl -X POST https://unified-ai-backend.tj15982183241.workers.dev/v1/models/small \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "system", "content": "You are a helpful math tutor"},
      {"role": "user", "content": "What is 5 * 6?"},
      {"role": "assistant", "content": "5 multiplied by 6 equals 30."},
      {"role": "user", "content": "Now what is 30 divided by 3?"}
    ]
  }'
```

---

## ⚡ Medium 档位 - 平衡型对话

### 端点

```
POST /v1/models/medium
```

### 适用场景

- ✅ 复杂对话
- ✅ 代码生成
- ✅ 深度分析
- ✅ 推理任务
- ✅ 技术问答

### 供应商优先级

1. **Groq** (llama-3.3-70b-versatile) - 280 tokens/s
2. **Gemini** (gemini-2.5-flash) - JSON Schema 支持
3. **Cohere** (command-r-plus-08-2024) - 128K 上下文
4. **DeepSeek** (deepseek-chat) - 推理专家
5. **WorkersAI** (llama-3.1-70b) - 边缘计算

### 性能指标

| 指标 | 值 |
|------|-----|
| 平均响应时间 | 5-10 秒 |
| 上下文窗口 | 32K - 128K tokens |
| 并发支持 | 中 |

### 请求示例

#### 代码生成

```bash
curl -X POST https://unified-ai-backend.tj15982183241.workers.dev/v1/models/medium \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": "Write a Python function to calculate Fibonacci numbers using recursion"
      }
    ]
  }'
```

#### JavaScript (Async/Await)

```javascript
async function askMediumModel(prompt) {
  const response = await fetch(
    'https://unified-ai-backend.tj15982183241.workers.dev/v1/models/medium',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: prompt }]
      })
    }
  );
  
  const data = await response.json();
  
  if (!data.success) {
    throw new Error(data.message);
  }
  
  return {
    content: data.content,
    model: data.model,
    provider: data.provider
  };
}

// 使用示例
const result = await askMediumModel('Explain async/await in JavaScript');
console.log(result.content);
```

#### Python (类封装)

```python
import requests
from typing import List, Dict

class AIBackendClient:
    def __init__(self, base_url: str):
        self.base_url = base_url
    
    def ask_medium(self, messages: List[Dict[str, str]]) -> Dict:
        response = requests.post(
            f'{self.base_url}/v1/models/medium',
            json={'messages': messages},
            timeout=30
        )
        response.raise_for_status()
        return response.json()

# 使用示例
client = AIBackendClient('https://unified-ai-backend.tj15982183241.workers.dev')
result = client.ask_medium([
    {'role': 'user', 'content': 'Write a quicksort implementation'}
])
print(result['content'])
```

---

## 🎯 Large 档位 - 旗舰级推理

### 端点

```
POST /v1/models/large
```

### 适用场景

- ✅ 高难度推理
- ✅ 长文本处理
- ✅ 专业领域分析
- ✅ 复杂代码生成
- ✅ 学术研究辅助

### 供应商优先级

1. **Gemini** (gemini-3-flash-preview) - 1M tokens 上下文 🌟
2. **Cohere** (command-a) - 256K 上下文
3. **DeepSeek** (deepseek-chat) - 推理专家

### 性能指标

| 指标 | 值 |
|------|-----|
| 平均响应时间 | 10-20 秒 |
| 上下文窗口 | 256K - **1M tokens** |
| 并发支持 | 低（质量优先）|

### Gemini 3 Flash Preview 特性

- 🚀 **上下文**: 1,048,576 tokens (1M!)
- 📊 **输出**: 最多 65,536 tokens
- 🎯 **能力**: 
  - Structured outputs (JSON Schema)
  - Function calling
  - Thinking mode (深度推理)
  - Code execution
  - Caching
- 📅 **知识截止**: 2025年1月

### 请求示例

#### 长文本分析

```bash
curl -X POST https://unified-ai-backend.tj15982183241.workers.dev/v1/models/large \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": "Analyze the impact of quantum computing on cryptography. Include current status, future implications, and timeline predictions."
      }
    ]
  }'
```

#### TypeScript (带错误处理)

```typescript
interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface AIResponse {
  success: boolean;
  content?: string;
  model?: string;
  provider?: string;
  timestamp?: string;
  message?: string;
  errors?: Array<{ provider: string; error: string }>;
}

async function queryLargeModel(
  messages: AIMessage[]
): Promise<string> {
  const response = await fetch(
    'https://unified-ai-backend.tj15982183241.workers.dev/v1/models/large',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages })
    }
  );

  const data: AIResponse = await response.json();

  if (!data.success) {
    throw new Error(`AI Error: ${data.message}`);
  }

  return data.content!;
}

// 使用示例
const answer = await queryLargeModel([
  {
    role: 'user',
    content: 'Explain quantum entanglement in detail'
  }
]);

console.log(answer);
```

---

## 👁️ Vision 档位 - 视觉多模态

### 端点

```
POST /v1/models/vision
```

### 适用场景

- ✅ 图像理解
- ✅ 视频分析
- ✅ 文档 OCR
- ✅ 图表解读
- ✅ 多模态问答

### 供应商优先级

1. **GLM-4.6V-Flash** (glm-4.6v-flash) - 9B, 免费
2. **GLM-4.6V** (glm-4.6v) - 106B, 付费备选

### 性能指标

| 指标 | 值 |
|------|-----|
| 平均响应时间 | 10-35 秒 |
| 上下文窗口 | 128K tokens |
| 支持格式 | JPG/PNG/WEBP/MP4/PDF |
| 文件大小限制 | < 100MB |

### 支持的内容类型

| 类型 | 字段 | 格式 | 示例 |
|------|------|------|------|
| 图像 | `image_url` | JPG/PNG/WEBP | 商品图、证件照 |
| 视频 | `video_url` | MP4/MOV | 教程视频 |
| 文档 | `file_url` | PDF/TXT | 发票、合同 |
| 文本 | `text` | 文本 | 提示词 |

### 请求格式

#### 单图理解

```bash
curl -X POST https://unified-ai-backend.tj15982183241.workers.dev/v1/models/vision \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "image_url",
            "image_url": {
              "url": "https://example.com/product.jpg"
            }
          },
          {
            "type": "text",
            "text": "What product is this and what is the price?"
          }
        ]
      }
    ]
  }'
```

#### 多图对比

```bash
curl -X POST https://unified-ai-backend.tj15982183241.workers.dev/v1/models/vision \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": [
          {"type": "image_url", "image_url": {"url": "https://example.com/before.jpg"}},
          {"type": "image_url", "image_url": {"url": "https://example.com/after.jpg"}},
          {"type": "text", "text": "Compare these two images"}
        ]
      }
    ]
  }'
```

#### 视频分析

```bash
curl -X POST https://unified-ai-backend.tj15982183241.workers.dev/v1/models/vision \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "video_url",
            "video_url": {"url": "https://example.com/tutorial.mp4"}
          },
          {
            "type": "text",
            "text": "Summarize the key steps in this video"
          }
        ]
      }
    ]
  }'
```

#### 文档提取

```bash
curl -X POST https://unified-ai-backend.tj15982183241.workers.dev/v1/models/vision \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "file_url",
            "file_url": {"url": "https://example.com/invoice.pdf"}
          },
          {
            "type": "text",
            "text": "Extract key information from this invoice"
          }
        ]
      }
    ]
  }'
```

#### JavaScript (Vision API)

```javascript
async function analyzeImage(imageUrl, question) {
  const response = await fetch(
    'https://unified-ai-backend.tj15982183241.workers.dev/v1/models/vision',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: imageUrl } },
              { type: 'text', text: question }
            ]
          }
        ]
      })
    }
  );

  const data = await response.json();
  return data.content;
}

// 使用示例
const result = await analyzeImage(
  'https://example.com/chart.png',
  'Analyze the trends in this chart'
);
console.log(result);
```

#### Python (Vision API)

```python
import requests

def analyze_vision(content_items):
    """
    分析多模态内容
    
    content_items: 列表，包含 image_url/video_url/file_url/text 对象
    """
    response = requests.post(
        'https://unified-ai-backend.tj15982183241.workers.dev/v1/models/vision',
        json={
            'messages': [
                {
                    'role': 'user',
                    'content': content_items
                }
            ]
        },
        timeout=60
    )
    
    data = response.json()
    if data['success']:
        return data['content']
    else:
        raise Exception(f"Vision API error: {data.get('message')}")

# 使用示例 - 图像分析
result = analyze_vision([
    {'type': 'image_url', 'image_url': {'url': 'https://example.com/image.jpg'}},
    {'type': 'text', 'text': 'Describe this image in detail'}
])
print(result)
```

### 向后兼容 - 纯文本

Vision 档位也支持纯文本输入（向后兼容）：

```bash
curl -X POST https://unified-ai-backend.tj15982183241.workers.dev/v1/models/vision \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "user", "content": "Hello"}
    ]
  }'
```

---

## 🏥 健康检查

### 端点

```
GET /v1/health
```

### 功能

检查所有已配置供应商的可用性，无需生成实际内容，**不消耗 API 配额**。

### 请求示例

```bash
curl https://unified-ai-backend.tj15982183241.workers.dev/v1/health
```

### 响应示例

```json
{
  "service_healthy": true,
  "operational_providers": 5,
  "total_providers": 7,
  "providers": [
    {
      "provider": "Gemini",
      "healthy": true,
      "status": "operational",
      "latency": 270
    },
    {
      "provider": "Groq",
      "healthy": true,
      "status": "operational",
      "latency": 361
    },
    {
      "provider": "Cohere",
      "healthy": false,
      "status": "HTTP 429",
      "latency": 256
    }
  ],
  "timestamp": "2025-12-29T10:30:00.000Z"
}
```

### 响应字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| `service_healthy` | boolean | 服务整体健康状态 |
| `operational_providers` | number | 可用供应商数量 |
| `total_providers` | number | 总供应商数量 |
| `providers` | array | 各供应商详细状态 |
| `providers[].provider` | string | 供应商名称 |
| `providers[].healthy` | boolean | 是否健康 |
| `providers[].status` | string | 状态描述 |
| `providers[].latency` | number | 响应延迟（毫秒）|

---

## ⚠️ 错误处理

### HTTP 状态码

| 状态码 | 说明 | 处理建议 |
|--------|------|----------|
| 200 | 成功 | 正常处理响应 |
| 400 | 请求格式错误 | 检查 JSON 格式和字段 |
| 500 | 所有供应商失败 | 检查健康状态，稍后重试 |
| 502 | 网关错误 | Worker 异常，联系管理员 |
| 504 | 超时 | 请求超时（30s），使用更小模型 |

### 错误响应格式

#### 验证错误 (400)

```json
{
  "success": false,
  "error": "VALIDATION_ERROR",
  "message": "messages must be a non-empty array",
  "field": "messages"
}
```

#### 所有供应商失败 (500)

```json
{
  "success": false,
  "message": "All providers failed",
  "errors": [
    {
      "provider": "Gemini",
      "error": "API quota exceeded"
    },
    {
      "provider": "Groq",
      "error": "Rate limit: 30 requests per minute"
    }
  ],
  "timestamp": "2025-12-29T10:30:00.000Z"
}
```

### 错误处理最佳实践

#### JavaScript

```javascript
async function callAI(messages, tier = 'small') {
  try {
    const response = await fetch(
      `https://unified-ai-backend.tj15982183241.workers.dev/v1/models/${tier}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages })
      }
    );

    const data = await response.json();

    if (!data.success) {
      // 处理业务错误
      console.error('AI Error:', data.message);
      if (data.errors) {
        data.errors.forEach(err => {
          console.error(`- ${err.provider}: ${err.error}`);
        });
      }
      throw new Error(data.message);
    }

    return data.content;
  } catch (error) {
    // 处理网络错误
    console.error('Network Error:', error.message);
    throw error;
  }
}
```

#### Python

```python
import requests
from typing import List, Dict

class AIClientError(Exception):
    """AI 客户端错误"""
    pass

def call_ai(messages: List[Dict], tier: str = 'small') -> str:
    url = f'https://unified-ai-backend.tj15982183241.workers.dev/v1/models/{tier}'
    
    try:
        response = requests.post(
            url,
            json={'messages': messages},
            timeout=30
        )
        response.raise_for_status()
        
        data = response.json()
        
        if not data.get('success'):
            error_msg = data.get('message', 'Unknown error')
            if 'errors' in data:
                errors = '\n'.join([
                    f"- {e['provider']}: {e['error']}" 
                    for e in data['errors']
                ])
                error_msg += f"\n{errors}"
            raise AIClientError(error_msg)
        
        return data['content']
        
    except requests.exceptions.Timeout:
        raise AIClientError('Request timeout (30s)')
    except requests.exceptions.RequestException as e:
        raise AIClientError(f'Network error: {str(e)}')
```

---

## 🚦 速率限制

### 当前限制

| 档位 | 限制 | 说明 |
|------|------|------|
| Small | 无限制 | 依赖供应商限制 |
| Medium | 无限制 | 依赖供应商限制 |
| Large | 无限制 | 依赖供应商限制 |
| Vision | 无限制 | 依赖供应商限制 |

### 供应商限制参考

| 供应商 | 免费额度 | RPM | 说明 |
|--------|----------|-----|------|
| Gemini | 1.5M tokens/天 | 15 | Google 账户限制 |
| Groq | 14,400 tokens/分钟 | 30 | 免费层限制 |
| Cohere | 试用额度 | 变动 | 需注册 API Key |
| DeepSeek | 按需付费 | 无限制 | 付费 API |
| WorkersAI | 10,000 requests/天 | 变动 | Cloudflare 限制 |

### 超出限制处理

当某个供应商超出限制时，系统会**自动切换到下一个供应商**，对用户透明。

---

## 💡 最佳实践

### 1. 选择合适的档位

```javascript
// ❌ 不推荐：简单问题使用 Large 档位
const answer = await callLarge("What is 2+2?");  // 浪费！

// ✅ 推荐：根据复杂度选择
const simpleAnswer = await callSmall("What is 2+2?");
const codeAnswer = await callMedium("Write a binary search");
const analysisAnswer = await callLarge("Analyze quantum computing impact");
```

### 2. 构建清晰的 System Prompt

```javascript
// ❌ 不推荐：没有 system prompt
{
  messages: [
    { role: "user", content: "Write code" }
  ]
}

// ✅ 推荐：使用 system prompt 定义行为
{
  messages: [
    { 
      role: "system", 
      content: "You are an expert Python developer. Always include error handling and type hints."
    },
    { 
      role: "user", 
      content: "Write a function to parse JSON files" 
    }
  ]
}
```

### 3. 多轮对话保留上下文

```javascript
// 维护对话历史
let conversation = [
  { role: "system", content: "You are a helpful assistant" }
];

async function chat(userMessage) {
  // 添加用户消息
  conversation.push({ role: "user", content: userMessage });
  
  // 调用 API
  const data = await callAPI(conversation);
  
  // 添加 AI 响应到历史
  conversation.push({ role: "assistant", content: data.content });
  
  return data.content;
}

// 使用
await chat("What is Python?");
await chat("Show me an example");  // 有上下文
```

### 4. 实现重试机制

```javascript
async function callWithRetry(messages, tier = 'small', maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await callAI(messages, tier);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      
      // 指数退避
      const delay = Math.pow(2, i) * 1000;
      console.log(`Retry ${i + 1}/${maxRetries} after ${delay}ms`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}
```

### 5. 使用健康检查

```javascript
// 定期检查服务健康状态
async function checkServiceHealth() {
  const health = await fetch(
    'https://unified-ai-backend.tj15982183241.workers.dev/v1/health'
  ).then(r => r.json());
  
  if (!health.service_healthy) {
    console.warn('Service degraded!');
    console.log(`${health.operational_providers}/${health.total_providers} providers available`);
  }
  
  return health;
}

// 每5分钟检查一次
setInterval(checkServiceHealth, 5 * 60 * 1000);
```

### 6. Vision API 优化

```javascript
// ❌ 不推荐：发送超大图片
const result = await analyzeImage('https://example.com/10mb-image.jpg');

// ✅ 推荐：压缩或调整大小后再发送
// 客户端压缩图片后上传到 CDN，然后传 URL
```

---

## 📦 SDK 示例

### JavaScript/TypeScript SDK

```typescript
// ai-backend-client.ts
export class AIBackendClient {
  private baseUrl: string;

  constructor(baseUrl: string = 'https://unified-ai-backend.tj15982183241.workers.dev') {
    this.baseUrl = baseUrl;
  }

  private async request(tier: string, messages: any[]) {
    const response = await fetch(`${this.baseUrl}/v1/models/${tier}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages })
    });

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message);
    }

    return data;
  }

  async small(messages: any[]) {
    return this.request('small', messages);
  }

  async medium(messages: any[]) {
    return this.request('medium', messages);
  }

  async large(messages: any[]) {
    return this.request('large', messages);
  }

  async vision(messages: any[]) {
    return this.request('vision', messages);
  }

  async health() {
    const response = await fetch(`${this.baseUrl}/v1/health`);
    return response.json();
  }
}

// 使用示例
const client = new AIBackendClient();
const result = await client.small([
  { role: 'user', content: 'Hello!' }
]);
console.log(result.content);
```

### Python SDK

```python
# ai_backend_client.py
import requests
from typing import List, Dict, Optional

class AIBackendClient:
    def __init__(self, base_url: str = 'https://unified-ai-backend.tj15982183241.workers.dev'):
        self.base_url = base_url
    
    def _request(self, tier: str, messages: List[Dict]) -> Dict:
        url = f'{self.base_url}/v1/models/{tier}'
        response = requests.post(url, json={'messages': messages}, timeout=30)
        response.raise_for_status()
        
        data = response.json()
        if not data.get('success'):
            raise Exception(data.get('message'))
        
        return data
    
    def small(self, messages: List[Dict]) -> Dict:
        return self._request('small', messages)
    
    def medium(self, messages: List[Dict]) -> Dict:
        return self._request('medium', messages)
    
    def large(self, messages: List[Dict]) -> Dict:
        return self._request('large', messages)
    
    def vision(self, messages: List[Dict]) -> Dict:
        return self._request('vision', messages)
    
    def health(self) -> Dict:
        response = requests.get(f'{self.base_url}/v1/health')
        return response.json()

# 使用示例
client = AIBackendClient()
result = client.small([
    {'role': 'user', 'content': 'Hello!'}
])
print(result['content'])
```

---

## 🔗 相关资源

- **完整文档**: [README.md](./README.md)
- **部署指南**: [DEPLOYMENT.md](./docs/DEPLOYMENT.md)
- **开发指南**: [DEVELOPMENT_GUIDE.md](./docs/DEVELOPMENT_GUIDE.md)
- **健康检查**: [HEALTH_CHECK.md](./docs/HEALTH_CHECK.md)
- **Vision 集成计划**: [VISION_PLAN.md](./VISION_PLAN.md)

---

## 📞 支持与反馈

- **Issues**: 通过项目仓库提交问题
- **Email**: service@example.com (替换为实际邮箱)
- **健康状态**: https://unified-ai-backend.tj15982183241.workers.dev/v1/health

---

## 📄 许可证

MIT License

---

**最后更新**: 2025年12月29日  
**API 版本**: 3.2
