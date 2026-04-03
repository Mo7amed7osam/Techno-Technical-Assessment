import express from "express";
import helmet from "helmet";

import { setupSwagger } from "./config/swagger";
import type { ApplicationControllers } from "./container";
import { errorHandler } from "./middlewares/errorHandler";
import { notFoundHandler } from "./middlewares/notFound";
import { sanitizeRequest } from "./middlewares/sanitizeRequest";
import { createGlobalRateLimiter } from "./config/rateLimit";
import { createTaskRouter } from "./modules/task/task.routes";
import { createUserRouter } from "./modules/user/user.routes";
import { successResponse } from "./utils/apiResponse";

export const createApp = (controllers: ApplicationControllers) => {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(createGlobalRateLimiter());
  app.use(sanitizeRequest);

  setupSwagger(app);

  app.get("/", (_request, response) => {
    response.status(200).json(
      successResponse({
        message: "Eng Tasks API is running",
        docs: "/api-docs",
        health: "/health"
      })
    );
  });

  app.use("/tasks", createTaskRouter(controllers.taskController, controllers.commentController));
  app.use("/users", createUserRouter(controllers.userController));

  app.get("/health", (_request, response) => {
    response.status(200).json(
      successResponse({
        status: "ok"
      })
    );
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
