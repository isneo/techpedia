---
title: Astro
summary: 面向内容型网站的服务端优先 Web 框架，默认零客户端 JS，用 Islands 架构按需注水交互组件。
aliases: [Astro.js, AstroJS, Astro 框架]
category: web/frontend
tags: [ssg, ssr, islands, content-collections]
kind: framework
status: draft
related:
  - target: vite
    type: built-on
    note: dev server 与构建管线基于 Vite，Astro 7 起用 Vite 8 + Rolldown
  - target: islands-architecture
    type: built-on
    note: Astro 是首个内置选择性注水的主流 JS 框架
  - target: nextjs
    type: compared-with
    note: Next.js 偏应用，Astro 偏内容站
sources:
  - https://docs.astro.build/en/concepts/why-astro/
  - https://docs.astro.build/en/concepts/islands/
  - https://docs.astro.build/en/guides/server-islands/
  - https://docs.astro.build/en/guides/content-collections/
  - https://docs.astro.build/en/guides/on-demand-rendering/
  - https://astro.build/blog/joining-cloudflare/
  - https://astro.build/blog/astro-6/
  - https://astro.build/blog/astro-7/
  - https://astro.build/blog/astro-750/
  - https://github.com/withastro/astro
created: 2026-12-10
updated: 2026-12-10
---

## 是什么

Astro 是一个开源（MIT）的全功能 Web 框架，官方定位是「为内容驱动型网站而生」：博客、文档站、营销页、作品集、电商展示页。它默认在服务端（多数情况是构建时）把页面渲染成纯 HTML，**不向浏览器发送任何 JavaScript**，只有显式标记为交互的组件才会加载并注水（hydrate）。

**解决的问题**：主流框架（React SPA、Next.js 等）把网站当成应用来构建，整页 JS 下发到浏览器再渲染，内容站为此付出加载性能和 SEO 代价。Astro 把「默认快」作为设计前提，官方五条设计原则是：内容驱动、服务端优先、默认快、易用、面向开发者。

**典型用法**：

```bash
npm create astro@latest     # 新建项目
npx astro add react         # 引入 UI 框架集成
npx astro add node          # 需要按需渲染（SSR）时加适配器
npx astro build             # 产出静态站点或服务端入口
```

页面写在 `src/pages/` 下的 `.astro` 文件里，文件即路由；Markdown 内容放进内容集合（Content Collections），用 Zod schema 校验 frontmatter 并获得类型提示。本知识库站点（techpedia）本身就是 Astro + 内容集合搭建的，`src/content.config.ts` 的校验就是这套机制。

- **组织方**：2026-01-16，Astro 背后的 The Astro Technology Company 加入 Cloudflare。官方声明 Astro 保持 MIT 开源、开放治理，继续支持 Cloudflare 以外的部署目标。
- **当前版本**：npm 上为 7.5.0（2026-12 查询）。

## 相关概念

| 维度 | Astro | Next.js | Gatsby | Hugo |
|---|---|---|---|---|
| 定位 | 内容型网站 | 全栈 Web 应用 | 内容站（React） | 静态站点生成器 |
| 默认客户端 JS | 无，按组件 opt-in | 整页 React 运行时 | 整页 React 运行时 | 无 |
| UI 组件 | React/Vue/Svelte/Solid/Preact 等混用 | 仅 React | 仅 React | Go 模板 |
| 渲染模式 | 静态预渲染为主，可按路由 SSR | SSR/SSG/RSC 全覆盖 | SSG 为主 | 纯 SSG |
| 适合 | 博客、文档、营销、内容电商 | 登录后台、复杂交互应用 | 存量项目 | 超大量页面、无需 JS 组件 |

> Next.js、Gatsby、Hugo 列的特点来自通用认知，本次未逐项对照它们的官方文档核实。

**选型要点**：

