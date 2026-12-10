---
title: MCP（Model Context Protocol）
summary: 让 AI 应用以统一协议连接外部工具与数据源的开放标准。
aliases: [Model Context Protocol, MCP Server]
category: ai/agents
tags: [protocol, tool-use, integration]
kind: protocol
status: draft
related: []
sources:
  - https://modelcontextprotocol.io
created: 2026-12-01
updated: 2026-12-01
---

## 它是什么

MCP 是一个开放协议，规定 AI 应用（客户端）如何以统一方式发现并调用外部工具、读取外部数据。工具提供方只需实现一次 MCP Server，所有支持 MCP 的客户端都能接入。

## 解决什么问题

没有统一协议时，每个 AI 应用都要为每个外部系统单独写适配，集成数量是应用数乘以系统数。MCP 把它变成两边各实现一次。
