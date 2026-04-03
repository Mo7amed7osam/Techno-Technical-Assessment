import type { Request, Response } from "express";

import { successResponse } from "../../utils/apiResponse";
import type { TaskService } from "./task.service";
import type {
  CreateTaskBody,
  ListTasksQuery,
  UpdateTaskBody
} from "./task.schemas";

const getActorId = (request: Request): string => {
  const actorHeader = request.headers["x-user-id"];

  return Array.isArray(actorHeader) ? actorHeader[0] ?? "" : actorHeader ?? "";
};

const getTaskId = (request: Request): string => {
  const taskId = request.params.id;

  return Array.isArray(taskId) ? taskId[0] ?? "" : taskId ?? "";
};

export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  listTasks = async (request: Request, response: Response): Promise<void> => {
    const result = await this.taskService.listTasks(request.query as unknown as ListTasksQuery);

    response.status(200).json(successResponse(result.items, result.meta));
  };

  getTaskById = async (request: Request, response: Response): Promise<void> => {
    const task = await this.taskService.getTaskById(getTaskId(request));

    response.status(200).json(successResponse(task));
  };

  createTask = async (request: Request, response: Response): Promise<void> => {
    const task = await this.taskService.createTask(
      request.body as CreateTaskBody,
      getActorId(request)
    );

    response.status(201).json(successResponse(task));
  };

  updateTask = async (request: Request, response: Response): Promise<void> => {
    const task = await this.taskService.updateTask(
      getTaskId(request),
      request.body as UpdateTaskBody,
      getActorId(request)
    );

    response.status(200).json(successResponse(task));
  };

  archiveTask = async (request: Request, response: Response): Promise<void> => {
    const task = await this.taskService.archiveTask(
      getTaskId(request),
      getActorId(request)
    );

    response.status(200).json(successResponse(task));
  };
}
