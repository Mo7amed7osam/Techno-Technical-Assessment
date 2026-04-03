import type { Task } from "@prisma/client";

import { CacheService } from "../../config/redis";
import { CACHE_NAMESPACES, CACHE_TTL_SECONDS, buildCacheHash, buildVersionedCacheKey } from "../../utils/cache";
import { NotFoundError } from "../../utils/errors";
import { SocketGateway } from "../../websocket/socket";
import { UserRepository } from "../user/user.repository";
import { mapTask, mapTaskDetail } from "./task.mappers";
import { TaskRepository, type TaskActivityLogInput } from "./task.repository";
import type {
  CreateTaskBody,
  ListTasksQuery,
  UpdateTaskBody
} from "./task.schemas";
import type { TaskDetailDto, TaskListResult } from "./task.types";

const parseDueDate = (dueDate: string | null | undefined): Date | null | undefined => {
  if (dueDate === undefined) {
    return undefined;
  }

  if (dueDate === null) {
    return null;
  }

  return new Date(dueDate);
};

export class TaskService {
  constructor(
    private readonly taskRepository: TaskRepository,
    private readonly userRepository: UserRepository,
    private readonly cacheService: CacheService,
    private readonly socketGateway: SocketGateway
  ) {}

  async listTasks(query: ListTasksQuery): Promise<TaskListResult> {
    const cacheVersion = await this.cacheService.getNamespaceVersion(CACHE_NAMESPACES.tasksList);
    const cacheKey = buildVersionedCacheKey(
      CACHE_NAMESPACES.tasksList,
      cacheVersion,
      buildCacheHash(query)
    );
    const cached = await this.cacheService.get<TaskListResult>(cacheKey);

    if (cached) {
      return cached;
    }

    const { items, total } = await this.taskRepository.listTasks(query);
    const result: TaskListResult = {
      items: items.map(mapTask),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        filters: {
          status: query.status ?? null,
          priority: query.priority ?? null,
          assigneeId: query.assigneeId ?? null,
          search: query.search ?? null,
          archived: query.archived
        }
      }
    };

    await this.cacheService.set(cacheKey, result, CACHE_TTL_SECONDS);

    return result;
  }

  async getTaskById(id: string): Promise<TaskDetailDto> {
    const task = await this.taskRepository.findByIdWithDetails(id);

    if (!task) {
      throw new NotFoundError(`Task ${id} was not found.`);
    }

    return mapTaskDetail(task);
  }

  async createTask(input: CreateTaskBody, actorId: string) {
    await this.ensureUserExists(actorId);
    await this.ensureAssigneeExists(input.assigneeId);

    const task = await this.taskRepository.createWithActivityLog(
      {
        title: input.title,
        description: input.description ?? null,
        status: input.status ?? "BACKLOG",
        priority: input.priority ?? "MEDIUM",
        category: input.category ?? null,
        dueDate: parseDueDate(input.dueDate),
        assigneeId: input.assigneeId ?? null
      },
      actorId
    );

    await this.cacheService.bumpNamespaceVersion(CACHE_NAMESPACES.tasksList);

    return mapTask(task);
  }

  async updateTask(id: string, input: UpdateTaskBody, actorId: string) {
    await this.ensureUserExists(actorId);

    const existingTask = await this.taskRepository.findById(id);

    if (!existingTask) {
      throw new NotFoundError(`Task ${id} was not found.`);
    }

    await this.ensureAssigneeExists(input.assigneeId);

    const updateData = {
      ...(input.title !== undefined && input.title !== existingTask.title ? { title: input.title } : {}),
      ...(input.description !== undefined && input.description !== existingTask.description
        ? { description: input.description }
        : {}),
      ...(input.status !== undefined && input.status !== existingTask.status ? { status: input.status } : {}),
      ...(input.priority !== undefined && input.priority !== existingTask.priority
        ? { priority: input.priority }
        : {}),
      ...(input.category !== undefined && input.category !== existingTask.category ? { category: input.category } : {}),
      ...(input.dueDate !== undefined &&
      parseDueDate(input.dueDate)?.toISOString() !== existingTask.dueDate?.toISOString()
        ? { dueDate: parseDueDate(input.dueDate) }
        : input.dueDate === null && existingTask.dueDate !== null
          ? { dueDate: null }
          : {}),
      ...(input.assigneeId !== undefined && input.assigneeId !== existingTask.assigneeId
        ? { assigneeId: input.assigneeId }
        : {})
    };

    const changedFields = Object.keys(updateData);

    if (changedFields.length === 0) {
      return mapTask(existingTask);
    }

    const activityLogs = this.buildActivityLogs(existingTask, input);
    const updatedTask = await this.taskRepository.updateWithActivityLogs(
      id,
      updateData,
      actorId,
      activityLogs
    );

    await this.cacheService.bumpNamespaceVersion(CACHE_NAMESPACES.tasksList);

    const taskDto = mapTask(updatedTask);
    this.socketGateway.emitTaskUpdated({
      taskId: id,
      task: taskDto,
      changedFields
    });

    return taskDto;
  }

  async archiveTask(id: string, actorId: string) {
    await this.ensureUserExists(actorId);

    const existingTask = await this.taskRepository.findById(id);

    if (!existingTask) {
      throw new NotFoundError(`Task ${id} was not found.`);
    }

    if (existingTask.archived) {
      return mapTask(existingTask);
    }

    const archivedTask = await this.taskRepository.archiveWithLog(id, actorId);
    await this.cacheService.bumpNamespaceVersion(CACHE_NAMESPACES.tasksList);

    const taskDto = mapTask(archivedTask);
    this.socketGateway.emitTaskUpdated({
      taskId: id,
      task: taskDto,
      changedFields: ["archived"]
    });

    return taskDto;
  }

  private async ensureUserExists(userId: string): Promise<void> {
    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new NotFoundError(`User ${userId} was not found.`);
    }
  }

  private async ensureAssigneeExists(assigneeId: string | null | undefined): Promise<void> {
    if (!assigneeId) {
      return;
    }

    await this.ensureUserExists(assigneeId);
  }

  private buildActivityLogs(
    existingTask: Awaited<ReturnType<TaskRepository["findById"]>> extends infer T ? Exclude<T, null> : never,
    input: UpdateTaskBody
  ): TaskActivityLogInput[] {
    const activityLogs: TaskActivityLogInput[] = [];

    if (input.status !== undefined && input.status !== existingTask.status) {
      activityLogs.push({
        action: "TASK_UPDATED",
        field: "status",
        oldValue: existingTask.status,
        newValue: input.status
      });
    }

    if (input.priority !== undefined && input.priority !== existingTask.priority) {
      activityLogs.push({
        action: "TASK_UPDATED",
        field: "priority",
        oldValue: existingTask.priority,
        newValue: input.priority
      });
    }

    if (input.assigneeId !== undefined && input.assigneeId !== existingTask.assigneeId) {
      activityLogs.push({
        action: "TASK_UPDATED",
        field: "assigneeId",
        oldValue: existingTask.assigneeId,
        newValue: input.assigneeId
      });
    }

    return activityLogs;
  }
}
