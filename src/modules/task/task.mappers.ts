import type {
  ActivityLog,
  Comment,
  Prisma,
  Task
} from "@prisma/client";

import type {
  ActivityLogDto,
  CommentDto,
  TaskDetailDto,
  TaskDto
} from "./task.types";

type TaskWithRelations = Prisma.TaskGetPayload<{
  include: {
    comments: true;
    activityLogs: true;
  };
}>;

export const mapTask = (task: Task): TaskDto => ({
  id: task.id,
  title: task.title,
  description: task.description,
  status: task.status,
  priority: task.priority,
  category: task.category,
  dueDate: task.dueDate ? task.dueDate.toISOString() : null,
  assigneeId: task.assigneeId,
  archived: task.archived,
  createdAt: task.createdAt.toISOString(),
  updatedAt: task.updatedAt.toISOString()
});

export const mapComment = (comment: Comment): CommentDto => ({
  id: comment.id,
  taskId: comment.taskId,
  authorId: comment.authorId,
  message: comment.message,
  createdAt: comment.createdAt.toISOString()
});

export const mapActivityLog = (activityLog: ActivityLog): ActivityLogDto => ({
  id: activityLog.id,
  taskId: activityLog.taskId,
  userId: activityLog.userId,
  action: activityLog.action as ActivityLogDto["action"],
  field: activityLog.field,
  oldValue: activityLog.oldValue,
  newValue: activityLog.newValue,
  createdAt: activityLog.createdAt.toISOString()
});

export const mapTaskDetail = (task: TaskWithRelations): TaskDetailDto => ({
  ...mapTask(task),
  comments: task.comments.map(mapComment),
  activityLogs: task.activityLogs.map(mapActivityLog)
});
