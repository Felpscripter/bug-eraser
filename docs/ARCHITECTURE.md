# Bug Eraser — architecture

How the project is organized and where to change what.

## Overview

```text
Browser ──HTTP/JSON──> API (Node + TypeScript, Express) ──SQL──> MySQL 8.4
   │
   └── React + TypeScript interface, served by nginx in Docker
```

- **web/** renders the kanban board and talks to the API over HTTP.
  If the API is unreachable, it falls back to built-in demo data and
  keeps working in memory, so the board is always presentable.
- **api/** owns the data: tasks, their checklists and the systems
  registry. It validates every payload before touching the store.
- **MySQL** is the store when `DB_HOST` is set (Docker Compose).
  Without it, the API uses an in-memory store with the same demo
  seed — that is how tests and local runs without Docker work.
  Tables are created and seeded automatically on first start.

Docker Compose wires the three services together (`db`, `api`,
`web`); the API waits for the database healthcheck before starting.

## API layout (`api/src/`)

```text
index.ts        Bootstrap: picks the store, starts the server
app.ts          Builds the Express app and mounts the routers
routes/         One router per resource
  health.ts       GET /health
  columns.ts      /columns CRUD (board stages)
  systems.ts      /systems CRUD
  tasks.ts        /tasks CRUD, filters, checklist sub-resource
  helpers.ts      Shared route helpers
domain/         Pure rules, no I/O
  types.ts        Column, task, checklist and system types and enums
  validation.ts   Payload parsing and validation
store/          Persistence behind one interface
  index.ts        Store interface and filter matching
  memory.ts       In-memory store (tests, local runs)
  mysql.ts        MySQL store (Docker)
data/
  seed.ts         Demo systems, tasks and checklists
```

Tests live in `api/tests/` and run against the in-memory store:
`cd api && npm test`.

## Web layout (`web/src/`)

```text
main.tsx        Entry point
App.tsx         Main state, handlers and screen composition
components/     One component per file: board, column, task card,
                task detail, task/system/column forms, systems and
                settings views, toolbar, modal, header
lib/            Non-visual code
  api.ts          API client
  demo.ts         Demo data used when the API is unreachable
  columns.ts      Column ordering, slugs and orphan-status handling
  types.ts        Shared types and labels
  bugReport.ts    Ready-to-paste Markdown bug report
  taskUtils.ts    Progress, due-date and id helpers
  editorState.ts  Form/editor state types
  formUtils.ts    Small form helpers
styles/         CSS split by area; index.css imports them in
                cascade order (base first, responsive last)
```

## Where to change what

| Change | Touch |
|---|---|
| New API endpoint or field | `api/src/routes/`, `api/src/domain/`, then the store interface and both stores |
| Validation rule | `api/src/domain/validation.ts` |
| Demo data | `api/src/data/seed.ts` and `web/src/lib/demo.ts` (keep both in sync) |
| Board/card/detail UI | `web/src/components/`, styles in the matching `web/src/styles/` file |
| API calls from the web | `web/src/lib/api.ts` |
| Bug report Markdown format | `web/src/lib/bugReport.ts` |
| Ports, database, environment | `docker-compose.yml`, `.env.example` |
| Product decisions and roadmap | `docs/PLAN.md` |

## Conventions

- TypeScript strict on both sides; the web build typechecks first.
- The checklist belongs to the task: one list per task, stored and
  rendered inside it. Checklist items carry an `origin`
  (`manual` today, `ai` when AI-assisted generation lands).
- No secrets in the repository: configuration comes from `.env`
  (see `.env.example`), which is never committed.
