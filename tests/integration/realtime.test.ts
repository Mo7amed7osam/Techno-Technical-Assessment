import request from "supertest";
import { io as createSocketClient } from "socket.io-client";
import { beforeEach, describe, expect, it } from "vitest";

import { prisma } from "../../src/prisma/client";
import { seedDatabase, type SeededDatabase } from "../../src/prisma/seed-data";
import { createTestServer } from "../helpers/application";

const waitForSocketEvent = <T>(client: ReturnType<typeof createSocketClient>, event: string): Promise<T> =>
  new Promise((resolve) => {
    client.once(event, (payload: T) => resolve(payload));
  });

const waitForSocketConnect = (client: ReturnType<typeof createSocketClient>): Promise<void> =>
  new Promise((resolve) => {
    client.once("connect", () => resolve());
  });

describe("Realtime events", () => {
  let seeded: SeededDatabase;

  beforeEach(async () => {
    seeded = await seedDatabase(prisma);
  });

  it("emits taskUpdated when a task is patched", async () => {
    const context = await createTestServer();
    const address = context.server.address();

    if (!address || typeof address === "string") {
      throw new Error("Failed to start test server.");
    }

    const client = createSocketClient(`http://127.0.0.1:${address.port}`, {
      transports: ["websocket"]
    });

    try {
      await waitForSocketConnect(client);

      const eventPromise = waitForSocketEvent<{
        taskId: string;
        changedFields: string[];
      }>(client, "taskUpdated");
      const response = await request(context.server)
        .patch(`/tasks/${seeded.tasks[1]!.id}`)
        .set("x-user-id", seeded.users[0]!.id)
        .send({
          status: "DONE"
        });

      expect(response.status).toBe(200);

      const payload = await eventPromise;

      expect(payload).toMatchObject({
        taskId: seeded.tasks[1]!.id,
        changedFields: ["status"]
      });
    } finally {
      client.close();
      await context.cacheService.disconnect();
      await new Promise<void>((resolve) => context.server.close(() => resolve()));
    }
  });

  it("emits commentAdded when a comment is created", async () => {
    const context = await createTestServer();
    const address = context.server.address();

    if (!address || typeof address === "string") {
      throw new Error("Failed to start test server.");
    }

    const client = createSocketClient(`http://127.0.0.1:${address.port}`, {
      transports: ["websocket"]
    });

    try {
      await waitForSocketConnect(client);

      const eventPromise = waitForSocketEvent<{
        taskId: string;
        comment: {
          message: string;
        };
      }>(client, "commentAdded");
      const response = await request(context.server)
        .post(`/tasks/${seeded.tasks[0]!.id}/comments`)
        .set("x-user-id", seeded.users[1]!.id)
        .send({
          message: "New realtime comment"
        });

      expect(response.status).toBe(201);

      const payload = await eventPromise;

      expect(payload).toMatchObject({
        taskId: seeded.tasks[0]!.id,
        comment: expect.objectContaining({
          message: "New realtime comment"
        })
      });
    } finally {
      client.close();
      await context.cacheService.disconnect();
      await new Promise<void>((resolve) => context.server.close(() => resolve()));
    }
  });
});
