# Bug Eraser API

Node + TypeScript + Express API for Bug Eraser, a QA-focused bug and test
task manager. No login: this is a public portfolio project with fictional
seed data only.

## Running

Without a database (in-memory store, same seed, data resets on restart):

```bash
npm install
npm run dev        # http://localhost:3333
```

With MySQL (the real store, e.g. in Docker where `DB_HOST=db`):

```bash
DB_HOST=db DB_PORT=3306 DB_USER=bug_eraser DB_PASSWORD=... DB_NAME=bug_eraser npm start
```

Tables (`systems`, `tasks`, `checklist_items`) are created automatically
with `CREATE TABLE IF NOT EXISTS`, and a fictional seed (3 systems, 8 tasks
across the four board columns) is inserted only when the database is empty.

**Store selection:** if `DB_HOST` is not set, or `NODE_ENV=test`, the API
uses the in-memory store — that is what makes tests and local checks work
without Docker. In Docker, `DB_HOST=db` selects MySQL. `GET /health`
reports which store is active (`"store": "memory" | "mysql"`).

## Scripts

| Script          | What it does                                  |
| --------------- | --------------------------------------------- |
| `npm run dev`   | Start with reload (tsx watch)                 |
| `npm run build` | Compile TypeScript to `dist/`                 |
| `npm start`     | Run the compiled API (`node dist/index.js`)   |
| `npm test`      | Node's native test runner, in-memory store    |
| `npm run typecheck` | `tsc --noEmit`                            |

## Environment variables

| Variable      | Default      | Notes                                   |
| ------------- | ------------ | --------------------------------------- |
| `PORT`        | `3333`       | HTTP port                               |
| `DB_HOST`     | _(unset)_    | Unset = in-memory store; `db` in Docker |
| `DB_PORT`     | `3306`       |                                         |
| `DB_USER`     | `bug_eraser` |                                         |
| `DB_PASSWORD` | _(empty)_    | Never commit a real password            |
| `DB_NAME`     | `bug_eraser` |                                         |

## Endpoints

JSON in, JSON out, camelCase fields.

- `GET /health`
- `GET /systems`, `POST /systems`, `GET /systems/:id`,
  `PATCH /systems/:id`, `DELETE /systems/:id`
  (deleting a system sets `systemId` to `null` on its tasks)
- `GET /tasks` — filters: `q`, `status`, `systemId`, `priority`, `taskType`
- `POST /tasks` — `title` required; optional nested `checklist` array
- `GET /tasks/:id`, `PATCH /tasks/:id` (including `status` moves),
  `DELETE /tasks/:id`
- `POST /tasks/:id/checklist`
- `PATCH /tasks/:id/checklist/:itemId` (`text` and/or `done`)
- `DELETE /tasks/:id/checklist/:itemId`

Enums: `taskType` (`feature|bug|retest|release`), `testType`
(`functional|exploratory|smoke|regression|api|mobile`), `priority` and
`severity` (`low|medium|high|critical`, severity may be `null`), `status`
(`todo|in_progress|in_review|done`), checklist `origin` (`manual|ai`).

Errors are consistent JSON, e.g. a validation failure:

```json
{
  "error": {
    "code": "validation_error",
    "message": "status must be one of: todo, in_progress, in_review, done",
    "details": { "status": "must be one of: todo, in_progress, in_review, done" }
  }
}
```

Missing resources return `404` with code `not_found`.

## Docker

```bash
docker build -t bug-eraser-api .
docker run -p 3333:3333 -e DB_HOST=db -e DB_PASSWORD=... bug-eraser-api
```
