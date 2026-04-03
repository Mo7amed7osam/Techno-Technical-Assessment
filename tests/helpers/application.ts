import { createServer } from "node:http";

import { createApp } from "../../src/app";
import { CacheService } from "../../src/config/redis";
import { buildApplicationControllers } from "../../src/container";
import { prisma } from "../../src/prisma/client";
import { SocketGateway } from "../../src/websocket/socket";

export const createTestApplication = async () => {
  const cacheService = new CacheService();
  await cacheService.connect();

  const socketGateway = new SocketGateway();
  const controllers = buildApplicationControllers(prisma, cacheService, socketGateway);
  const app = createApp(controllers);

  return {
    app,
    cacheService,
    socketGateway
  };
};

export const createTestServer = async () => {
  const context = await createTestApplication();
  const server = createServer(context.app);

  context.socketGateway.attach(server);

  await new Promise<void>((resolve) => {
    server.listen(0, () => resolve());
  });

  return {
    ...context,
    server
  };
};
