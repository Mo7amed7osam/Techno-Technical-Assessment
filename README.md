# Eng Tasks API

REST API for a task management system built with Node.js, Express, TypeScript, Prisma, SQLite, Redis cache-aside, and Socket.io. The project covers tasks, comments, activity logging, validation, rate limiting, and Swagger documentation, while keeping local setup simple for assessment review.

## Quick Start

```bash
npm install
cp .env.example .env
npx prisma migrate dev
npm run prisma:seed
npm run dev
```

The API runs at `http://localhost:3000` by default.

## Local Development

- Start server: `npm run dev`
- Run tests: `npm test`
- Swagger docs: `http://localhost:3000/api-docs`
- Health check: `GET /health`

## Live Demo

`https://techno-technical-assessment.onrender.com/`

## Environment

Use `.env.example` as the starting point for local configuration.

- `NODE_ENV`
- `PORT`
- `DATABASE_URL`
- `REDIS_URL`
- `RATE_LIMIT_WINDOW_MS`
- `RATE_LIMIT_MAX`

Redis is optional in local development. If `REDIS_URL` is not set or Redis is unavailable at startup, the API logs a warning and continues without caching. If you are not running Redis locally, you can remove or comment out `REDIS_URL` in `.env`.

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

## Acting User Header

Mutation endpoints require the `x-user-id` header:

- `POST /tasks`
- `PATCH /tasks/:id`
- `POST /tasks/:id/comments`
- `PATCH /tasks/:id/archive`

The header is used to simulate the acting user for task mutations, comments, and activity logs. Authentication and authorization are intentionally out of scope for this assessment.

## Architecture Summary

Application flow:

`routes -> controllers -> services -> repositories`

- Routes wire endpoints and apply request validation.
- Controllers handle HTTP input and output only.
- Services contain business rules, cache invalidation, and websocket emission.
- Repositories isolate Prisma database access.
- Dependencies are wired manually in `src/container.ts`.

## Cache Behavior

- Uses a cache-aside pattern.
- Cached endpoints: `GET /tasks` and `GET /users`.
- Task list cache is invalidated after task create, task update, task archive, and comment create operations.
- Task detail responses are not cached.
- If Redis is unavailable at startup, the API continues without caching.

## Realtime

Socket.io is attached to the HTTP server for realtime updates.

- `taskUpdated`
- `commentAdded`

Events are emitted only after successful update, archive, and comment writes.

## Architecture Decisions

- SQLite is the default database to keep local setup fast and low-friction.
- Enum-like constraints are enforced at the API layer because this SQLite setup stores status, priority, and action values as strings.
- `x-user-id` is used instead of full authentication to keep the assessment scope focused.
- Cache invalidation uses namespace-version bumping rather than key scans.
- `PATCH /tasks/:id/archive` is idempotent and returns the current resource if the task is already archived.

## Trade-offs

- Caching is intentionally limited to list endpoints to keep invalidation simple.
- Priority sorting is handled in repository SQL instead of relying on lexical string ordering.
- User management is read-only in this version, with `GET /users` as the only user endpoint.

## Future Improvements

- Add authentication and authorization.
- Improve Redis resilience for runtime failures after startup.
- Add more edge-case tests.
- Switch to PostgreSQL for production scale.
