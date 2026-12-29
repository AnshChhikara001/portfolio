---
title: Decision
scope: One small piece
link: Decision record 7 | https://github.com/AnshChhikara001/mcp-guard/blob/main/docs/adr/0007-taint-holds-only-calls-that-could-leak-another-customers-data.md
---
The spec held every outgoing call. That would block safe work, so I chose a narrower rule and wrote down why.
