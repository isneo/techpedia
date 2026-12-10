---
title: DeepSeek Harness
summary: DeepSeek AI 开源的 agent 运行时框架，以插件化架构将模型、工具、会话、调度等所有组件解耦，让 agent 执行层成为可配置的产物。
aliases: [DSH, dsh]
category: ai/agents
tags: [plugin, agent-runtime, cordis]
kind: framework
status: draft
related:
  - target: agent-skills
    type: complementary
    note: Harness 是运行时，Skills 是任务指令，二者可组合
sources:
  - https://github.com/deepseek-ai/deepseek-harness
  - https://deepseek-harness.github.io/deepseek-harness
  - https://dev.to/pramod_sahu_d5bd2e6de82d1/deepseek-harness-what-happens-when-the-agent-runtime-becomes-the-product-1012
created: 2026-12-04
updated: 2026-12-04
---

## 是什么

DeepSeek Harness（简称 DSH）是 [DeepSeek AI](https://github.com/deepseek-ai/deepseek-harness) 在 2026 年以 MIT 协议开源的 **agent 运行时框架**。它的核心理念是「万物皆插件」（everything is a plugin）：模型适配器、工具注册表、会话管理、任务调度、沙箱、UI 组件等所有组件都是可热插拔的插件，通过配置文件组装，无需修改源码。

### 定位

DeepSeek Harness 把 agent 的执行层（harness）从 LLM 本身分离出来，认为两个使用同一模型的 agent 完全可以因为 harness 对上下文、工具暴露、错误处理和调度方式的不同而表现迥异。它**不是 LangChain 式的库**，而是一个**独立运行的服务进程**，通过 JSON-RPC 与外部集成，并自带 Web UI 和桌面应用。

### 典型应用场景

- **生产级 agent 系统**：需要解耦 LLM、工具、会话存储和调度策略，以便独立升级或替换各部分。
- **多租户 agent 服务**：通过插件组合为不同客户提供定制化的 agent 能力，而不是为每个客户 fork 代码。
- **agent 安全评估**：腾讯 AI-Infra-Guard 项目已用 DSH 进行间接提示注入攻击测试，因为插件边界清晰，便于插入监控和沙箱。

### 解决了什么问题

传统 agent 框架把执行逻辑深度耦合在代码里，换个工具、改个调度策略、或者给不同环境用不同存储，都得动源码。DSH 把这些决策推迟到**配置时**：你可以用同一套 harness 代码，通过不同配置文件运行出完全不同的 agent。

## 相关概念

| 概念 | 与 DeepSeek Harness 的关系 | 适用场景 | 选型考量 |
|------|---------------------------|---------|---------|
| **[LangChain](https://github.com/langchain-ai/langchain)** | 替代关系：LangChain 是库，DSH 是运行时 | 快速原型、笔记本实验、单体应用 | LangChain 侵入性低，但把执行逻辑绑在代码里；DSH 适合需要解耦和热更新的生产环境 |
| **[LangGraph](https://github.com/langchain-ai/langgraph)** | 对比：LangGraph 显式建模状态机，DSH 通过插件事件隐式编排 | 需要显式定义流程图、可视化调试的场景 | LangGraph 适合复杂多分支流程，DSH 更适合"给一堆插件，让它们自己协作" |
| **[AutoGen](https://github.com/microsoft/autogen)** | 对比：AutoGen 专注多 agent 对话，DSH 是单 agent 的通用运行时 | 多 agent 协作、群聊式推理 | AutoGen 的多 agent 编排是框架核心，DSH 要实现类似能力需自己写插件 |
| **Agent Skills** | 互补：Skills 提供"怎么做"的指令，Harness 提供执行环境 | 团队需要同时标准化任务做法和运行时 | 二者叠加：用 Skills 写 Markdown 任务卡，用 DSH 插件调度工具并管理会话 |
| **[Cordis](https://cordisjs.org/)** | 依赖：DSH 基于 Cordis 元框架 | 需要纯插件架构的 Node.js 项目 | Cordis 本身不涉及 LLM，DSH 是 Cordis + agent 语义的具象化产物 |

**选型关键点**：
- 需要代码侵入少、快速集成 → LangChain
- 需要流程可视化、显式状态机 → LangGraph
- 需要多 agent 群聊 → AutoGen
- 需要执行层与代码解耦、插件化热更新 → DeepSeek Harness

## 架构与原理

### 核心抽象：插件（Plugin）

DSH 中的插件可以：
1. **贡献服务**：在共享上下文中注册函数，供其他插件调用（如 `ctx.llm.chat(messages)`）。
2. **订阅事件**：监听其他插件发出的类型化事件（如 `ctx.on('tool/call', handler)`）。
3. **可逆副作用**：插件加载时注册的回调、事件监听、定时器等会在插件卸载时自动清理。

### 模块划分

```mermaid
graph TD
    A[用户请求] --> B[Session 插件<br/>会话管理]
    B --> C[Loop 插件<br/>agent 主循环]
    C --> D[LLM 插件<br/>模型适配器]
    D --> E[Tool 插件<br/>工具注册与调用]
    E --> F[Sandbox 插件<br/>代码执行隔离]
    C --> G[Storage 插件<br/>持久化]
    B --> H[UI 插件<br/>Web / Desktop]
```

每个方框都是独立插件，可单独替换。例如：
- 换 LLM：从 `llm-deepseek` 换成 `llm-openai`，改配置文件即可。
- 换存储：从内存存储换成 Redis，装一个 `storage-redis` 插件。
- 换调度：默认是简单的 ReAct 循环，可以换成带规划的多步调度插件。

### 核心机制

**1. 上下文（Context）传递**

所有插件共享一个 `Context` 对象，调用 `ctx.llm.chat()` 或 `ctx.emit('tool/call')` 时，Cordis 会根据服务注册表和事件订阅表路由到对应插件。

**2. 配置驱动组装**

配置文件示例（YAML）：

```yaml
plugins:
  - name: llm-deepseek
    config:
      apiKey: $DEEPSEEK_API_KEY
  - name: tool-filesystem
    config:
      sandbox: true
  - name: loop-react
    config:
      maxIterations: 10
  - name: ui-web
    config:
      port: 3000
```

启动时 Cordis 按顺序加载插件，插件之间通过事件和服务自动连接。

**3. Python SDK 与 JSON-RPC**

DSH 本体是 Node.js，但提供 `deepseek-harness-sdk`（Python）通过 stdio 上的 JSON-RPC 控制 harness。Python SDK 还打包了一个 runtime wheel，把 Node 和依赖都嵌进去，Python 侧无需安装 Node。

### 功能特性

- **热重载**：修改配置或插件代码后，部分插件可以不停机重载。
- **Desktop 应用**：Electron 封装，支持本地文件系统工具和 workspace 管理。
- **安全沙箱**：代码执行工具可以在隔离的沙箱插件里运行，防止恶意代码。
- **多会话并发**：单个 harness 实例可以同时维护多个独立会话，session 插件负责路由。

## 总结与趋势

DeepSeek Harness 体现了一个趋势：**agent 运行时正在从"库"向"产品"演化**。过去我们把 agent 当成代码里的一个模块，现在 DSH 提出 agent 执行层本身是个独立产品，有配置、有版本、可以像数据库或消息队列一样部署和运维。

这个理念在生产环境特别有价值：当你有十几个 agent 在跑，每个 agent 的工具集、调度策略、存储后端都不一样时，用传统框架意味着十几份代码副本。用 DSH 只需要一份 harness 二进制加十几份配置文件。

**未来方向**（基于开源社区动态和架构设计推测）：
- **插件市场**：类似 VS Code，社区贡献的工具、调度器、UI 主题作为插件发布。
- **多语言 SDK**：当前只有 Python，未来可能有 Go、Rust SDK，通过 JSON-RPC 控制同一个 harness。
- **云原生部署**：官方可能会出 Kubernetes Operator，让 harness 实例像 Pod 一样调度。

**风险提示**：DSH 目前处于开发者预览阶段（developer preview），API 和插件接口可能仍在变化。腾讯的安全评估报告显示它对间接提示注入有一定防护能力，但插件边界的安全性需要在生产环境进一步验证。

---

**相关资源**：
- [官方 GitHub 仓库](https://github.com/deepseek-ai/deepseek-harness)
- [官方文档](https://deepseek-harness.github.io/deepseek-harness)
- [腾讯 AI-Infra-Guard 安全评估报告](https://github.com/Tencent/AI-Infra-Guard/blob/main/Research/deepseek-harness-security-assessment/README.md)
- [社区教程（Dev.to）](https://dev.to/pramod_sahu_d5bd2e6de82d1/deepseek-harness-what-happens-when-the-agent-runtime-becomes-the-product-1012)
