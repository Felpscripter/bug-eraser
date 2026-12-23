<p align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="Bug Eraser logo" />
</p>

# Bug Eraser

A personal hub for QA work: tasks, test checklists, systems and
environments in one place, instead of scattered across tabs and notes.
Built by a QA engineer, from a QA point of view.

## Features

- **Kanban board** — a bug is one type of card; the others are features
  to test, retests and release validations.
- **Custom columns** — add, rename, recolor, reorder or remove board
  columns in Settings; deleting one moves its tasks to the first column.
- **Test type on every card** — functional, exploratory, smoke,
  regression, API or mobile.
- **Checklist inside each task** — one list per task, with progress
  (x/y) visible on the card.
- **Complete bug reports** — choosing the bug type switches the form to
  a practical bug report questionnaire: environment, severity, steps,
  expected vs. actual, frequency, evidence, version/build and
  device/browser, with a ready-to-paste Markdown copy for the developer.
- **Systems and environments** — dev, staging and production links for
  every system under test, managed in Settings alongside the board
  columns.
- **Search and filters** by text, system and priority.
- **Light and dark themes** — a discreet toggle in the top-right corner.
- **12 interface languages** — English, Portuguese, Spanish, French,
  German, Italian, Russian, Hindi, Arabic (with RTL), Simplified Chinese,
  Japanese and Korean, next to the theme toggle.
- **Demo data included** — the board never opens empty.

## Quick start

Requires Docker.

```bash
cp .env.example .env
docker compose up --build
```

Open http://localhost:8080. The API runs at http://localhost:3333
(health check: `/health`). Tables and demo data are created on first
start.

## Local development

Without Docker, in two terminals:

```bash
cd api && npm install && npm run dev   # API on :3333
cd web && npm install && npm run dev   # Web on :5173
```

Without `DB_HOST`, the API uses an in-memory store with the same demo
seed. If the API is unreachable, the web app falls back to demo data.

Run the API tests:

```bash
cd api && npm test
```

## Stack

React + TypeScript · Node + TypeScript (Express) · MySQL 8.4 ·
Docker Compose

## Project layout

```text
api/    Node + TypeScript API (routes, domain, store, seed, tests)
web/    React + TypeScript interface (components, lib, styles)
docs/   Project plan and architecture
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces
fit together.

## Roadmap

- AI-assisted test generation: the AI suggests a checklist from the
  task; the QA reviews, edits and approves.
- Comments and status history on cards.
- Templates, snippets and a small metrics view.

## License

MIT — see [LICENSE](LICENSE).

---

Built by Luiz Felipe Ribeiro ([@Felpscripter](https://github.com/Felpscripter)).
