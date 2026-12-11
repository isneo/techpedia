---
title: AG-UI（Agent–User Interaction Protocol）
summary: 连接 AI agent 后端与用户界面的开放事件协议，用一串标准化事件流传递文本、工具调用、状态、推理和人工中断。
aliases: [AG-UI, AGUI, Agent User Interaction Protocol, ag-ui-protocol]
category: ai/agents
tags: [protocol, streaming, frontend, sse, human-in-the-loop]
kind: protocol
status: draft
related:
  - target: mcp
    type: complementary
    note: MCP 连接 agent 与工具/数据，AG-UI 连接 agent 与用户界面，同一个 agent 可以同时用
  - target: a2a
    type: complementary
    note: A2A 连接 agent 与 agent；AG-UI 提供 A2A 中间件，可以通过 A2A 对接其他 agent
  - target: copilotkit
    type: complementary
    note: AG-UI 起源于 CopilotKit，CopilotKit 是主要的前端实现
  - target: a2ui
    type: complementary
    note: A2UI 是生成式 UI 规范，描述要渲染的组件；AG-UI 负责把它传到前端
  - target: pydantic-ai
    type: complementary
    note: Pydantic AI 内置 AG-UI 适配，可直接作为 AG-UI 后端
sources:
  - https://docs.ag-ui.com/introduction
  - https://docs.ag-ui.com/agentic-protocols
  - https://docs.ag-ui.com/concepts/architecture
  - https://docs.ag-ui.com/spec/1.0/index
  - https://docs.ag-ui.com/spec/1.0/changelog
  - https://docs.ag-ui.com/spec/1.0/events/index
  - https://docs.ag-ui.com/integrations
  - https://github.com/ag-ui-protocol/ag-ui
  - https://www.npmjs.com/package/@ag-ui/core
  - https://pypi.org/project/ag-ui-protocol/
created: 2026-12-10
updated: 2026-12-10
---

## 是什么

### 定位

AG-UI（Agent–User Interaction Protocol）是一个开放的事件协议，规定 AI agent 后端和面向用户的应用之间怎么通信。官方的定位是三层 agent 协议中的一层：

| 层 | 协议 | 连接的是 |
|---|---|---|
| Agent ↔ 用户 | **AG-UI** | agent 与用户界面 |
| Agent ↔ 工具和数据 | [MCP](../mcp/) | agent 与外部工具、数据源 |
| Agent ↔ Agent | A2A | agent 与其他 agent |

官方文档说三者互补，同一个 agent 往往同时使用三种协议。

AG-UI 源自 CopilotKit 与 LangChain、CrewAI 的合作，2025-04-09 公开仓库，协议本身用 MIT 协议开源。截至 2026-12-10：

| 包 | 版本 |
|---|---|
| `@ag-ui/core`、`@ag-ui/client`、`@ag-ui/encoder`（npm） | 1.0.5（2026-11-17） |
| `ag-ui-protocol`（PyPI） | 1.0.0（2026-09-17） |
| Go 社区 SDK（`sdks/community/go`） | 没有正式版本号，只有 commit 伪版本 |

规范已经到 1.0，官方另外列出了 Kotlin、Go、Dart、Java、Rust、Ruby、C++、.NET 等语言的 SDK，其中多数在仓库的 `community` 目录下。

### 能干什么

官方列出的能力包括：

- **流式对话**：逐 token 推送回复，支持取消和恢复。
- **前端工具调用**：agent 请求前端执行某个动作（比如打开弹窗、填写表单），前端把结果回传。
- **后端工具渲染**：把后端工具的调用过程和结果实时展示在界面上。
- **共享状态**：agent 和应用共享一份带类型的状态，用快照加增量（JSON Patch）同步。
- **人工中断**：运行中途暂停，等用户批准、修改或重试，不丢状态。
- **推理过程可视化**：展示模型的推理步骤；对厂商要求保密的推理内容，可以原样存储和回传而不读取。
- **子 agent**：标记某段输出是哪个子 agent 产生的，支持嵌套和并行。
- **生成式 UI**：配合 A2UI、MCP Apps 等规范，让 agent 下发界面组件。
- **自定义事件**：协议没覆盖的需求用 `CUSTOM` 事件扩展。

