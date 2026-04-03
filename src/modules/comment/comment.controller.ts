import type { Request, Response } from "express";

import { successResponse } from "../../utils/apiResponse";
import type { CreateCommentBody } from "../task/task.schemas";
import type { CommentService } from "./comment.service";

const getActorId = (request: Request): string => {
  const actorHeader = request.headers["x-user-id"];

  return Array.isArray(actorHeader) ? actorHeader[0] ?? "" : actorHeader ?? "";
};

const getTaskId = (request: Request): string => {
  const taskId = request.params.id;

  return Array.isArray(taskId) ? taskId[0] ?? "" : taskId ?? "";
};

export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  createComment = async (request: Request, response: Response): Promise<void> => {
    const comment = await this.commentService.createComment(
      getTaskId(request),
      request.body as CreateCommentBody,
      getActorId(request)
    );

    response.status(201).json(successResponse(comment));
  };
}
