import type { ListTasksQuery } from "./task.schemas";
import type { ACTIVITY_ACTION_VALUES } from "./task.constants";

type ActivityActionValue = (typeof ACTIVITY_ACTION_VALUES)[number];

export interface TaskDto {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  category: string | null;
  dueDate: string | null;
  assigneeId: string | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommentDto {
  id: string;
  taskId: string;
  authorId: string;
  message: string;
  createdAt: string;
}

export interface ActivityLogDto {
  id: string;
  taskId: string;
  userId: string;
  action: ActivityActionValue;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface TaskDetailDto extends TaskDto {
  comments: CommentDto[];
  activityLogs: ActivityLogDto[];
}

export interface TaskListResult {
  items: TaskDto[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    sortBy: ListTasksQuery["sortBy"];
    sortOrder: ListTasksQuery["sortOrder"];
    filters: {
      status: ListTasksQuery["status"] | null;
      priority: ListTasksQuery["priority"] | null;
      assigneeId: string | null;
      search: string | null;
      archived: boolean;
    };
  };
}
