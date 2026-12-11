---
title: Uvicorn
summary: Python 的 ASGI Web 服务器，负责监听端口、解析 HTTP/WebSocket 协议，把请求交给 FastAPI、Starlette 等异步框架处理。
aliases: [uvicorn, ASGI server, "uvicorn[standard]"]
category: web/backend
tags: [python, asgi, web-server, asyncio, websocket]
kind: product
status: draft
related:
  - target: asgi
    type: built-on
    note: Uvicorn 是 ASGI 规范的服务器端实现
  - target: hypercorn
    type: alternative
    note: 同为 ASGI 服务器，官方 README 列为替代品；Hypercorn 还支持 trio
  - target: daphne
    type: alternative
    note: 最早的 ASGI 服务器，为 Django Channels 而生，官方 README 列为替代品
  - target: gunicorn
    type: complementary
    note: Gunicorn 做进程管理、Uvicorn 做 worker，是官方文档给出的生产部署方式之一
  - target: fastapi
    type: complementary
    note: FastAPI 是 ASGI 应用，最常见的运行方式就是用 Uvicorn 启动
sources:
  - https://uvicorn.dev
  - https://github.com/Kludex/uvicorn
  - https://github.com/Kludex/uvicorn/blob/main/README.md
  - https://github.com/Kludex/uvicorn/blob/main/docs/settings.md
  - https://github.com/Kludex/uvicorn/blob/main/docs/deployment/index.md
  - https://github.com/Kludex/uvicorn/blob/main/docs/server-behavior.md
  - https://github.com/Kludex/uvicorn/blob/main/docs/concepts/asgi.md
  - https://github.com/Kludex/uvicorn-worker
  - https://pypi.org/project/uvicorn/
  - https://asgi.readthedocs.io/
created: 2026-12-11
updated: 2026-12-11
---

## 是什么

### 定位

Uvicorn 是 Python 的 ASGI Web 服务器。它负责监听端口、接收连接、解析 HTTP 和 WebSocket 协议，再按 ASGI 规范把请求交给应用；应用本身（FastAPI、Starlette 等）只负责业务逻辑。

- 协议：BSD-3-Clause，版权归 Encode OSS Ltd。
- 源码仓库：`github.com/Kludex/uvicorn`，文档站 `uvicorn.dev`。
- 截至 2026-12-11，PyPI 最新版本是 0.56.0（2026-12-07 发布），要求 Python 3.11+，版本号仍是 0.x。
- 支持 HTTP/1.1、HTTP/2 和 WebSocket。HTTP/2 需要 `--http2` 加实验性的 `zttp` 实现，默认不开。

可以把它类比成 Java 生态里的 Tomcat、Go 生态里 `net/http` 的服务器部分：框架写业务，服务器管网络。

### 典型应用场景

- **运行 FastAPI / Starlette 服务**：`uvicorn main:app` 是这类项目最常见的启动命令。
- **AI 应用的后端**：很多 Python AI 工具底层就是 Uvicorn。例如 [Gradio](../gradio/) 的依赖里就有它；LLM 接口的流式输出（SSE）、WebSocket 实时对话都需要 ASGI 服务器支撑长连接。
- **本地开发**：`--reload` 在代码变化时自动重启。
- **生产部署**：用 `--workers` 起多个进程，或交给 Gunicorn、Supervisor、容器编排管理进程，前面挂 Nginx。

### 怎么用起来

```bash
pip install uvicorn              # 最小安装，纯 Python 依赖
pip install 'uvicorn[standard]'  # 加装 uvloop、httptools、websockets、watchfiles 等
```

`[standard]` 会尽量装上更快的实现：事件循环用 `uvloop`，HTTP 解析用 `httptools`，WebSocket 用 `websockets`，`--reload` 用 `watchfiles`，另外带上 `python-dotenv`（`--env-file`）和 `PyYAML`（YAML 日志配置）。

最小的 ASGI 应用（来自官方 README）：

```python
async def app(scope, receive, send):
    assert scope['type'] == 'http'
    await send({
        'type': 'http.response.start',
        'status': 200,
        'headers': [(b'content-type', b'text/plain')],
    })
    await send({
        'type': 'http.response.body',
        'body': b'Hello, world!',
    })
```

```bash
uvicorn example:app                                # 开发：默认 127.0.0.1:8000
uvicorn example:app --reload                       # 开发：改代码自动重启
uvicorn example:app --host 0.0.0.0 --workers 4     # 生产：4 个工作进程
```

`--reload` 和 `--workers` 互斥，不能同时使用。

