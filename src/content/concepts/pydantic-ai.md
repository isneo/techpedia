---
title: Pydantic AI
summary: Pydantic 团队出品的 Python agent 框架，以类型安全、模型无关和可组合的 capability 为核心，覆盖从结构化抽取到长时运行多 agent 的生产场景。
aliases: [PydanticAI, pydantic-ai, Pydantic AI Harness, Pydantic Evals, Pax]
category: ai/agents
tags: [python, agent-framework, type-safe, structured-output, durable-execution]
kind: framework
status: draft
related:
  - target: pydantic
    type: built-on
    note: 输出、工具参数、依赖都用 Pydantic 模型做校验
  - target: pydantic-graph
    type: built-on
    note: 每个 Agent 的执行循环由 pydantic-graph 状态机驱动
  - target: mcp
    type: complementary
    note: 既可作 MCP 客户端调用外部工具，也可在 MCP Server 内运行 agent
  - target: agent-skills
    type: complementary
    note: on-demand capability 按 Agent Skills 方式按需加载指令与工具
  - target: langgraph
    type: alternative
    note: 同为 Python agent 编排框架，LangGraph 以显式图为主
  - target: openai-agents-sdk
    type: alternative
    note: OpenAI 官方 SDK，默认偏 OpenAI 模型
  - target: claude-agent-sdk
    type: compared-with
    note: 封装 Claude Code CLI，只用 Claude 模型，harness 不可重组
  - target: deepseek-harness
    type: compared-with
    note: 都把 agent 能力做成可插拔组件：capability 对应 plugin
  - target: logfire
    type: complementary
    note: 官方可观测平台，基于 OpenTelemetry
sources:
  - https://ai.pydantic.dev/
  - https://github.com/pydantic/pydantic-ai
  - https://pypi.org/project/pydantic-ai/
  - https://pydantic.dev/docs/ai/overview/index.md
  - https://pydantic.dev/docs/ai/core-concepts/agent/index.md
  - https://pydantic.dev/docs/ai/harness/index.md
  - https://pydantic.dev/docs/ai/capabilities/overview/index.md
  - https://pydantic.dev/docs/ai/capabilities/durable_execution/overview/index.md
  - https://pydantic.dev/docs/ai/comparisons/overview/index.md
  - https://pydantic.dev/docs/ai/comparisons/vs-langchain-langgraph/index.md
  - https://pydantic.dev/docs/ai/comparisons/vs-openai-agents-sdk/index.md
  - https://pydantic.dev/docs/ai/comparisons/vs-claude-agent-sdk/index.md
created: 2026-12-10
updated: 2026-12-10
---

## 是什么

### 定位

Pydantic AI 是 Pydantic 团队维护的开源 Python agent 框架（MIT 协议，要求 Python 3.11+）。官方自称「the Python AI SDK」：一个带类型的 agent 循环，换模型只需改一个字符串。Pydantic Validation 本身已是 OpenAI SDK、Anthropic SDK、Google ADK、LangChain 和 FastAPI 的校验层，Pydantic AI 把同样的类型校验思路用到 agent 上。

截至 2026-12-10，PyPI 最新版本是 2.80.0（2026-12-09 发布）。1.x 线仍有维护版本（如 1.107.12）。

围绕核心库，官方提供一整套配套组件：

| 组件 | 作用 |
|---|---|
| `pydantic-ai` | 核心库：Agent、工具、结构化输出、依赖注入、模型适配 |
| Pydantic AI Harness | 官方 capability 库，含文件/Shell 工具、记忆、子 agent、上下文管理，以及完整的 `Coder`、`Researcher` agent |
| Pax | 基于 Harness `Coder` 的终端编码 agent TUI，也能运行任意 Pydantic AI agent |
| Pydantic Evals | 代码优先的评测框架，对最终输出和工具调用轨迹打分 |
| Pydantic Graph | 带类型的异步图/状态机库 |
| Pydantic Logfire | 基于 OpenTelemetry 的可观测平台（商业产品，非必需） |

### 典型应用场景

- **结构化数据抽取**：让模型输出一个经过校验的 Pydantic 模型，校验失败时自动把错误回传给模型重试。
- **业务 agent**：例如官方示例里的银行客服 agent，通过依赖注入把数据库连接带进指令和工具。
- **编码与研究 agent**：直接组合 Harness 的 `Coder`、`Researcher`，或用 Pax 在终端里使用。
- **长时运行的生产 agent**：接入 Temporal、DBOS 等持久化执行引擎，进程崩溃后从最后完成的步骤恢复，支持人工审批。
- **语音 agent**：同一套工具和 capability 可用于 realtime 语音会话。

### 怎么用起来

