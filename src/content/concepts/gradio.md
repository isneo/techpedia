---
title: Gradio
summary: 开源 Python 库，几行代码就能把模型或任意 Python 函数包装成可分享的 Web 应用、API 和 MCP Server。
aliases: [gradio, gr.Interface, gr.Blocks, gradio_client]
category: ai/tooling
tags: [python, web-ui, demo, mcp, hugging-face]
kind: framework
status: draft
related:
  - target: fastapi
    type: built-on
    note: 后端是 FastAPI + Starlette + uvicorn，可用 mount_gradio_app 挂进已有 FastAPI 应用
  - target: uvicorn
    type: built-on
    note: Gradio 依赖 uvicorn 作为 ASGI 服务器运行应用
  - target: streamlit
    type: alternative
    note: 同为纯 Python 写 Web 界面；Gradio 以「函数 + 输入输出组件」为核心，Streamlit 以脚本重跑为核心
  - target: mcp
    type: complementary
    note: launch(mcp_server=True) 把应用函数暴露成 MCP 工具
  - target: hugging-face-spaces
    type: complementary
    note: Gradio 应用最常见的免费托管平台
sources:
  - https://www.gradio.app/
  - https://www.gradio.app/llms.txt
  - https://github.com/gradio-app/gradio
  - https://pypi.org/project/gradio/
  - https://www.gradio.app/guides/quickstart
  - https://www.gradio.app/guides/sharing-your-app
  - https://www.gradio.app/guides/building-mcp-server-with-gradio
  - https://www.gradio.app/guides/server-mode
  - https://www.gradio.app/main/guides/gradio-6-migration-guide
created: 2026-12-10
updated: 2026-12-11
---

## 是什么

### 定位

Gradio 是一个开源 Python 库（Apache-2.0 协议，要求 Python 3.10+），用几行 Python 就能给机器学习模型、API 或任意 Python 函数套上一个 Web 界面，并生成可以分享的链接。不用写前端代码，也不用自己部署 Web 服务。

截至 2026-12-10，PyPI 最新版本是 6.33.0（2026-12-01 发布）。Gradio 6 是当前大版本，官方迁移指南称只计划维护 v6 及以后的版本。

除了核心库，Gradio 生态还包括：

| 组件 | 作用 |
|---|---|
| `gradio` | 核心库：组件、`Interface` / `Blocks` / `ChatInterface`、队列、分享链接 |
| `gradio_client` | Python 客户端，用代码调用任意 Gradio 应用 |
| `@gradio/client` | JavaScript 客户端，作用同上 |
| `gradio.Server` | Server 模式：只用 Gradio 后端（队列、流式、MCP、Spaces 托管），前端完全自己写 |
| Hugging Face Spaces | 官方 README 称其为最常用的 Gradio 应用托管平台，可免费托管 |
| 自定义组件 | 社区开发的扩展组件，有官方组件库页面 |

### 典型应用场景

- **模型演示**：给训练好的分类、生成、语音模型做一个能上传图片、拖滑块、看结果的页面，发给同事或客户试用。
- **聊天机器人界面**：`gr.ChatInterface` 传入一个聊天函数，直接得到完整的对话界面，常用于快速验证 LLM 应用。
- **内部小工具**：把数据处理脚本、标注工具、评测脚本包装成页面，让不写代码的人也能用。
- **复杂的 AI Web 应用**：用 `gr.Blocks` 自定义布局和数据流。官方 README 提到的 Automatic1111 Stable Diffusion WebUI 就是用 Blocks 写的。
- **给 LLM 当工具**：`launch(mcp_server=True)` 把应用里的函数变成 MCP 工具，供 Claude Desktop、Cursor、Cline 等 MCP 客户端调用。

### 怎么用起来

```bash
pip install --upgrade gradio
```

```python
import gradio as gr

def greet(name, intensity):
    return "Hello, " + name + "!" * int(intensity)

demo = gr.Interface(
    fn=greet,
    inputs=["text", "slider"],
    outputs=["text"],
    api_name="predict",
)
demo.launch()   # 默认打开 http://localhost:7860
```

