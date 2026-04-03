export const TASK_STATUS_VALUES = ["BACKLOG", "IN_PROGRESS", "BLOCKED", "DONE"] as const;
export const TASK_PRIORITY_VALUES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export const TASK_SORT_BY_VALUES = ["createdAt", "dueDate", "priority"] as const;
export const TASK_SORT_ORDER_VALUES = ["asc", "desc"] as const;
export const ACTIVITY_ACTION_VALUES = ["TASK_CREATED", "TASK_UPDATED", "TASK_ARCHIVED"] as const;

export const PRIORITY_RANK: Record<(typeof TASK_PRIORITY_VALUES)[number], number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  URGENT: 4
};
