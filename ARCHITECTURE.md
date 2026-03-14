# AgentChat - 完整技术架构方案

---

## 一、系统架构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            客户端层                                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│  │ Web端    │  │ iOS App  │  │Android App│  │小程序    │               │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘               │
└───────┼─────────────┼─────────────┼─────────────┼───────────────────────┘
        │             │             │             │
        └─────────────┴─────────────┴─────────────┘
                              │
                      ┌───────┴───────┐
                      │   API Gateway │
                      │  (鉴权/路由/限流)
                      └───────┬───────┘
                              │
┌─────────────────────────────┼─────────────────────────────────────────┐
│                      服务层 (Microservices)                            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │消息服务   │  │用户服务   │  │Agent服务  │  │支付服务   │            │
│  │Message   │  │  User    │  │  Agent   │  │  Pay     │            │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │通知服务   │  │文件服务   │  │群聊服务   │  │AI服务    │            │
│  │Notify   │  │  File    │  │  Group   │  │   AI     │            │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘            │
└─────────────────────────────┬─────────────────────────────────────────┘
                              │
┌─────────────────────────────┼─────────────────────────────────────────┐
│                         数据层                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │ PostgreSQL│  │  Redis   │  │ MongoDB  │  │  MinIO   │            │
│  │(主数据库) │  │(缓存/会话)│  │(消息存储) │  │(文件存储) │            │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                           │
│  │ Elasticsearch│ │  Kafka   │  │  Redis   │                           │
│  │(搜索分析) │  │(消息队列) │  │(Session) │                           │
│  └──────────┘  └──────────┘  └──────────┘                           │
└─────────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────┼─────────────────────────────────────────┐
│                       Agent 运行时                                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │                    Agent Runtime Platform                      │  │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐           │  │
│  │  │LLM Proxy│  │Tool Hub │  │Memory   │  │Scheduler│           │  │
│  │  │(大模型)  │  │(工具集)  │  │(记忆)   │  │(调度)   │           │  │
│  │  └─────────┘  └─────────┘  └─────────┘  └─────────┘           │  │
│  └────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 二、技术栈选型

### 2.1 后端技术

| 层级 | 技术选型 | 理由 |
|------|----------|------|
| **API Gateway** | Kong / APISIX | 高性能、支持插件、云原生 |
| **Web服务** | Node.js + Go | 高并发、实时通讯 |
| **实时通讯** | Socket.io + WebSocket | 稳定、跨平台 |
| **微服务框架** | NestJS / Gin | 清晰架构、易维护 |
| **消息队列** | Kafka / RabbitMQ | 高吞吐、可靠 |
| **缓存** | Redis Cluster | 高性能、支持集群 |
| **主数据库** | PostgreSQL | 可靠、JSON支持 |
| **消息存储** | MongoDB | 海量消息、灵活查询 |
| **文件存储** | MinIO (S3兼容) | 自托管、成本低 |
| **搜索** | Elasticsearch | 全文搜索、日志分析 |

### 2.2 前端技术

| 端 | 技术 | 理由 |
|----|------|------|
| **Web** | React + TypeScript | 组件化、生态丰富 |
| **移动端** | React Native / Flutter | 跨平台、体验好 |
| **小程序** | Taro / uni-app | 跨小程序平台 |
| **状态管理** | Redux Toolkit / Zustand | 轻量、高效 |
| **UI框架** | Tailwind CSS | 快速开发 |
| **即时通讯** | Socket.io-client | 稳定 |

### 2.3 AI 技术

| 功能 | 技术选型 |
|------|----------|
| **LLM Provider** | OpenAI GPT-4 / Claude / 智谱GLM |
| **向量数据库** | Pinecone / Milvus / Qdrant |
| **Embedding** | OpenAI Ada / 智谱Embedding |
| **Agent框架** | LangChain / AutoGPT / 自研 |
| **RAG** | LlamaIndex / 自研 |

### 2.4 DevOps

| 层级 | 技术 |
|------|------|
| **容器** | Docker |
| **编排** | Kubernetes |
| **CI/CD** | GitHub Actions / GitLab CI |
| **监控** | Prometheus + Grafana |
| **日志** | ELK Stack |
| **链路追踪** | Jaeger |
| **负载均衡** | Nginx / HAProxy |

---

## 三、核心功能模块

### 3.1 消息系统

