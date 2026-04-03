import { z } from "zod";

import {
  ACTIVITY_ACTION_VALUES,
  TASK_PRIORITY_VALUES,
  TASK_SORT_BY_VALUES,
  TASK_SORT_ORDER_VALUES,
  TASK_STATUS_VALUES
} from "./task.constants";

const nullableOptionalString = z.string().max(2_000).nullable().optional();

const booleanFromQuery = z.preprocess((value) => {
  if (value === undefined) {
    return false;
  }

  if (value === "true" || value === true) {
    return true;
  }

  if (value === "false" || value === false) {
    return false;
  }

  return value;
}, z.boolean());

const nullableDateString = z
  .string()
  .datetime({ offset: true })
  .nullable()
  .optional();

export const createTaskBodySchema = z.object({
  title: z.string().min(1).max(120),
  description: nullableOptionalString,
  status: z.enum(TASK_STATUS_VALUES).optional(),
  priority: z.enum(TASK_PRIORITY_VALUES).optional(),
  category: z.string().max(100).nullable().optional(),
  dueDate: nullableDateString,
  assigneeId: z.string().cuid().nullable().optional()
});

export const updateTaskBodySchema = createTaskBodySchema
  .omit({ title: true })
  .extend({
    title: z.string().min(1).max(120).optional()
  })
  .partial()
  .refine((payload) => Object.keys(payload).length > 0, {
    message: "At least one field must be provided."
  });

export const createCommentBodySchema = z.object({
  message: z.string().min(1).max(2_000)
});

export const listTasksQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(TASK_STATUS_VALUES).optional(),
  priority: z.enum(TASK_PRIORITY_VALUES).optional(),
  assigneeId: z.string().cuid().optional(),
  search: z.string().min(1).max(200).optional(),
  archived: booleanFromQuery.default(false),
  sortBy: z.enum(TASK_SORT_BY_VALUES).default("createdAt"),
  sortOrder: z.enum(TASK_SORT_ORDER_VALUES).default("desc")
});

export type CreateTaskBody = z.infer<typeof createTaskBodySchema>;
export type UpdateTaskBody = z.infer<typeof updateTaskBodySchema>;
export type CreateCommentBody = z.infer<typeof createCommentBodySchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;

export const userDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email()
});

export const commentDtoSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  authorId: z.string(),
  message: z.string(),
  createdAt: z.string().datetime({ offset: true })
});

export const activityLogDtoSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  userId: z.string(),
  action: z.enum(ACTIVITY_ACTION_VALUES),
  field: z.string().nullable(),
  oldValue: z.string().nullable(),
  newValue: z.string().nullable(),
  createdAt: z.string().datetime({ offset: true })
});

export const taskDtoSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  status: z.enum(TASK_STATUS_VALUES),
  priority: z.enum(TASK_PRIORITY_VALUES),
  category: z.string().nullable(),
  dueDate: z.string().datetime({ offset: true }).nullable(),
  assigneeId: z.string().nullable(),
  archived: z.boolean(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true })
});

export const taskDetailDtoSchema = taskDtoSchema.extend({
  comments: z.array(commentDtoSchema),
  activityLogs: z.array(activityLogDtoSchema)
});

export const taskListMetaSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  sortBy: z.enum(TASK_SORT_BY_VALUES),
  sortOrder: z.enum(TASK_SORT_ORDER_VALUES),
  filters: z.object({
    status: z.enum(TASK_STATUS_VALUES).nullable(),
    priority: z.enum(TASK_PRIORITY_VALUES).nullable(),
    assigneeId: z.string().nullable(),
    search: z.string().nullable(),
    archived: z.boolean()
  })
});
