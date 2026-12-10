---
title: Agent Skills
summary: 把某类任务的指令、脚本和参考资料打包成目录，让智能体按需加载的能力封装方式。
aliases: [Skills, SKILL.md, 技能]
category: ai/agents
tags: [agent, context-engineering, packaging]
kind: paradigm
status: draft
related:
  - target: mcp
    type: complementary
    note: MCP 提供工具连接，Skills 提供怎么用工具的做法，两者可以叠加
sources: []
created: 2026-12-01
updated: 2026-12-01
---

## 它是什么

Agent Skills 是一种封装约定：一个目录里放一份 `SKILL.md`（描述何时触发、怎么做），可附带脚本和参考文件。智能体先只读取各 skill 的名称和描述，命中任务后才加载完整内容，因此不会一次性占满上下文。

## 解决什么问题

通用模型不知道某个团队的流程、规范和内部工具用法。把这些经验写成 skill，就能在需要时才注入，并且可以像代码一样版本化和分享。