- 页面以「读」为主、交互是局部的（轮播、评论框、购物车）→ Astro。
- 整个产品就是一个交互密集的应用（看板、IM、编辑器）→ Next.js 等应用框架更顺手。Astro 页面里也能嵌一个 SPA，但不是它的主场。
- 团队已有 React/Vue 组件库 → Astro 可以直接复用，不必重写。官方博客有 Evil Martians 九天从 Gatsby 迁到 Astro、未重写 React 组件的案例。
- 相关概念：Islands 架构（Astro 的核心模式）、Vite（底层构建工具），两者都已写进 frontmatter 的 related。

## 架构与原理

```mermaid
flowchart LR
  A[".astro / .md / .mdx<br/>+ 内容集合"] --> B["编译器<br/>(Astro 7 起 Rust)"]
  B --> C{"路由渲染模式"}
  C -->|默认| D["构建时预渲染<br/>静态 HTML"]
  C -->|按需| E["适配器<br/>Node/Cloudflare/Vercel/Netlify"]
  D --> F["浏览器"]
  E --> F
  F --> G["client:* 客户端岛<br/>单独注水"]
  F --> H["server:defer 服务端岛<br/>页面后异步拉取"]
```

**核心机制**：

- **客户端岛（Client Islands）**：页面大部分是静态 HTML，只有加了 `client:load`、`client:idle`、`client:visible`、`client:media`、`client:only` 指令的组件才下发 JS，并且各自独立注水，互不阻塞。这就是选择性注水（partial hydration）。
- **服务端岛（Server Islands）**：给组件加 `server:defer`，页面主体可以被 CDN 强缓存，个性化部分（头像、购物车）在服务端单独渲染、由客户端事后拉取，期间显示 `slot="fallback"` 占位。需要安装适配器；props 必须可序列化（不能传函数）。
- **按需渲染与适配器**：默认所有路由构建时预渲染；某些路由需要按请求渲染（SSR）时，装对应运行时的适配器。官方维护 Node.js、Netlify、Vercel、Cloudflare 四个。
- **内容集合（Content Collections）**：用 loader 从本地 Markdown/MDX/YAML/JSON 或远端 CMS、数据库加载内容，用 schema 做类型校验。分构建时集合和请求时的 Live Collections（Astro 6 引入）。

**近期演进（官方博客）**：

| 版本 | 时间 | 要点 |
|---|---|---|
| 6.0 | 2026-03 | 重写 dev server（基于 Vite Environment API，开发时跑真实生产运行时）；内置 Fonts API、CSP API、Live Content Collections；实验性 Rust 编译器 |
| 7.0 | 2026-06 | `.astro` 编译器与 Markdown/MDX 管线改为 Rust；队列式渲染；Vite 8 + Rolldown，基准测试构建快 15-61%；路由缓存转正；Advanced Routing（`src/fetch.ts`）；识别编码 Agent、后台 dev server、JSON 日志 |
| 7.1–7.5 | 2026-07 至 11 | 实验性增量静态构建、并行预渲染、构建耗时分析 `--timings`、可移植构建产物等 |

## 总结与趋势

内容型网站领域的共识正在回到「服务端渲染 HTML、少发 JS」，Astro 是这条路线上最主流的 JS 框架，Islands 是它的核心抽象。

有依据的判断：

1. **工具链 Rust 化**：Astro 6 的实验编译器到 7 的默认 Rust 编译器、Rust Markdown 管线，加上 Vite 8 的 Rolldown，构建性能是 2026 年的主线（依据：6.0/7.0 发布说明）。
2. **缓存与边缘渲染加强**：服务端岛、路由缓存、CDN 缓存提供者都在把「静态缓存 + 局部动态」做成默认路径；并入 Cloudflare 后边缘运行时支持大概率继续深化（依据：7.0 发布说明与加入 Cloudflare 公告）。但官方承诺保持多平台，是否出现平台倾斜需继续观察。
3. **面向 AI 编码 Agent**：7.0 起检测编码 Agent、提供后台 dev server 和结构化日志，框架开始把 Agent 当一类用户来设计（依据：7.0 发布说明）。
