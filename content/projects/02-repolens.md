---
eyebrow: Agentic code Q&A
title: repolens
image: ./assets/projects/repolens.webp
imageAlt: The repolens web app. Each claim in an answer about httpx has its own colour, next to the exact lines of code it cites.
stack: Python · FastAPI · PostgreSQL · pgvector · tree-sitter · Claude · Gemini
learnedTitle: Test files hid the real code
learned: Tests repeat the words of a question more often than the code that does the work, so they filled the search results. I ranked tests last. The first search then showed a right file for 26 of 29 questions, up from 21.
learnedLinks:
  - The decision ↗ | https://github.com/AnshChhikara001/repolens/blob/main/docs/adr/0012-tests-after-source-in-search.md
links:
  - Live demo ↗ | https://repolens-4g41.onrender.com
  - Code ↗ | https://github.com/AnshChhikara001/repolens
---
Ask a question about a GitHub repository. An agent searches and reads the code, and every claim in the answer cites a file and line. A verifier drops any citation to code the model wasn't shown.

On Claude Sonnet 5 it found **93–97%** of the expected files, against 69% with a single search, on 29 questions across 5 open-source repositories.