```bash
pip install pydantic-ai        # 全量
pip install "pydantic-ai-slim[openai]"   # 只装需要的 provider
```

```python
from dataclasses import dataclass
from pydantic import BaseModel
from pydantic_ai import Agent, RunContext

@dataclass
class Deps:
    customer_id: int

class Answer(BaseModel):
    reply: str
    risk: int

agent = Agent("openai:gpt-5", deps_type=Deps, output_type=Answer,
              instructions="你是银行客服。")

@agent.tool
async def balance(ctx: RunContext[Deps]) -> float:
    return 123.4  # 实际业务里用 ctx.deps 查库

result = agent.run_sync("我的余额是多少？", deps=Deps(customer_id=1))
print(result.output)   # Answer 实例，IDE 和类型检查器都知道它的类型
```

上面的模型名只作示意，换成 `anthropic:...`、`google:...` 或任何已支持的 provider 即可。测试时用 `Agent.override` 换成 `TestModel` 或 `FunctionModel`，不调用真实 LLM。

### 解决了什么问题

- **LLM 输出不可靠**：输出、工具参数、依赖都走 Pydantic 校验，类错误从运行时提前到写代码时由类型检查器发现。
- **厂商锁定**：官方文档列出 30 多个 provider（OpenAI、Anthropic、Gemini、Bedrock、Azure、DeepSeek、Kimi、智谱 GLM、Ollama、OpenAI 兼容网关等），并支持 fallback 模型。
- **从原型到生产的缺口**：重试、超时、用量限制、可观测、评测、持久化执行、人工审批都由框架或官方组件提供，不需要自己拼。

## 相关概念

下表综合官方对比页与已有卡片。注意官方对比页由 Pydantic 团队撰写，立场偏向自家框架。

| 维度 | Pydantic AI | LangChain / LangGraph | OpenAI Agents SDK | Claude Agent SDK | DeepSeek Harness |
|---|---|---|---|---|---|
| 语言 | Python | Python（另有 JS 版） | Python | Python，封装 TypeScript 的 `claude` CLI | 见 [deepseek-harness](../deepseek-harness/) 卡 |
| 模型 | 多厂商，字符串切换 | 多厂商 | OpenAI 优先，其他经 LiteLLM | 仅 Claude（Anthropic、Bedrock、Vertex、Foundry） | 插件化接入 |
| 扩展机制 | capability 与 toolset；Harness 提供 110+ 个 | middleware、callbacks | tools、guardrails、handoffs | hooks、`allowed_tools` | plugin |
| 现成 harness | `Coder`、`Researcher`，可拆可组合 | `deepagents` 或基于 LangGraph 自建 | `SandboxAgent` | Claude Code 的 harness，可扩展不可重组 | 本身即 runtime |
| 可观测 | OpenTelemetry，可接 Logfire | LangSmith（OTel） | OpenAI tracing，OTel 需适配 | CLI 输出 OTel | 未核实 |
| 编排风格 | 普通 Python 控制流为主，需要时用 Pydantic Graph | 显式图（LangGraph） | handoff 交接 | 由 CLI 内部循环决定 | 插件调度 |

### 选型考虑

- **需要强类型、结构化输出、多模型切换**：Pydantic AI 的核心优势。团队已经在用 FastAPI/Pydantic 时迁移成本低。
- **工作流本身就是复杂的图、需要可视化状态机和检查点**：LangGraph 生态更成熟，Pydantic AI 用 Pydantic Graph 或持久化执行引擎覆盖类似需求。
- **只用 Claude、想直接复用 Claude Code 的能力**：Claude Agent SDK 上手最快，代价是 harness 不能重组、模型绑定。
- **只用 OpenAI、偏好 handoff 模式**：OpenAI Agents SDK 更贴近 OpenAI 平台功能。
- **团队在 B 站内网经 OpenAI 兼容网关调模型**：Pydantic AI 支持任意 OpenAI 兼容 endpoint，理论上可直接接 llmapi 网关（未在内网实测）。

与 [mcp](../mcp/) 是互补关系：Pydantic AI 可作 MCP 客户端（Streamable HTTP、SSE、stdio），也可在自己的 MCP Server 工具里运行 agent 并经 sampling 回调客户端的模型。与 [agent-skills](../agent-skills/) 的关系体现在 on-demand capability：模型先只看到一行目录，需要时再调用 `load_capability` 加载完整指令和工具，也能直接从 Markdown 技能文件加载。

## 架构与原理

