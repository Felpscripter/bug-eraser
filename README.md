# Bug Eraser

Find it. Report it. Erase it.

Bug Eraser is a bug report manager built from a QA point of view.
I work as a QA engineer and, at my job, I built an internal tool so
developers could actually see and understand the bugs I reported.
This project is a public version of that idea, rebuilt from scratch.

## Why

A bug report is only useful if a developer can reproduce it.
Bug Eraser focuses on the information that makes that possible:
steps to reproduce, expected result, actual result, environment
and evidence, following the flow a bug really goes through:
new, confirmed, fixing, retest and closed.

## Stack

- React + TypeScript (web)
- Node + TypeScript (API)
- MySQL, running with Docker

## Running the database

Copy the environment file and start MySQL:

```bash
cp .env.example .env
docker compose up -d
```

## Status

Work in progress. The database setup is the first step;
the API and the web interface come next.
