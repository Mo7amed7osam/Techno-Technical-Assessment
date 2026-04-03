import { createServer } from "node:http";

import { env } from "./config/env";
import { logger } from "./config/logger";
import { CacheService } from "./config/redis";
import { buildApplicationControllers } from "./container";
import { prisma } from "./prisma/client";
import { createApp } from "./app";
import { SocketGateway } from "./websocket/socket";

const bootstrap = async (): Promise<void> => {
  const cacheService = new CacheService();
  await cacheService.connect();

  const socketGateway = new SocketGateway();
  const controllers = buildApplicationControllers(prisma, cacheService, socketGateway);
  const app = createApp(controllers);
  const httpServer = createServer(app);

  socketGateway.attach(httpServer);

  httpServer.listen(env.PORT, () => {
    logger.info(`Eng Tasks API listening on port ${env.PORT}`);
  });

  const shutdown = async (): Promise<void> => {
    logger.info("Shutting down Eng Tasks API");

    await cacheService.disconnect();
    await prisma.$disconnect();

    httpServer.close(() => {
      process.exit(0);
    });
  };

  process.on("SIGINT", () => {
    void shutdown();
  });

  process.on("SIGTERM", () => {
    void shutdown();
  });
};

void bootstrap();
