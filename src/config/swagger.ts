import type { Express } from "express";
import swaggerUi from "swagger-ui-express";
import { OpenAPIRegistry, OpenApiGeneratorV3, extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

import { registerTaskPaths } from "../modules/task/task.docs";
import { registerUserPaths } from "../modules/user/user.docs";

extendZodWithOpenApi(z);

export const setupSwagger = (app: Express): void => {
  const registry = new OpenAPIRegistry();

  registerTaskPaths(registry);
  registerUserPaths(registry);

  const generator = new OpenApiGeneratorV3(registry.definitions);
  const document = generator.generateDocument({
    openapi: "3.0.0",
    info: {
      title: "Eng Tasks API",
      version: "1.0.0",
      description: "Task management REST API with caching, realtime updates, and activity logging."
    },
    servers: [
      {
        url: "/"
      }
    ]
  });

  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(document));
};
