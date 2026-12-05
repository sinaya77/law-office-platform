# 0006 — Start with a zero-dependency Node.js core

Date: 2026-12-05 · Status: accepted, to revisit

## Decision
The first backend uses only Node.js 22 built-ins: `node:sqlite` for local storage, `node:http` for the API, `node:test` for tests.

## Why
The first build session had no access to package registries. The domain logic (workflow engine, bot, connectors) is the valuable part and does not need libraries. Storage is isolated in `src/db.js`.

## Revisit when
The project runs on a machine with package access: move storage to PostgreSQL, add a web UI (React/Next.js), add input validation and authentication libraries.