```mermaid
flowchart TB
  subgraph App[应用层]
    Spec[Agent / Agent Spec YAML]
    Deps[依赖注入 deps_type]
  end
  subgraph Core[pydantic-ai 核心]
    Loop[Agent 循环<br/>pydantic-graph 状态机]
    Cap[Capability<br/>工具+指令+hooks+设置]
    Out[输出校验<br/>tool / native / prompted]
    Model[Model 抽象<br/>30+ provider]
  end
  subgraph Ext[配套]
    Harness[Harness SDK<br/>Coder / Researcher / 沙箱]
    Durable[持久化执行<br/>Temporal / DBOS / Prefect ...]
    Obs[OpenTelemetry / Logfire]
    Evals[Pydantic Evals]
    UI[Pax / Web Chat / AG-UI / Vercel AI / ACP]
  end
  Spec --> Loop
  Deps --> Loop
  Cap --> Loop
  Loop --> Model
  Loop --> Out
  Harness --> Cap
  Durable -.包装.-> Loop
  Loop -.trace.-> Obs
  Obs --> Evals
  Loop --> UI
```

### 核心机制

**Agent 循环是一张图。** 每个 `Agent` 内部用 pydantic-graph 管理执行流程，节点依次是 `UserPromptNode`（组装提示）→ `ModelRequestNode`（请求模型）→ `CallToolsNode`（执行工具并决定继续或结束）→ `End`。`agent.run()` 一次跑完整张图；`agent.iter()` 允许逐节点推进，便于插入人工干预或调试。

**Capability 是唯一的扩展原语。** 一个 capability 把工具、指令、hooks 和模型设置打包成可复用单元。核心库内置 MCP、WebSearch、WebFetch、Thinking 等；Harness 提供文件系统、Shell、Planning、Subagents、Code Mode、各种沙箱和第三方集成（GitHub、Linear、Slack、Notion 等）。`Coder` 本身也只是一个组合 capability，可整体使用也可拆开选用。设置 `defer_loading=True` 就成为按需加载的 capability。

**依赖注入。** 通过 `deps_type` 声明依赖类型，指令、工具、输出校验器都从 `RunContext[Deps]` 取依赖。测试时可整体替换。

**结构化输出。** 支持三种模式：tool output（把输出 schema 当作工具让模型调用）、native output（用厂商原生 JSON schema 能力）、prompted output（在提示里约束格式）。校验失败会把错误回传给模型重试。

**工具与人工审批。** 函数工具的参数由类型注解生成 schema 并校验。Deferred tools 让工具调用暂停，交给人审批、前端或后台 worker 执行，之后带结果恢复运行。

**持久化执行。** 官方文档列出 10 个引擎：Temporal、DBOS、Prefect、Restate、AWS Lambda、Hatchet、Airflow、Absurd、pgtask、Azure Durable Task，前五个与厂商团队共同维护。原理是把模型请求和工具调用作为引擎的 activity/step 记录下来，崩溃后重放恢复。不用引擎时，Harness 的 `StepPersistence` 也能给每一步打快照，支持保存、恢复和 fork。

### 功能特性

- 流式输出、逐步迭代、用量限制、取消、超时、分层重试
- 多模态输入（图片、音频、视频、PDF）、embeddings、图像生成、realtime 语音
- 厂商 batch API 支持，官方称约半价
- Agent Specs：用 YAML/JSON 声明 agent，一行加载
- 多 agent：工具委派子 agent、代码里 handoff、或用图编排
- 接入界面：Pax TUI（含 headless 模式）、内置 Web Chat、AG-UI、Vercel AI 数据流协议、ACP（编辑器 agent）、GitHub Agentic Workflows
- 测试：`TestModel`、`FunctionModel` 配合 pytest
- 官方称 agent 在用户进程内运行，不上报使用遥测

## 总结与趋势

Pydantic AI 代表了 Python agent 框架的一个方向：用类型系统和普通 Python 控制流约束 LLM，把扩展能力收敛到一个原语（capability）上，再用官方配套组件补齐评测、可观测、持久化和交互界面。

有依据的观察：

- **从框架走向全栈。** 官方对比页把对比单位定为「库 + Harness + Evals + Graph + Logfire」整套栈，并推出了 Pax 编码 agent。框架之间的竞争点正从「怎么调模型」转向「harness 和生产配套」。
- **Agent Skills 式按需加载成为通用模式。** on-demand capability 直接参照 Agent Skills 的加载方式，说明「目录先行、按需展开上下文」已被主流框架采纳。
- **持久化执行成为标配。** 一个框架同时适配 10 个持久化执行引擎，说明长时运行、可恢复的 agent 已是生产需求。
- **迭代速度很快。** 2.x 版本号在 2026 年已到 2.80，选型时要锁定版本并关注升级说明。

未核实：GitHub star 数、A2A 协议支持情况（当前文档索引中未找到 A2A 条目）、在 B 站内网 llmapi 网关上的实际可用性。