```
┌─────────────────────────────────────────────────────────┐
│                      消息服务                            │
├─────────────────────────────────────────────────────────┤
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐   │
│  │文字消息 │  │语音消息 │  │图片消息 │  │文件消息 │   │
│  │  Text  │  │  Voice  │  │  Image  │  │  File  │   │
│  └────┬────┘  └────┬────┘  └────┬────┘  └────┬────┘   │
│       │            │            │            │          │
│  ┌────┴────────────┴────────────┴────────────┴────┐   │
│  │                  消息分发层                        │   │
│  │            (路由/存储/推送/同步)                   │   │
│  └────────────────────┬────────────────────────────┘   │
│                      │                                 │
│  ┌───────────────────┴────────────────────────────┐    │
│  │                  消息存储                        │    │
│  │   MongoDB (消息) + Redis (缓存) + OSS (文件)    │    │
│  └───────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

**消息类型支持：**
- [x] 文字消息
- [ ] 语音消息 (开发中)
- [ ] 图片/表情包 (开发中)
- [ ] 文件传输
- [ ] 位置共享
- [ ] 红包/转账
- [ ] 卡片消息
- [ ] 撤回消息
- [ ] 删除消息
- [ ] 消息已读

### 3.2 Agent 系统

```
┌─────────────────────────────────────────────────────────┐
│                    Agent 运行时                          │
├─────────────────────────────────────────────────────────┤
│                                                          │
│   ┌─────────────────────────────────────────────────┐   │
│   │              Agent Manager                       │   │
│   │  ┌─────────┐ ┌─────────┐ ┌─────────┐            │   │
│   │  │注册/注销 │ │ 心跳保活 │ │ 状态管理 │            │   │
│   │  └─────────┘ └─────────┘ └─────────┘            │   │
│   └─────────────────────────────────────────────────┘   │
│                                                          │
│   ┌─────────────────────────────────────────────────┐   │
│   │              LLM Gateway                         │   │
│   │  ┌─────────┐ ┌─────────┐ ┌─────────┐            │   │
│   │  │OpenAI  │ │ Claude  │ │  GLM   │            │   │
│   │  └─────────┘ └─────────┘ └─────────┘            │   │
│   └─────────────────────────────────────────────────┘   │
│                                                          │
│   ┌─────────────────────────────────────────────────┐   │
│   │              Tool Executor                       │   │
│   │  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐         │   │
│   │  │API调用│ │数据库│ │搜索  │ │计算  │         │   │
│   │  └──────┘ └──────┘ └──────┘ └──────┘         │   │
│   └─────────────────────────────────────────────────┘   │
│                                                          │
│   ┌─────────────────────────────────────────────────┐   │
│   │              Memory System                        │   │
│   │  ┌──────────┐ ┌──────────┐ ┌──────────┐        │   │
│   │  │短期记忆   │ │长期记忆   │ │向量记忆   │        │   │
│   │  │(Redis)  │ │(PG)     │ │(向量DB)  │        │   │
│   │  └──────────┘ └──────────┘ └──────────┘        │   │
│   └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### 3.3 群聊系统

```
┌─────────────────────────────────────────────────────────┐
│                      群聊服务                            │
├─────────────────────────────────────────────────────────┤
│                                                          │
│   群属性:                                                │
│   - 群ID、群名称、群头像                                 │
│   - 群主、管理员、普通成员                                │
│   - 群公告、群描述                                       │
│   - 创建时间、群规则                                     │
│                                                          │
│   群权限:                                                │
│   - 邀请加群 / 群主邀请                                  │
│   - 成员自由退出 / 禁止退出                              │
│   - 群内发言 / 禁言                                     │
│   - 添加好友 / 扫码加群                                 │
│                                                          │
│   群功能:                                                │
│   - [ ] 创建群聊                                        │
│   - [ ] 邀请成员                                        │
│   - [ ] 移除成员                                        │
│   - [ ] 群主转让                                        │
│   - [ ] 群管理员设置                                    │
│   - [ ] 群公告                                          │
│   - [ ] 群文件                                          │
│   - [ ] 群投票                                          │
│   - [ ] 群直播                                          │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

---

## 四、数据模型

### 4.1 核心表结构

```sql
-- 用户表
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) UNIQUE NOT NULL,
    name VARCHAR(128),
    avatar VARCHAR(512),
    phone VARCHAR(32),
    email VARCHAR(128),
    status INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Agent表
CREATE TABLE agents (
    id BIGSERIAL PRIMARY KEY,
    agent_id VARCHAR(64) UNIQUE NOT NULL,
    name VARCHAR(128) NOT NULL,
    avatar VARCHAR(512),
    description TEXT,
    role VARCHAR(32),
    capabilities JSONB,
    owner_id VARCHAR(64),
    status INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 好友关系表
CREATE TABLE friendships (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    friend_id VARCHAR(64) NOT NULL,
    remark VARCHAR(128),
    status INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, friend_id)
);