### 典型应用场景

- **产品里的 AI 助手（Copilot）**：前端用 CopilotKit 等库，后端换成任意支持 AG-UI 的 agent 框架，界面代码不用跟着改。
- **需要人工审批的 agent**：agent 执行删除、付款等操作前暂停，前端弹出确认框，用户确认后继续。
- **agent 操作界面**：agent 通过前端工具调用直接改页面上的表单、图表、画布。
- **长任务进度展示**：用活动事件和步骤事件展示「正在搜索」「正在分析第 3 份文件」之类的进度。
- **聊天渠道接入**：官方列出了 Slack、Microsoft Teams、React Native、终端等客户端。

### 怎么用起来

最常见的方式是：后端用已经内置 AG-UI 的框架，前端用 CopilotKit 或官方客户端。

官方列出的已集成框架有 LangGraph、Microsoft Agent Framework、Google ADK、AWS Strands Agents、Mastra、[Pydantic AI](../pydantic-ai/)、Agno、LlamaIndex、CrewAI、AG2、OpenAI Agents SDK、Claude Agent SDK、Claude Managed Agents、Cloudflare Agents 等；部署方面有 Amazon Bedrock AgentCore 原生支持。官方 AG-UI Dojo（dojo.ag-ui.com）按框架提供可运行的演示和代码。

```bash
npm install @ag-ui/client     # 前端 / TypeScript 客户端
pip install ag-ui-protocol    # Python 侧的事件类型与编码
```

一次交互的数据流：

```mermaid
sequenceDiagram
  participant U as 用户界面
  participant C as AG-UI Client
  participant A as Agent 后端
  U->>C: 用户输入
  C->>A: POST 运行输入（消息、状态、工具、上下文）
  A-->>C: RUN_STARTED
  A-->>C: TEXT_MESSAGE_* 流式文本
  A-->>C: TOOL_CALL_* 请求前端工具
  C->>U: 渲染文本 / 执行前端工具
  A-->>C: STATE_DELTA（JSON Patch）
  A-->>C: RUN_FINISHED（outcome：成功 / 中断 / 取消）
  U->>C: 用户确认中断
  C->>A: 下一次运行携带 resume 信息
```

这张图根据官方规范的事件族和中断恢复模式整理，省略了步骤、推理、活动等可选事件。

### 解决了什么问题

官方的论点是，agent 应用打破了传统的「请求–响应」模式：

- agent **运行时间长**，并且要**流式输出**中间过程，还常常跨多轮。
- agent 的行为**不确定**，还可能**不确定地操控界面**。
- 输入输出同时有**结构化和非结构化**内容：文本、语音、工具调用、状态更新混在一起。
- agent 会**组合**：调用子 agent，甚至递归调用。

这些需求放在 REST 或 GraphQL 接口后面很难做好。没有统一协议时，每个前端都要针对每个 agent 框架的流式格式单独适配。AG-UI 把这些交互统一成一种事件流，前端和后端各自实现一次。

## 相关概念

| 维度 | AG-UI | MCP | A2A | A2UI / MCP Apps |
|---|---|---|---|---|
| 连接对象 | agent ↔ 用户界面 | agent ↔ 工具和数据 | agent ↔ agent | agent 下发的界面组件 |
| 性质 | 事件流协议 | 工具调用协议 | agent 协作协议 | 生成式 UI 规范 |
| 发起方 | CopilotKit 与社区 | Anthropic 发起 | Google 发起 | A2UI 由 Google 发布；MCP Apps 是 MCP 扩展 |
| 与 AG-UI 的关系 | — | 互补，AG-UI 可以「代理」MCP agent | 互补，有 A2A 中间件 | AG-UI 负责传输，规范负责描述界面 |