`Interface` 有三个核心参数：`fn` 是要包装的函数，`inputs` 和 `outputs` 是输入输出组件，数量要和函数的参数、返回值一一对应。组件可以写字符串简称（`"text"`），也可以写组件实例（`gr.Textbox()`），后者能配置更多属性。

常用的发布方式：

```python
demo.launch(share=True)        # 生成 https://xxxx.gradio.live 公网链接
demo.launch(mcp_server=True)   # 同时作为 MCP Server 运行
```

```python
from gradio_client import Client

client = Client("http://localhost:7860/")
print(client.predict("Alice", 3, api_name="/predict"))
```

最后一段示例按 `gradio_client` 的常规用法写，这次没有逐行对照官方文档核实。

### 解决了什么问题

- **算法同学不会写前端**：界面、文件上传、流式输出、队列都由框架处理，只写 Python 函数。
- **演示要部署**：`share=True` 几秒钟就生成公网链接，模型仍在本机运行；或者推到 Hugging Face Spaces 托管。
- **界面和 API 要写两遍**：每个事件自动生成 API 端点和 API 文档页面，同一个应用可以被浏览器、Python/JS 客户端和 MCP 客户端调用。

## 相关概念

| 维度 | Gradio | Streamlit | FastAPI + 自写前端 |
|---|---|---|---|
| 编程模型 | 函数 + 输入输出组件，事件驱动 | 脚本从上到下执行，交互时整段重跑 | 后端接口 + 前端页面分开写 |
| 上手成本 | 几行代码 | 几行代码 | 要写前后端 |
| 自定义程度 | `Blocks` 布局、自定义 CSS/JS、自定义组件、Server 模式 | 布局和组件生态丰富 | 完全自由 |
| 自动 API | 每个事件自动生成 API 和客户端调用方式 | 不以 API 为目标 | 自己定义 |
| MCP | `mcp_server=True` 内置 | 未核实 | 要自己接 MCP SDK |
| 托管 | 分享链接、Hugging Face Spaces | Streamlit Community Cloud | 自己部署 |
| 典型用途 | 模型演示、聊天界面、ML 工具 | 数据看板、数据应用 | 正式产品 |

Streamlit 一列来自通识，这次没有对照 Streamlit 官方文档核实。

### 选型考虑

- **给模型或函数快速做演示、聊天界面**：Gradio，尤其需要上传图片、音频、视频这类多媒体输入时。
- **以数据分析、图表看板为主**：Streamlit 更贴合「脚本即页面」的写法。
- **面向外部用户的正式产品**：Gradio 适合原型和内部工具；正式产品一般还是前后端分开写。也可以折中，用 `gradio.Server` 保留 Gradio 的后端能力、前端自己写。
- **想把现有函数同时给人用和给 LLM 用**：Gradio 一份代码同时提供界面、API 和 [mcp](../mcp/) 工具。

> **注意**：`share=True` 生成的链接任何人都能访问，有效期 1 周。官方文档提醒不要在函数里暴露敏感信息，必要时加上认证。Gradio 默认还会收集匿名使用统计（运行环境、用到的组件、是否开启 auth 等功能），内网使用前要确认是否需要关闭。

## 架构与原理

```mermaid
flowchart LR
  subgraph Clients[调用方]
    Browser[浏览器<br/>Svelte 前端]
    PyC[gradio_client]
    JSC[gradio/client JS]
    MCPC[MCP 客户端<br/>Claude Desktop / Cursor]
  end
  subgraph Server[Gradio 服务进程]
    App[FastAPI / Starlette 应用<br/>uvicorn]
    Queue[事件队列<br/>并发限制 / 排队]
    MCPS[MCP Server]
    Events[事件监听器<br/>click / change / submit / stream]
  end
  Fn[你的 Python 函数<br/>模型推理 / 业务逻辑]
  Share[Share 代理<br/>gradio.live]
  Browser --> App
  PyC --> App
  JSC --> App
  MCPC --> MCPS
  MCPS --> Events
  App --> Queue --> Events --> Fn
  Share -.转发.-> App
```

### 技术栈

PyPI 依赖显示后端基于 FastAPI、Starlette 和 uvicorn，数据处理依赖 Pydantic、NumPy、Pandas、Pillow；前端源码在仓库的 `js/` 目录，使用 Svelte 5。

### 三种构建方式