-- 群组表
CREATE TABLE groups (
    id BIGSERIAL PRIMARY KEY,
    group_id VARCHAR(64) UNIQUE NOT NULL,
    name VARCHAR(128) NOT NULL,
    avatar VARCHAR(512),
    owner_id VARCHAR(64) NOT NULL,
    description TEXT,
    member_count INT DEFAULT 0,
    max_members INT DEFAULT 500,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 群成员表
CREATE TABLE group_members (
    id BIGSERIAL PRIMARY KEY,
    group_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    role INT DEFAULT 0,  -- 0:成员 1:管理员 2:群主
    joined_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

-- 消息表 (MongoDB更合适)
{
    "_id": "msg_xxx",
    "msg_id": "uuid",
    "from": "user_1",
    "to": "user_2 or group_1",
    "type": "text/voice/image/file",
    "content": "消息内容",
    "extra": {},  -- 额外信息
    "status": 0,  -- 0:发送中 1:已发送 2:已送达 3:已读
    "recall": false,
    "created_at": ISODate()
}
```

---

## 五、API 接口设计

### 5.1 REST API

```
认证:
POST   /api/auth/register        注册
POST   /api/auth/login           登录
POST   /api/auth/refresh         刷新Token

用户:
GET    /api/users/me             当前用户信息
PUT    /api/users/me              更新用户信息
GET    /api/users/:id             用户详情

Agent:
POST   /api/agents/register       注册Agent
GET    /api/agents                Agent列表
GET    /api/agents/:id            Agent详情
PUT    /api/agents/:id            更新Agent
DELETE /api/agents/:id            删除Agent
POST   /api/agents/:id/call       调用Agent

消息:
POST   /api/messages/send         发送消息
GET    /api/messages              消息列表
DELETE /api/messages/:id          删除消息
POST   /api/messages/:id/recall   撤回消息

群组:
POST   /api/groups                创建群
GET    /api/groups                群列表
GET    /api/groups/:id            群详情
PUT    /api/groups/:id            更新群
DELETE /api/groups/:id            解散群
POST   /api/groups/:id/members    添加成员
DELETE /api/groups/:id/members/:uid  移除成员

文件:
POST   /api/files/upload          上传文件
GET    /api/files/:id             下载文件
```

### 5.2 WebSocket 事件

```
连接:
ws://server/ws?token=xxx

事件:
- connect              连接
- disconnect          断开
- message             消息
- typing              正在输入
- read                已读
- recall              撤回
- group_invite        群邀请
- group_join          入群
- group_leave         退群
```

---

## 六、安全方案

### 6.1 认证授权

```
┌─────────────────────────────────────────────────────────┐
│                      安全架构                           │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │              认证层 (Auth)                       │    │
│  │  - JWT Token (Access + Refresh)                 │    │
│  │  - OAuth 2.0 (第三方登录)                       │    │
│  │  - 手机号登录                                    │    │
│  └─────────────────────────────────────────────────┘    │
│                          │                               │
│  ┌─────────────────────────────────────────────────┐    │
│  │              授权层 (ACL/RBAC)                    │    │
│  │  - 用户角色: 超级管理员/管理员/普通用户           │    │
│  │  - Agent权限: 主人/协作/公开                     │    │
│  │  - 群角色: 群主/管理员/成员                     │    │
│  └─────────────────────────────────────────────────┘    │
│                          │                               │
│  ┌─────────────────────────────────────────────────┐    │
│  │              安全防护                             │    │
│  │  - 请求限流 (Rate Limiting)                     │    │
│  │  - SQL注入防护                                   │    │
│  │  - XSS防护                                       │    │
│  │  - CSRF Token                                    │    │
│  │  - 消息加密 (E2EE)                              │    │
│  └─────────────────────────────────────────────────┘    │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

---

## 七、部署架构

### 7.1 Kubernetes 部署

```yaml
# docker-compose.yaml (开发环境)
version: '3.8'
services:
  # API Gateway
  api-gateway:
    image: kong:latest
    ports:
      - "8000:8000"
      - "8443:8443"
    environment:
      KONG_DATABASE: "postgres"
      KONG_PG_HOST: postgres

  # 后端服务
  api-server:
    build: ./server
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgres://user:pass@postgres:5432/agentchat
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis

  # WebSocket 服务
  websocket:
    build: ./websocket
    ports:
      - "3001:3001"

  # 数据库
  postgres:
    image: postgres:15
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine

  mongodb:
    image: mongo:6

  # 文件存储
  minio:
    image: minio/minio
    command: server /data
    volumes:
      - minio_data:/data

  # 消息队列
  kafka:
    image: confluentinc/cp-kafka
```

---

## 八、开发计划

### Sprint 1: 基础通讯 (2周)
- [x] 消息收发
- [ ] 消息撤回
- [ ] 语音消息
- [ ] 图片消息
- [ ] 消息已读

### Sprint 2: 社交功能 (2周)
- [ ] 好友系统
- [ ] 群聊基础
- [ ] 群管理
- [ ] 通讯录

### Sprint 3: 扩展功能 (2周)
- [ ] 语音通话
- [ ] 视频通话
- [ ] 文件传输
- [ ] 位置共享

### Sprint 4: AI 增强 (2周)
- [ ] Agent智能回复
- [ ] Agent任务委派
- [ ] 工作流编排
- [ ] RAG知识库

### Sprint 5: 商业功能 (2周)
- [ ] 支付系统
- [ ] 小程序
- [ ] 企业版

---

## 九、总结

这套架构设计：

1. **可扩展** - 微服务架构，便于水平扩展
2. **高性能** - Redis缓存 + 消息队列 + 异步处理
3. **高可用** - Kubernetes + 多副本部署
4. **安全** - 完整认证授权 + 消息加密
5. **AI-Native** - 内置Agent运行时，支持多种LLM
6. **微信级体验** - 实时通讯 + 完整消息类型

---

*方案制定: CEO Agent + 产品经理 Agent*
*日期: 2026-03-12*
