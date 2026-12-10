---
title: Eino
summary: 字节跳动 CloudWeGo 开源的 Go 语言大模型应用开发框架，提供组件抽象、类型对齐的图编排和智能体开发套件（ADK）。
aliases: [CloudWeGo Eino, Eino ADK, eino-ext, cloudwego/eino]
category: ai/agents
tags: [go, agent-framework, orchestration, streaming, multi-agent]
kind: framework
status: draft
related:
  - target: pydantic-ai
    type: compared-with
    note: 同为 agent 框架：Pydantic AI 是 Python、校验驱动；Eino 是 Go、编排驱动
  - target: langgraph
    type: compared-with
    note: 都用图编排 LLM 流程；Eino 在 graph.Compile() 时检查上下游节点类型
  - target: google-adk
    type: compared-with
    note: Eino ADK 的 agent 抽象借鉴了 Google ADK（官方 README 自述）
  - target: langchaingo
    type: alternative
    note: 同为 Go 生态的 LLM 框架，LangChainGo 是 LangChain 的社区移植
  - target: mcp
    type: complementary
    note: eino-ext 提供 MCP 工具组件，可把 MCP Server 的工具接给 agent
sources:
  - https://github.com/cloudwego/eino
  - https://github.com/cloudwego/eino/blob/main/README.zh_CN.md
  - https://github.com/cloudwego/eino-ext
  - https://github.com/cloudwego/eino-examples
  - https://www.cloudwego.io/zh/docs/eino/overview/
  - https://www.cloudwego.io/zh/docs/eino/core_modules/chain_and_graph_orchestration/
  - https://www.cloudwego.io/zh/docs/eino/core_modules/eino_adk/
  - https://pkg.go.dev/github.com/cloudwego/eino
created: 2026-12-10
updated: 2026-12-10
---

## 是什么

### 定位

