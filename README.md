# Eng Tasks API

Production-ready REST API for task management built with Node.js, Express, TypeScript, Prisma, SQLite, Redis cache-aside, and Socket.io.

## Setup

```bash
npm install
npx prisma migrate dev
npm run dev
```

The API starts on `http://localhost:3000`.

- Swagger docs: `http://localhost:3000/api-docs`
- Health check: `GET /health`
- Tests: `npm test`

## Environment

Local defaults are already provided in [`.env`](/Users/mohamedhosam/task/.env).

- `NODE_ENV`
- `PORT`
- `DATABASE_URL`
- `REDIS_URL`
- `RATE_LIMIT_WINDOW_MS`
- `RATE_LIMIT_MAX`

Redis is optional in local development. If `REDIS_URL` is not set or Redis is unreachable, the API logs a warning and continues without caching.

## Architecture

The application follows a strict layered flow:

`routes -> controllers -> services -> repositories`

- Routes define endpoint wiring and validation middleware.
- Controllers translate HTTP concerns only.
- Services contain business rules, cache invalidation, and websocket emission.
- Repositories perform Prisma database access only.
- Dependencies are wired manually in [container.ts](/Users/mohamedhosam/task/src/container.ts).

## API Surface

Implemented endpoints:

- `GET /tasks`
- `GET /tasks/:id`
- `POST /tasks`
- `PATCH /tasks/:id`
- `POST /tasks/:id/comments`
- `PATCH /tasks/:id/archive`
- `GET /users`

Every response uses the standard envelope:

```json
{
  "data": {},
  "meta": null,
  "error": null
}
```

Validation failures and server errors use the same envelope with `data: null`.

## Architecture Decisions

- SQLite is the default provider to keep local setup friction low.
- Prisma schema-level enums are not supported with the SQLite connector in this setup, so status/priority/action are stored as strings and enforced through Zod schemas plus service rules. The public API still behaves as enum-constrained.
- `x-user-id` is used as the acting user header for mutations instead of introducing authentication into this scope.
- Cache invalidation uses namespace-version bumping so list endpoints do not need key scans.
- Socket events are emitted only after successful writes.
- Archive is idempotent: repeating `PATCH /tasks/:id/archive` returns the current resource and does not duplicate logs.

## Tradeoffs

- `GET /tasks` caching targets list endpoints only. Task detail caching was intentionally skipped to keep invalidation simple.
- Priority sorting uses repository-level SQL ordering rather than lexical string order.
- User management is read-only in this version because the requested surface only included `GET /users`.

## Future Improvements

- Add authentication and authorization instead of `x-user-id`.
- Add PostgreSQL-first deployment mode and native enum support there.
- Add background jobs and retry handling for websocket fanout or cache warming.
- Add ETags or idempotency keys for selected mutation endpoints.
- Add CI workflows, linting, and containerized local infrastructure.