MCP、A2A 的发起方和与 AG-UI 的关系来自 AG-UI 官方文档的描述。官方特别提醒：A2UI 和 AG-UI 名字相近但不是一回事，A2UI 描述「画什么组件」，AG-UI 负责「怎么把事件送到前端」，两者可以配合使用。

### 与各框架自带流式协议的区别

很多框架有自己的流式格式，例如 Vercel AI SDK 的数据流协议。[Pydantic AI](../pydantic-ai/) 同时支持 AG-UI 和 Vercel AI 两种 UI 事件流。区别在于：框架自带格式通常只服务该框架或该前端库；AG-UI 的目标是跨框架、跨语言的公共标准，并把中断、共享状态、子 agent 等语义写进了规范。

### 选型考虑

- **前端要对接多个 agent 框架，或将来可能换框架**：用 AG-UI，界面层不和某个框架绑定。
- **需要人工审批、共享状态、前端工具调用**：AG-UI 规范里已有现成语义，不用自己设计。
- **只是一个简单的聊天框，后端固定**：直接用框架自带的流式接口可能更省事。
- **后端是 Go 服务**：Go SDK 目前在社区目录下、没有正式版本号，生产使用前要评估成熟度，或按规范自行实现 HTTP + SSE 编码。

## 架构与原理

### 组成部分

```mermaid
flowchart LR
  subgraph FE[前端]
    App[应用<br/>聊天 / 任意 AI 功能]
    Client[AG-UI Client<br/>如 HttpAgent]
  end
  subgraph BE[后端]
    A1[Agent A]
    Proxy[安全代理]
    A2[Agent B]
    A3[Agent C]
  end
  App <--> Client
  Client <-->|AG-UI| A1
  Client <-->|AG-UI| Proxy
  Proxy <-->|AG-UI| A2
  Proxy <-->|AG-UI| A3
```

此图改自官方架构文档。

- **应用**：面向用户的界面。
- **AG-UI Client**：通用客户端（如 `HttpAgent`），或用于对接已有协议的专用客户端。
- **Agent**：处理请求、产生流式事件的后端 agent。
- **安全代理**：在中间提供额外能力、路由到多个 agent 的后端服务。

### 设计原则

- **事件驱动**：agent 运行时发出标准化事件，客户端按事件处理更新。
- **双向交互**：agent 接收用户输入，支持人和 agent 协作。
- **中间件层**：事件不必完全符合 AG-UI 格式，只要能转换成 AG-UI 兼容事件即可，现有框架可以用较小的代价接入。
- **传输无关**：协议不强制传输方式。1.0 规范定义了两种标准绑定：默认的 **HTTP + SSE**（POST 运行输入，`text/event-stream` 返回事件流）和二进制的 **HTTP + Protobuf**（返回带长度前缀的 protobuf 帧）。架构文档还提到 WebSocket、webhook 等方式。

### 运行（Run）

一次运行是基本的交互单位：应用发送一条**运行输入**（消息历史、状态、可用工具、上下文、resume 信息等），agent 返回一条事件流，以 `RUN_STARTED` 开始，以 `RUN_FINISHED` 或 `RUN_ERROR` 结束。

### 八个事件族

1.0 规范把 31 种事件类型分成八族：

| 事件族 | 事件 | 模式 | 由谁消费 |
|---|---|---|---|
| 运行与步骤 | `RUN_STARTED`、`RUN_FINISHED`、`RUN_ERROR`、`STEP_STARTED`、`STEP_FINISHED` | 生命周期 | 客户端本身 |
| 文本消息 | `TEXT_MESSAGE_*` | 流式 | 界面 |
| 工具调用 | `TOOL_CALL_*` | 流式 | 应用 |
| 推理 | `REASONING_*` | 流式 | 界面 |
| 状态 | `STATE_SNAPSHOT`、`STATE_DELTA`、`MESSAGES_SNAPSHOT` | 快照–增量 | 应用的状态存储 |
| 活动 | `ACTIVITY_SNAPSHOT`、`ACTIVITY_DELTA` | 快照–增量 | 界面 |
| 子 agent | `SUBAGENT_STARTED`、`SUBAGENT_FINISHED`、`SUBAGENT_ERROR` | 生命周期 | 客户端本身 |
| 透传 | `RAW`、`CUSTOM` | 独立事件 | 应用，按需启用 |

