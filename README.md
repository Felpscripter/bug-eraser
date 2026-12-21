# Bug Eraser

Find it. Report it. Erase it.

Bug Eraser is a personal hub for QA work, built from a QA point of view.
I work as a QA engineer and, at my job, I built an internal tool so
developers could actually see and understand the bugs I reported.
This project is a public version of that idea, rebuilt from scratch
and grown into the place where a QA keeps the context of their work:
tasks, test checklists, systems and environments.

## What it does

- **Kanban board for QA work** — To do, In progress, In review and
  Done. A bug is one type of card, not the whole board: cards can also
  be a feature to test, a retest or a release validation.
- **Test type on every card** — functional, exploratory, smoke,
  regression, API/integration or mobile/compatibility, because the
  approach changes what needs to be tested.
- **One checklist inside each task** — the scenarios for that task
  live with it, with progress (x/y) visible on the card.
- **Bug cards carry the full report** — steps to reproduce, expected
  vs. actual result, severity, evidence link and the developer who
  owns the fix, plus a ready-to-paste Markdown report so the
  developer never gets an extra step in their flow.
- **Systems and environments** — each system the QA tests, with its
  dev, staging and production links in one place.
- **Search and filters** by text, system and priority.
- **Demo data included** — the board never opens empty.

## Stack

- React + TypeScript (web)
- Node + TypeScript, Express (API)
- MySQL 8.4
- Everything runs with Docker Compose

## Running with Docker

```bash
cp .env.example .env
docker compose up --build
```

Then open http://localhost:8080. The API answers at
http://localhost:3333/health. Tables are created and seeded with
demo data on first start.

## Running locally without Docker

```bash
# API (in-memory store with the same seed when DB_HOST is not set)
cd api && npm install && npm run dev

# Web, in another terminal
cd web && npm install && npm run dev
```

The web app opens at http://localhost:5173. If the API is not
reachable, the interface loads demo data and keeps working in
memory, so the board is always presentable.

## Tests

```bash
cd api && npm test
```

## Project layout

```text
api/            Node + TypeScript API
  src/routes/     One router per resource (health, systems, tasks)
  src/domain/     Types and payload validation
  src/store/      Store interface, in-memory and MySQL stores
  src/data/       Demo seed
  tests/          API tests (in-memory store)
web/            React + TypeScript interface
  src/components/ Board, task card/detail/forms, systems view
  src/lib/        API client, demo data, types and helpers
  src/styles/     CSS split by area, one entry point
docs/           Project plan and architecture
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces
fit together and where to change what.

## Roadmap

- AI-assisted test generation: describe the task, its test type,
  system and priority, and get a suggested checklist to review,
  edit and approve — the QA decides, the AI only suggests.
- Comments and status history on cards.
- Templates, snippets and a small metrics view.

## License

This project is licensed under the MIT License — see the
[LICENSE](LICENSE) file for details.

---

Built by Luiz Felipe Ribeiro ([@Felpscripter](https://github.com/Felpscripter)).
