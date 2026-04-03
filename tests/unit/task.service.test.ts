import { beforeEach, describe, expect, it, vi } from "vitest";

import { NotFoundError } from "../../src/utils/errors";
import { TaskService } from "../../src/modules/task/task.service";

const createTaskRecord = (overrides: Record<string, unknown> = {}) => ({
  id: "cm123task",
  title: "Initial task",
  description: "Initial description",
  status: "BACKLOG",
  priority: "LOW",
  category: "Backend",
  dueDate: new Date("2026-04-10T12:00:00.000Z"),
  assigneeId: "cm123assignee",
  archived: false,
  createdAt: new Date("2026-04-01T12:00:00.000Z"),
  updatedAt: new Date("2026-04-01T12:00:00.000Z"),
  ...overrides
});

describe("TaskService", () => {
  const taskRepository = {
    listTasks: vi.fn(),
    findById: vi.fn(),
    findByIdWithDetails: vi.fn(),
    createWithActivityLog: vi.fn(),
    updateWithActivityLogs: vi.fn(),
    archiveWithLog: vi.fn()
  };

  const userRepository = {
    findById: vi.fn()
  };

  const cacheService = {
    getNamespaceVersion: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
    bumpNamespaceVersion: vi.fn()
  };

  const socketGateway = {
    emitTaskUpdated: vi.fn(),
    emitCommentAdded: vi.fn()
  };

  let taskService: TaskService;

  beforeEach(() => {
    vi.clearAllMocks();
    taskService = new TaskService(
      taskRepository as never,
      userRepository as never,
      cacheService as never,
      socketGateway as never
    );
  });

  it("rejects task creation when the assignee does not exist", async () => {
    userRepository.findById
      .mockResolvedValueOnce({ id: "cm123actor" })
      .mockResolvedValueOnce(null);

    await expect(
      taskService.createTask(
        {
          title: "Create task",
          assigneeId: "cm123missing"
        },
        "cm123actor"
      )
    ).rejects.toBeInstanceOf(NotFoundError);

    expect(taskRepository.createWithActivityLog).not.toHaveBeenCalled();
  });

  it("creates activity logs, invalidates cache, and emits a websocket event on tracked updates", async () => {
    const existingTask = createTaskRecord();
    const updatedTask = createTaskRecord({
      status: "IN_PROGRESS",
      priority: "URGENT",
      assigneeId: "cm123newassignee",
      updatedAt: new Date("2026-04-02T12:00:00.000Z")
    });

    userRepository.findById
      .mockResolvedValueOnce({ id: "cm123actor" })
      .mockResolvedValueOnce({ id: "cm123newassignee" });
    taskRepository.findById.mockResolvedValue(existingTask);
    taskRepository.updateWithActivityLogs.mockResolvedValue(updatedTask);

    await taskService.updateTask(
      existingTask.id,
      {
        status: "IN_PROGRESS",
        priority: "URGENT",
        assigneeId: "cm123newassignee"
      },
      "cm123actor"
    );

    expect(taskRepository.updateWithActivityLogs).toHaveBeenCalledWith(
      existingTask.id,
      expect.objectContaining({
        status: "IN_PROGRESS",
        priority: "URGENT",
        assigneeId: "cm123newassignee"
      }),
      "cm123actor",
      [
        {
          action: "TASK_UPDATED",
          field: "status",
          oldValue: "BACKLOG",
          newValue: "IN_PROGRESS"
        },
        {
          action: "TASK_UPDATED",
          field: "priority",
          oldValue: "LOW",
          newValue: "URGENT"
        },
        {
          action: "TASK_UPDATED",
          field: "assigneeId",
          oldValue: "cm123assignee",
          newValue: "cm123newassignee"
        }
      ]
    );
    expect(cacheService.bumpNamespaceVersion).toHaveBeenCalledWith("tasks:list");
    expect(socketGateway.emitTaskUpdated).toHaveBeenCalledWith(
      expect.objectContaining({
        taskId: existingTask.id,
        changedFields: ["status", "priority", "assigneeId"]
      })
    );
  });

  it("treats archiving an already archived task as idempotent", async () => {
    const archivedTask = createTaskRecord({
      archived: true
    });

    userRepository.findById.mockResolvedValue({ id: "cm123actor" });
    taskRepository.findById.mockResolvedValue(archivedTask);

    const result = await taskService.archiveTask(archivedTask.id, "cm123actor");

    expect(taskRepository.archiveWithLog).not.toHaveBeenCalled();
    expect(cacheService.bumpNamespaceVersion).not.toHaveBeenCalled();
    expect(socketGateway.emitTaskUpdated).not.toHaveBeenCalled();
    expect(result.archived).toBe(true);
  });
});