### 解决了什么问题

官方 README 的说法：成熟的 Python Web 框架大多起步于 WSGI，而 WSGI 应用是一个**同步**的可调用对象，接收请求、返回响应。这种模型不适合长连接（长轮询、WebSocket），也难以在等待网络 I/O 时去处理别的请求。

ASGI 规范补上了异步框架所缺的「服务器–应用」接口，Uvicorn 是这个接口的服务器端实现。好处是服务器和框架解耦：同一个应用可以换 Hypercorn、Daphne 运行，同一个服务器也能跑任何 ASGI 框架。

## 相关概念

```mermaid
flowchart LR
  Client[客户端] --> Nginx[Nginx / 负载均衡]
  Nginx --> PM[进程管理<br/>uvicorn --workers / Gunicorn / K8s]
  PM --> U[Uvicorn<br/>ASGI 服务器]
  U -->|ASGI: scope / receive / send| F[FastAPI / Starlette<br/>ASGI 应用]
  F --> Biz[业务代码]
```

| 维度 | Uvicorn | Hypercorn | Daphne | Gunicorn |
|---|---|---|---|---|
| 类型 | ASGI 服务器 | ASGI 服务器 | ASGI 服务器 | WSGI 服务器 + 进程管理器 |
| 来历 | Encode 出品 | 原本是 Quart 框架的一部分，后独立 | 最早的 ASGI 服务器，为 Django Channels 开发 | 老牌 WSGI 服务器 |
| 协议支持 | HTTP/1.1、HTTP/2（实验）、WebSocket | HTTP/1.1、HTTP/2、WebSocket | HTTP/1.1、HTTP/2、WebSocket | HTTP/1.1 |
| 异步库 | asyncio（可选 uvloop） | asyncio，也支持 trio | 未核实 | 同步 worker 为主 |
| 与 Uvicorn 的关系 | — | 替代 | 替代 | 互补：Gunicorn 管进程，Uvicorn 当 worker |

Hypercorn、Daphne 两列来自 Uvicorn 官方 README 的「替代 ASGI 服务器」一节；Gunicorn 一列来自 Uvicorn 部署文档和通识，Gunicorn 本身的文档这次没有核实。

### 选型考虑

- **跑 FastAPI / Starlette**：默认用 Uvicorn，生态里的教程和部署方案最多。
- **需要稳定的 HTTP/2**：Uvicorn 的 HTTP/2 还是实验功能，可以考虑 Hypercorn，或者让 Nginx 对外提供 HTTP/2、内部用 HTTP/1.1 转发给 Uvicorn。
- **Django Channels 项目**：Daphne 是官方配套。
- **想用 trio**：Hypercorn。
- **已有 Gunicorn 运维体系**：用 Gunicorn 管进程，worker 换成 `uvicorn-worker` 包提供的 Uvicorn worker。
- **还是 WSGI 应用**：Uvicorn 自带的 WSGI 模式已弃用，官方建议改用 `a2wsgi` 包装；或者直接继续用 Gunicorn。

## 架构与原理

### 三层可替换实现

Uvicorn 把事件循环、HTTP 解析、WebSocket 协议都做成可替换的实现，用参数选择：

| 层 | 参数 | 可选实现 | 说明 |
|---|---|---|---|
| 事件循环 | `--loop` | `asyncio`、`uvloop`、`zuvloop` | uvloop 更快，但不支持 Windows 和 PyPy；zuvloop 需要 CPython 3.14+，要单独安装 |
| HTTP 协议 | `--http` | `h11`、`httptools`、`zttp` | h11 是纯 Python；httptools 更快，不支持 PyPy；zttp 是实验实现，HTTP/2 必须用它 |
| WebSocket | `--ws` | `websockets`、`websockets-sansio`、`wsproto`、`none` | `none` 表示忽略所有 WebSocket 请求 |

默认都是 `auto`：装了更快的实现就用更快的，没装就回退到纯 Python。这就是 `pip install uvicorn` 和 `uvicorn[standard]` 性能不同的原因。

### ASGI 接口

ASGI 应用是一个异步可调用对象 `app(scope, receive, send)`：

- `scope`：一个字典，描述这个连接，例如类型（`http`、`websocket`、`lifespan`）、方法、路径、请求头。
- `receive`：从服务器接收消息的通道，比如分块读取请求体。
- `send`：向服务器发送消息的通道，比如先发 `http.response.start`（状态码、响应头），再发 `http.response.body`。