Eino（读作 ['aino]，近似 "i know"）是字节跳动 CloudWeGo 团队开源的 Go 语言大模型应用开发框架，Apache-2.0 协议，要求 Go 1.18+。官方 README 说它借鉴了 LangChain、Google ADK 等项目，按 Go 的惯例设计。

截至 2026-12-10，`github.com/cloudwego/eino` 最新版本是 v0.9.23（2026-11-09），仍处于 0.x 阶段。

框架由四个仓库组成：

| 仓库 | 内容 |
|---|---|
| `cloudwego/eino` | 类型定义、流处理机制、组件抽象、编排（Chain / Graph / Workflow）、ADK、切面机制 |
| `cloudwego/eino-ext` | 组件实现（OpenAI、Claude、Gemini、Ark、Ollama、Elasticsearch、MCP 工具等）、回调处理器、评估器、提示优化器 |
| Eino Devops（在 eino-ext 内） | 可视化开发与调试 |
| `cloudwego/eino-examples` | 示例应用和最佳实践 |

### 典型应用场景

- **Go 后端里的 LLM 功能**：RAG 问答、内容生成、分类抽取，直接写在现有 Go 服务里，不用另起 Python 服务。
- **ReAct 工具调用 agent**：`ChatModelAgent` 绑定工具后自动处理「调工具还是回复」的循环。
- **多 agent 协作**：主 agent 把任务转交子 agent，或把子 agent 包装成工具调用；内置 Deep Agent、Supervisor、Plan-Execute-Replan 等模式。
- **确定性流程 + 自主决策**：用 Graph 写精确可控的业务流程，再用 `graphtool` 把它包装成工具交给 agent 决定何时调用。
- **人工审批**：agent 或工具在任意位置中断，等人确认后从检查点恢复。

### 怎么用起来

```bash
go get github.com/cloudwego/eino@latest
go get github.com/cloudwego/eino-ext/components/model/openai@latest
```

```go
chatModel, _ := openai.NewChatModel(ctx, &openai.ChatModelConfig{
    Model:  "gpt-4o",
    APIKey: os.Getenv("OPENAI_API_KEY"),
})

agent, _ := adk.NewChatModelAgent(ctx, &adk.ChatModelAgentConfig{
    Model: chatModel,
    ToolsConfig: adk.ToolsConfig{
        ToolsNodeConfig: compose.ToolsNodeConfig{
            Tools: []tool.BaseTool{weatherTool},
        },
    },
})

runner := adk.NewRunner(ctx, adk.RunnerConfig{Agent: agent})
iter := runner.Query(ctx, "明天北京天气怎么样？")
for {
    event, ok := iter.Next()
    if !ok {
        break
    }
    fmt.Println(event.Message.Content)
}
```

以上代码取自官方 README，省略了错误处理。实际项目里 API Key、模型名应从配置中心读取，错误要逐个处理。

需要精确控制流程时，改用 `compose` 编排：

```go
graph := compose.NewGraph[*Input, *Output]()
graph.AddLambdaNode("validate", validateFn)
graph.AddChatModelNode("generate", chatModel)
graph.AddLambdaNode("format", formatFn)
graph.AddEdge(compose.START, "validate")
graph.AddEdge("validate", "generate")
graph.AddEdge("generate", "format")
graph.AddEdge("format", compose.END)

runnable, _ := graph.Compile(ctx) // 此处检查上下游节点类型是否对齐
result, _ := runnable.Invoke(ctx, input)
```

### 解决了什么问题

官方文档的说法是：直接在代码里「调一个组件，把结果传给下一个组件」会导致代码杂乱、难以复用、没有统一的切面能力。Eino 的思路是：

- **组件是编排的第一公民**：业务复杂度封装在组件内部，编排层只负责组合。
- **上下游类型对齐**：编排本质是一张数据流网络，Eino 在 `Compile()` 时检查每条边两端的类型是否匹配，借助 Go 泛型把类型错误挡在运行前。
- **流式透明化**：组件是否支持流、是否输出流，由框架自动转换，开发者不用为每个节点写流处理代码。
- **横向治理**：用 callback 切面统一接入日志、追踪、指标。

## 相关概念

| 维度 | Eino | LangGraph | Pydantic AI | Google ADK Go | LangChainGo |
|---|---|---|---|---|---|
| 语言 | Go | Python（另有 JS 版） | Python | Go（另有 Python 等版本） | Go |
| 出品方 | 字节跳动 CloudWeGo | LangChain | Pydantic | Google | 社区 |
| 核心抽象 | 组件 + Graph/Chain/Workflow + ADK | 显式状态图 | Agent + capability | Agent + 工具 + 会话 | Chain + Agent（移植 LangChain） |
| 类型约束 | Go 泛型，`Compile()` 时检查节点类型 | Python 类型提示，运行时为主 | Pydantic 校验输出和工具参数 | Go 类型 | Go 类型 |
| 流式处理 | 框架自动拼接、合并、复制流 | 支持 | 支持 | 支持 | 支持 |
| 人工审批 | Interrupt / Resume + 检查点 | interrupt + checkpointer | deferred tools | 未核实 | 未核实 |
| 版本阶段 | 0.x（v0.9.23） | 1.x | 2.x（v2.80.0） | 1.x（v1.10.0） | 0.x（v0.1.16） |

LangGraph 和 Google ADK Go 列的功能和版本阶段来自通识，这次没有对照其官方文档核实；Eino、Pydantic AI 和各 Go 模块的版本号来自 Go 模块代理和 PyPI。

### 选型考虑

- **Go 团队、要在现有服务里加 LLM 能力**：Eino 是目前 Go 生态里组件最全、编排能力最完整的框架，中文文档和社区资料多。
- **介意 0.x 的接口变动**：锁定版本，升级前看 release note；或者评估已到 1.x 的 Google ADK Go、trpc-agent-go。
- **需求很简单**（单轮调用、两三个固定工具）：直接用模型官方 Go SDK 自己写循环，依赖最少。
- **团队以 Python 为主**：Pydantic AI 或 LangGraph 的生态和第三方集成更多。

与 [mcp](../mcp/) 是互补关系：eino-ext 提供 MCP 工具组件（`components/tool/mcp`，v0.0.9），能把 MCP Server 暴露的工具接给 Eino agent。

## 架构与原理

```mermaid
flowchart TB
  subgraph ADK[ADK 智能体开发套件]
    CMA[ChatModelAgent<br/>ReAct 循环]
    WF[SequentialAgent / ParallelAgent<br/>LoopAgent]
    Preset[预置模式<br/>Deep Agent / Supervisor<br/>Plan-Execute-Replan]
    HITL[Interrupt / Resume<br/>检查点]
    MW[Agent 中间件]
  end
  subgraph Compose[编排 compose]
    Chain[Chain<br/>只能向前]
    Graph[Graph<br/>有环或无环]
    Workflow[Workflow<br/>DAG + 字段级映射]
  end
  subgraph Comp[组件抽象]
    CM[ChatModel]
    Tool[Tool / ToolsNode]
    Tpl[ChatTemplate]
    Ret[Retriever / Embedding]
    Lambda[Lambda]
  end
  subgraph Cross[横切能力]
    Stream[流处理<br/>拼接 / 合并 / 复制]
    CB[Callbacks 切面]
    Opt[CallOption]
  end
  Ext[eino-ext 组件实现<br/>OpenAI / Claude / Gemini / Ark / Ollama / MCP]
  Dev[Eino Devops<br/>可视化调试]
  ADK --> Compose
  ADK --> Comp
  Compose --> Comp
  Ext -.实现.-> Comp
  Cross -.作用于.-> Compose
  Cross -.作用于.-> ADK
  Dev -.调试.-> Compose
```

### 组件

组件是提供「原子能力」的最小单元，每种组件有自己的接口，定义了输入输出类型、选项类型和流处理范式。主要组件有 ChatModel、Tool、ChatTemplate（提示模板）、Retriever、Embedding、Document Loader、Lambda（自定义函数）。

组件实现可以嵌套。例如 MultiQueryRetriever 内部由多个组件组成，但对外仍然是一个 Retriever，任何接受 Retriever 的地方都能用它。

### 编排的三组 API

| API | 结构 | 适用场景 |
|---|---|---|
| Chain | 链式有向图，只能向前 | 大多数「按顺序串联」的场景，接口最简单 |
| Graph | 有向图，可以有环 | 分支、循环、读写全局状态等复杂逻辑 |
| Workflow | 有向无环图 | 需要在结构体字段级别映射上下游数据 |

Chain 是对 Graph 的封装，除了环以外暴露了 Graph 的几乎所有能力。编排图在 `Compile()` 时由框架负责：

- **类型检查**：确认每条边两端节点的输入输出类型匹配。
- **流处理**：在需要时拼接流，或把流复制给 callback handler。
- **并发管理**：`StatePreHandler` 线程安全，共享 state 可以安全读写。
- **切面注入**：ChatModel 实现自己没注入回调时，框架在执行前后补上。
- **选项赋值**：CallOption 可以全局设置，也可以只针对某类组件或某个节点。

### 流处理

LLM 输出是分片的流，编排里多个组件都要处理流，这是复杂度的主要来源。Eino 自动处理四种情况：

- 下游只接受非流输入（如 ToolsNode）时，**拼接**流。
- 需要流时，把非流数据**转换**成流。
- 多个流汇入同一个节点时，**合并**流。
- 一个流传给多个下游或 callback 时，**复制**流。

编译后的图可以用四种范式运行：`Invoke`（非流入、非流出）、`Stream`（非流入、流出）、`Collect`（流入、非流出）、`Transform`（流入、流出）。

### 切面

Callbacks 有五个切点：OnStart、OnEnd、OnError、OnStartWithStreamInput、OnEndWithStreamOutput。切面可以挂在组件、编排图或 ADK agent 上，用来统一接入日志、追踪和指标；也能通过 Option 在运行时追加。

### ADK

ADK 是构建 agent 的高层抽象：

- **ChatModelAgent**：ReAct 风格，自动处理工具调用、对话状态和推理循环，每一步都发出事件。
- **多 agent 与上下文管理**：agent 可以把控制权转给子 agent，也可以被包装成工具；转交时框架会自动重写对话历史，给子 agent 合适的上下文。
- **工作流 agent**：`SequentialAgent`、`ParallelAgent`、`LoopAgent` 组合多个 agent。
- **人机协作**：Interrupt / Resume 机制配合检查点持久化。
- **预置模式**：Deep Agent（任务拆解与分派）、Supervisor（层级协调）、Plan-Execute-Replan。
- **中间件**：在不改核心逻辑的前提下加能力，例如文件系统操作工具、token 缩减等上下文管理。

## 总结与趋势

Eino 是 Go 生态里少有的、从组件到编排再到 agent 一整套都覆盖的 LLM 框架。它的设计重点放在 Go 擅长的地方：用泛型做节点类型对齐、由框架统一处理流和并发、用切面做横向治理。对已经用 Go 写后端的团队来说，它让 LLM 能力可以留在原有服务里，不用拆出 Python 服务。

有依据的观察：

- **从编排框架扩展到 agent 框架。** 早期以 Chain/Graph 编排为核心，现在 README 把 ADK 放在快速上手的第一位，并内置 Deep Agent 等多 agent 模式。这和 Pydantic AI、LangGraph 的演进方向一致：重点从「怎么调模型」转向「怎么组织 agent」。
- **「确定性流程 + agent」结合成为推荐用法。** 官方专门提供 `graphtool`，把编排好的 Graph 包装成工具给 agent 调用，并有文章讨论「Agent 还是 Graph」的路线选择。
- **仍在快速迭代。** 主仓库是 0.x，eino-ext 里各组件独立发版（如 Ark 模型组件 v0.1.73、MCP 工具组件 v0.0.9），升级时要逐个关注。

未核实：GitHub star 数（GitHub API 限流）；在 B 站内网接入 llmapi 网关、Kratos、paladin、内部日志的实际效果（理论上 OpenAI 组件可配置自定义 BaseURL 接 OpenAI 兼容网关，未实测）；字节内部是否使用与开源版不同的组件仓库（官方文档提到「针对字节内部使用的组件，有对应的内部代码仓库」，细节未公开）。