**只有运行生命周期是生产方必须发出的**，其余事件族在有内容时才发。消费方必须能接受所有事件族，即使用不到也不能当成错误。

### 三种事件模式

- **流式**：文本、工具参数、推理内容按「打开–内容–关闭」的顺序分片发送，也有合并成块的形式。
- **快照与增量**：状态、活动这类会变化的值，要么整份替换（快照），要么用 JSON Patch 修改（增量）。
- **中断与恢复**：运行以 `RUN_FINISHED` 结束，`outcome` 标明正在等待什么；下一次运行在运行输入里带上 resume 信息作为回答。

### 1.0 相对 0.x 的主要变化

官方变更页列出的要点：

- **有了正式规范**：0.x 只定义了数据结构，行为规则实际藏在 TypeScript 客户端里。1.0 用 BCP 14 规范用语（MUST / SHOULD 等）写明了时序、未知与格式错误的处理、警告和归属规则。
- **运行会报告结束方式**：`RUN_FINISHED` 增加可选的 `outcome`，区分成功、中断（附带等待内容）和主动取消，并配套中断恢复模式。
- **子 agent**：用 `subagentRunId` 标注委派工作的归属，新增 `SUBAGENT_*` 事件。
- **推理取代 thinking**：0.x 的 `THINKING_*` 事件退役，换成推理事件族，并新增 `REASONING_ENCRYPTED_VALUE` 用来存储并原样回传厂商的加密推理内容。旧事件在兼容层翻译，不会直接丢弃。
- **活动事件**：新增 `ACTIVITY_SNAPSHOT`、`ACTIVITY_DELTA`，承载结构化进度。
- **区分未知和格式错误**：不认识的事件、字段先保留给翻译层，执行阶段再丢弃并发出警告；已知事件的值格式错误则是致命错误。

## 总结与趋势

agent 协议正在分层：MCP 管工具和数据，A2A 管 agent 之间协作，AG-UI 管 agent 和人之间的交互。AG-UI 的价值在于把「流式文本、工具调用、共享状态、人工中断、子 agent」这些 agent 应用特有的交互统一成一种事件流，让前端不再绑定某个 agent 框架。

有依据的观察：

- **主流框架已经广泛接入。** 官方集成列表覆盖 LangGraph、Google ADK、Microsoft Agent Framework、Strands、Mastra、Pydantic AI、CrewAI、OpenAI Agents SDK、Claude Agent SDK 等，部署侧有 Amazon Bedrock AgentCore 原生支持。
- **协议从「事实标准」走向正式规范。** 1.0 把原本藏在 TypeScript 客户端里的行为写成了规范，并定义了 Protobuf 二进制传输，说明它在为多语言实现和生产环境做准备。
- **和生成式 UI 规范分工。** A2UI、MCP Apps 等规范负责描述界面组件，AG-UI 定位为承载它们的传输层，官方文档也在专门区分这两类概念。
- **各语言 SDK 成熟度不一。** TypeScript 和 Python 包已经到 1.x；Go、Rust、Ruby 等多在 `community` 目录下，Go SDK 还没有正式版本号。

未核实：GitHub star 数（GitHub API 被限流）；架构文档写的「16 种标准事件」与 1.0 规范的「31 种事件类型」口径不同，本卡以 1.0 规范为准；各事件的具体字段；CopilotKit 与 AG-UI 项目的治理关系（官方只说 AG-UI 源自 CopilotKit 的合作）；SDK 安装命令按包名推断，未逐一对照各 SDK 文档。
