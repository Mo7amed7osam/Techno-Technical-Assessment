import request from "supertest";
import type { Express } from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { env } from "../../src/config/env";
import { prisma } from "../../src/prisma/client";
import { seedDatabase, type SeededDatabase } from "../../src/prisma/seed-data";
import { createTestApplication } from "../helpers/application";

describe("Eng Tasks API", () => {
  let app: Express;
  let cacheService: Awaited<ReturnType<typeof createTestApplication>>["cacheService"];
  let seeded: SeededDatabase;

  beforeAll(async () => {
    const context = await createTestApplication();
    app = context.app;
    cacheService = context.cacheService;
  });

  beforeEach(async () => {
    seeded = await seedDatabase(prisma);
  });

  afterAll(async () => {
    await cacheService.disconnect();
  });

  it("returns reviewer-friendly root and health responses", async () => {
    const rootResponse = await request(app).get("/");
    const healthResponse = await request(app).get("/health");

    expect(rootResponse.status).toBe(200);
    expect(rootResponse.body).toEqual({
      data: {
        message: "Eng Tasks API is running",
        docs: "/api-docs",
        health: "/health"
      },
      meta: null,
      error: null
    });

    expect(healthResponse.status).toBe(200);
    expect(healthResponse.body).toEqual({
      data: {
        status: "ok"
      },
      meta: null,
      error: null
    });
  });

  it("lists tasks with pagination, filtering, and priority sorting while excluding archived tasks by default", async () => {
    const response = await request(app)
      .get("/tasks")
      .query({ sortBy: "priority", sortOrder: "desc", limit: 2, page: 1 });

    expect(response.status).toBe(200);
    expect(response.body.error).toBeNull();
    expect(response.body.meta).toMatchObject({
      page: 1,
      limit: 2,
      total: 4,
      totalPages: 2,
      sortBy: "priority",
      sortOrder: "desc"
    });
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].priority).toBe("URGENT");
    expect(response.body.data.every((task: { archived: boolean }) => task.archived === false)).toBe(true);
  });

  it("returns a task with comments and activity logs ordered as required", async () => {
    const response = await request(app).get(`/tasks/${seeded.tasks[1]!.id}`);

    expect(response.status).toBe(200);
    expect(response.body.data.comments.length).toBeGreaterThan(0);
    expect(response.body.data.activityLogs.length).toBeGreaterThan(0);
    expect(new Date(response.body.data.comments[0].createdAt).getTime()).toBeLessThanOrEqual(
      new Date(response.body.data.comments.at(-1).createdAt).getTime()
    );
    expect(new Date(response.body.data.activityLogs[0].createdAt).getTime()).toBeGreaterThanOrEqual(
      new Date(response.body.data.activityLogs.at(-1).createdAt).getTime()
    );
  });

  it("enforces x-user-id validation on task creation", async () => {
    const response = await request(app).post("/tasks").send({
      title: "Missing actor header"
    });

    expect(response.status).toBe(422);
    expect(response.body.data).toBeNull();
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "x-user-id"
        })
      ])
    );
  });

  it("records tracked changes in activity logs during task updates", async () => {
    const response = await request(app)
      .patch(`/tasks/${seeded.tasks[0]!.id}`)
      .set("x-user-id", seeded.users[0]!.id)
      .send({
        priority: "HIGH",
        assigneeId: seeded.users[1]!.id
      });

    expect(response.status).toBe(200);

    const detailResponse = await request(app).get(`/tasks/${seeded.tasks[0]!.id}`);

    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data.activityLogs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "priority",
          oldValue: "LOW",
          newValue: "HIGH"
        }),
        expect.objectContaining({
          field: "assigneeId",
          oldValue: seeded.users[0]!.id,
          newValue: seeded.users[1]!.id
        })
      ])
    );
  });

  it("returns a structured 404 envelope for missing tasks", async () => {
    const response = await request(app).get(`/tasks/${seeded.users[0]!.id}`);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      data: null,
      meta: null,
      error: {
        code: "NOT_FOUND"
      }
    });
  });

  it("applies global rate limiting with the standard error envelope", async () => {
    const originalMax = env.RATE_LIMIT_MAX;
    const originalWindow = env.RATE_LIMIT_WINDOW_MS;

    env.RATE_LIMIT_MAX = 2;
    env.RATE_LIMIT_WINDOW_MS = 60_000;

    const limitedContext = await createTestApplication();

    try {
      await request(limitedContext.app).get("/users");
      await request(limitedContext.app).get("/users");
      const response = await request(limitedContext.app).get("/users");

      expect(response.status).toBe(429);
      expect(response.body).toMatchObject({
        data: null,
        meta: null,
        error: {
          code: "RATE_LIMIT_EXCEEDED"
        }
      });
    } finally {
      env.RATE_LIMIT_MAX = originalMax;
      env.RATE_LIMIT_WINDOW_MS = originalWindow;
      await limitedContext.cacheService.disconnect();
    }
  });

  it("ships seed data across all workflow statuses", () => {
    expect(new Set(seeded.tasks.map((task) => task.status))).toEqual(
      new Set(["BACKLOG", "IN_PROGRESS", "BLOCKED", "DONE"])
    );
  });
});
