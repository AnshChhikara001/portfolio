---
eyebrow: Agentic code Q&A
title: repolens
image: ./assets/projects/repolens.webp
imageAlt: The repolens web app. Each claim in an answer about httpx has its own colour, next to the exact lines of code it cites.
stack: Python · FastAPI · PostgreSQL · pgvector · tree-sitter · Claude · Gemini
links:
  - Live demo ↗ | https://repolens-4g41.onrender.com
  - Code ↗ | https://github.com/AnshChhikara001/repolens
---
Ask a question about a GitHub repository. An agent searches and reads the code, and every claim in the answer cites a file and line. A verifier drops any citation to code the model wasn't shown.

On Claude Sonnet 5 it found **93-97%** of the expected files, against 69% with a single search, on 29 questions across 5 open-source repositories.
