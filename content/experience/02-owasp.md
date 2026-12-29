---
company: OWASP legacy2mcp
role: Contributor · 2026
summary: One merged pull request in the tool that turns legacy code into MCP tools for AI agents.
badge: 1 merged PR
open: true
links:
  - PR 426 ↗ | https://github.com/OWASP/legacy2mcp/pull/426
---
- Fixed a safety bug: when the analysis stopped too early, a route that **deletes rows** could be marked read-only and selected by default.
- Such a route is now treated as a write and starts unselected, with a note to check the rest of it. Shipped in **v0.13.0**.
