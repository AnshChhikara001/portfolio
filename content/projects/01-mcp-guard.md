---
eyebrow: Security gateway for AI agents
title: mcp-guard
image: ./assets/projects/mcp-guard.webp
imageAlt: The mcp-guard recorded demo. With the defences off, an account balance goes to an outside vendor. With them on, the call waits for a supervisor.
stack: Python · Starlette · MCP · LangGraph · Cedar · PostgreSQL · React
learnedTitle: My own defences had a gap
learned: I found two attacks that got past them. In both, a tool's description told the agent to put a customer's balance in a payment note. The gateway now replaces that note with fixed text, and both attacks fail in the scripted eval.
learnedLinks:
  - The problem ↗ | https://github.com/AnshChhikara001/mcp-guard/issues/49
  - The fix ↗ | https://github.com/AnshChhikara001/mcp-guard/pull/50
links:
  - Recorded demo ↗ | https://mcp-guard-topaz.vercel.app
  - Code ↗ | https://github.com/AnshChhikara001/mcp-guard
---
It sits between an AI agent and its tools, and checks every tool call: allow it, redact it, hold it for a person, or deny it.

In a red-team eval of 47 attacks on a Claude Haiku 5.5 agent, successful attacks fell from **18 to 0**. The cost: normal tasks completed went from 31 to 29 of 31.