| 类 | 层级 | 适用场景 |
|---|---|---|
| `gr.Interface` | 高层 | 一个函数、固定的输入输出，最快做出演示 |
| `gr.ChatInterface` | 高层 | 聊天机器人界面，传入聊天函数即可 |
| `gr.Blocks` | 低层 | 自定义布局（行、列、标签页、折叠面板），多个数据流，一个输出作为另一个事件的输入 |

在 `Blocks` 里，组件在 `with gr.Blocks() as demo:` 块中创建时自动加入页面；事件用监听器绑定，例如 `btn.click(fn, inputs, outputs)`、`textbox.change(...)`，不同组件支持不同的事件。

### 事件、队列与 API

- 每个事件监听器对应一个后端端点。`api_name` 决定端点名称，Gradio 6 用 `api_visibility` 控制可见性：设为 `"private"` 时不出现在 API 文档、Gradio 客户端也不能调用，但官方文档提醒直接发 HTTP 请求仍然可以访问。
- 事件经过队列执行。`queue()` 可以设置 `max_size`（排队上限）和 `default_concurrency_limit`；单个事件也能设置 `concurrency_limit`，用来控制同时有多少请求在跑模型。默认并发值这次没有在文档中核实。
- `launch()` 的 `max_threads` 默认是 40。
- 输入校验会绕过队列直接执行，让用户立即得到反馈。

### 流式

- **流式输出**：函数用 `yield` 逐步返回结果，适合 LLM 逐字输出、生成过程预览。
- **流式输入**：摄像头、麦克风等用 `.stream()` 事件，`stream_every` 控制采样间隔，`time_limit` 限制单个用户占用服务器的时间，防止媒体流一直占着队列。

### 部署与集成

- **分享链接**：`share=True` 通过 Gradio Share 服务器转发到本机，官方称这些服务器只做代理、不存储数据，链接 1 周后过期；也可以自建 Share 服务器。
- **挂到已有 FastAPI 应用**：`gradio.mount_gradio_app()` 把 Gradio 界面挂到某个路径下。
- **MCP Server**：`launch(mcp_server=True)` 自动把函数转成 MCP 工具，函数的类型注解和 docstring 用来生成工具描述。公开发布时官方建议按 IP 或登录用户做限流。
- **Server 模式**：`gradio.Server` 只提供后端能力（队列、流式、MCP、ZeroGPU、Spaces 托管），前端完全自定义。

### Gradio 6 的主要变化

官方迁移指南列出的破坏性变更包括：`theme`、`css`、`js`、`head` 等应用级参数从 `gr.Blocks()` 移到 `launch()`；事件监听器的 `show_api` 参数被移除、`api_name=False` 改为 `api_visibility="private"`；`gr.LogoutButton` 被移除，由 `gr.LoginButton` 统一处理登录和登出；Python 客户端的 `AppError` 改为直接继承 `Exception`。从 5.x 升级时要对照迁移指南逐项检查。

## 总结与趋势

Gradio 把「给模型做一个能用的界面」这件事压缩到几行 Python，是 ML 领域做演示和原型最常用的工具之一。它的核心思路是：函数是一等公民，界面、API、客户端调用都从同一个函数自动生成。

有依据的观察：

- **从演示工具变成 AI 应用的通用入口。** 同一个应用能被浏览器、Python/JS 客户端和 MCP 客户端调用，`mcp_server=True` 让任何 Gradio 应用都能直接成为 LLM 的工具。这和 [mcp](../mcp/) 在 agent 生态中的普及方向一致。
- **前后端可以拆开。** Server 模式允许只用 Gradio 的后端能力（队列、流式、MCP、托管），说明 Gradio 也在服务「界面要自己写」的正式应用场景。
- **接口在收敛。** Gradio 6 做了一轮破坏性变更，把应用级参数统一到 `launch()`、统一 API 可见性参数，官方只维护 v6 以后的版本。

未核实：Gradio 与 Hugging Face 的组织关系（本次查阅的 README 和文档里没有明确说明）；GitHub star 数（GitHub API 被限流）；队列默认并发值；关闭使用统计的具体参数；Streamlit 对比一列的细节；在 B 站内网部署（无法使用 gradio.live 分享链接、需要自行处理认证）的实际做法。
