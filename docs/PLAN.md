# Bug Eraser - project plan

Draft written with Felipe, the QA behind the tool.

## The idea

A personal hub where a QA keeps the context of their own work —
tasks, test checklists, systems and environments — instead of
leaving it scattered across tabs, chat, notes and memory. It does
not replace Jira, Postman or an IDE, and it must never become one
more step in the developer's flow.

## Who uses it

- The QA plans and tracks their work on a kanban board and keeps
  the test checklist inside each task.
- A bug is one type of card. Its detail carries everything a
  developer needs to reproduce it, plus a ready-to-paste Markdown
  report.
- Only the QA manages the board.

## Board

Columns: To do, In progress, In review, Done.

Each card has: title, task type (test a feature, bug, retest,
release validation), test type (functional, exploratory, smoke,
regression, API/integration, mobile/compatibility), system,
priority, description of how to test, one checklist, and optional
external link and due date.

Bug cards use a dedicated bug report questionnaire instead of the
generic task form: environment, severity, steps to reproduce,
expected vs. actual result, frequency, evidence link, version/build,
device/browser and the developer who owns the fix. Other task types
keep the generic form.

Reference example: the task "add a filter to the listing screen"
has a checklist covering the CRUD around the listing (regression),
the new filter itself (functional), filter combinations, the empty
state, pagination, and adding new items to the filter when its
options are dynamic rather than constant. Testing a change means
testing the impact around it, not only the new feature.

## Systems

A simple registry: name plus dev, staging and production links,
connected to the cards. No version tracking.

## Versions

- Current: kanban board, task detail with manual checklist, bug
  report copy as Markdown, systems registry, search and filters,
  seed demo data, full stack with Docker Compose.
- Next: AI-assisted test generation. The QA describes the task,
  test type, system and priority; the AI reads the task and
  suggests checklist scenarios, including the impact around the
  change. The QA reviews, edits and approves each item — nothing
  is saved automatically, and gaps in the description are pointed
  out instead of invented. Checklist items already carry an
  origin field (manual/ai) for this.
- Later, one module at a time: comments and status history,
  templates and snippets, metrics.

## Data

- systems: name and environment links
- tasks: the card itself, including bug fields
- checklist_items: one list per task, with origin (manual/ai)

## API

- GET /health
- CRUD /systems
- GET /tasks (search and filters), POST /tasks
- GET / PATCH / DELETE /tasks/:id
- POST /tasks/:id/checklist
- PATCH / DELETE /tasks/:id/checklist/:itemId

## Guardrails

- No developer account, no extra step for the developer.
- Demo data is fictional and the board never opens empty.
- No secrets in the repository; configuration comes from the
  environment.