`--interface` 可以选 `asgi3`、`asgi2` 或 `wsgi`，默认自动判断。WSGI 模式不支持 WebSocket。

### 进程模型

- **单进程**：一个进程跑一个事件循环，靠异步并发处理多个连接。
- **内置多进程**：`--workers N`。和 Gunicorn 的 pre-fork 不同，Uvicorn 用 `spawn` 启动子进程，因此在 Windows 上也能用。主进程会监控子进程，意外退出或卡住时自动重启。主进程还接收信号（Windows 不支持）：`SIGHUP` 逐个平滑重启 worker、不丢请求，并加载磁盘上的新代码；`SIGTTIN` 增加一个 worker。
- **Gunicorn**：`gunicorn -w 4 -k uvicorn.workers.UvicornWorker`。注意 `uvicorn.workers` 模块已弃用、将来会移除，官方建议改装 `uvicorn-worker` 包。
- **Supervisor**：把 socket 通过文件描述符交给 Uvicorn（`--fd`）。

### 部署要点

- **挂在 Nginx 后面**：官方推荐 Nginx 和 Uvicorn 之间用 UNIX domain socket（`--uds`）。
- **代理头**：`--proxy-headers` 默认开启，用 `X-Forwarded-Proto`、`X-Forwarded-For` 还原客户端地址，但只信任 `--forwarded-allow-ips` 里的地址（未设置时只信任本机）。前面有负载均衡时要把它的地址加进去，否则拿到的客户端 IP 是代理的 IP。
- **子路径**：应用挂在某个 URL 前缀下时用 `--root-path`。
- **HTTPS**：可以用 `--ssl-keyfile`、`--ssl-certfile` 直接提供 HTTPS，生产环境更常见的做法是让 Nginx 处理 TLS。

### 资源保护与服务器行为

| 参数 | 作用 |
|---|---|
| `--limit-concurrency` | 并发连接或在途任务达到上限后，新请求直接返回 HTTP 503。官方说明这是应用层的闸门，超出的请求会立即收到 503，不会排队等 |
| `--backlog` | 操作系统层面的 TCP accept 队列长度，和上一项是两回事 |
| `--limit-max-requests` | 处理一定数量请求后退出进程，配合进程管理器防止内存泄漏；`--limit-max-requests-jitter` 给每个 worker 加随机抖动，避免同时重启 |
| `--timeout-keep-alive` | Keep-Alive 连接空闲多久后关闭，默认 5 秒 |
| `--timeout-graceful-shutdown` | 优雅关闭时最多等待多久 |

其他值得知道的行为（来自官方「Server Behavior」文档）：

- **流量控制**：读写两个方向都做了流控，对端处理不过来时不会把大量数据堆在内存里。
- **响应体编码**：响应带 `Content-Length` 时会检查实际长度是否一致；不带时自动用分块传输。
- **优雅关闭**：重启期间让新进程接管 socket，关闭空闲连接，等正在返回的响应和后台任务在超时时间内完成。
- **连接最长存活时间**：按连接做负载均衡的场景（比如 Kubernetes `Service`）里，一个繁忙客户端的长连接会一直落在同一个进程上；文档专门讨论了用连接最长存活时间来缓解这个问题。

## 总结与趋势

Uvicorn 是 Python 异步 Web 生态的默认服务器：FastAPI、Starlette 以及 Gradio 等 AI 工具都靠它运行。它把网络和协议细节留给自己，把业务交给 ASGI 应用，服务器和框架可以各自替换。

有依据的观察：

- **生产部署方式在收敛到内置进程管理。** 内置 `--workers` 已经支持崩溃重启、卡死检测和 `SIGHUP` 平滑重启；Gunicorn worker 模块已弃用并拆到单独的 `uvicorn-worker` 包。依据：官方部署文档。
- **在补齐协议和性能选项。** 新增了实验性的 HTTP/2（`zttp`）和面向 CPython 3.14+ 的 `zuvloop` 事件循环。依据：官方设置文档。
- **WSGI 支持在退出。** 原生 WSGI 模式已弃用，官方推荐 `a2wsgi`。
- **版本仍是 0.x**，但已长期作为生产服务器使用。升级时要看 release note，尤其是要求的 Python 版本（当前 3.11+）。

未核实：GitHub star 数和下载量（GitHub API 被限流）；项目从 `encode/uvicorn` 迁到 `Kludex/uvicorn` 的时间和原因；`zttp`、`zuvloop` 的成熟度；Daphne 的异步库支持；各实现之间的具体性能差距（官方只说 uvloop 和 httptools「性能更好」，没给数字）。
