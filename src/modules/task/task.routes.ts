import { Router } from "express";

import { asyncHandler } from "../../utils/asyncHandler";
import { actorHeaderSchema, entityIdParamSchema } from "../../utils/requestSchemas";
import { validateRequest } from "../../middlewares/validateRequest";
import type { CommentController } from "../comment/comment.controller";
import {
  createCommentBodySchema,
  createTaskBodySchema,
  listTasksQuerySchema,
  updateTaskBodySchema
} from "./task.schemas";
import type { TaskController } from "./task.controller";

export const createTaskRouter = (
  taskController: TaskController,
  commentController: CommentController
) => {
  const router = Router();

  router.get("/", validateRequest({ query: listTasksQuerySchema }), asyncHandler(taskController.listTasks));
  router.get(
    "/:id",
    validateRequest({ params: entityIdParamSchema }),
    asyncHandler(taskController.getTaskById)
  );
  router.post(
    "/",
    validateRequest({ headers: actorHeaderSchema, body: createTaskBodySchema }),
    asyncHandler(taskController.createTask)
  );
  router.patch(
    "/:id",
    validateRequest({
      headers: actorHeaderSchema,
      params: entityIdParamSchema,
      body: updateTaskBodySchema
    }),
    asyncHandler(taskController.updateTask)
  );
  router.post(
    "/:id/comments",
    validateRequest({
      headers: actorHeaderSchema,
      params: entityIdParamSchema,
      body: createCommentBodySchema
    }),
    asyncHandler(commentController.createComment)
  );
  router.patch(
    "/:id/archive",
    validateRequest({
      headers: actorHeaderSchema,
      params: entityIdParamSchema
    }),
    asyncHandler(taskController.archiveTask)
  );

  return router;
};
