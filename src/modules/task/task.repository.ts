import {
  Prisma,
  type PrismaClient,
  type Task
} from "@prisma/client";

import type { ListTasksQuery } from "./task.schemas";
import type { ACTIVITY_ACTION_VALUES } from "./task.constants";

type ActivityActionValue = (typeof ACTIVITY_ACTION_VALUES)[number];

export interface TaskActivityLogInput {
  action: ActivityActionValue;
  field?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
}

export class TaskRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listTasks(query: ListTasksQuery): Promise<{ items: Task[]; total: number }> {
    const where = this.buildWhere(query);
    const total = await this.prisma.task.count({ where });
    const skip = (query.page - 1) * query.limit;

    if (query.sortBy === "priority") {
      const items = await this.listTasksSortedByPriority(query, skip);
      return { items, total };
    }

    const orderBy = this.buildOrderBy(query);
    const items = await this.prisma.task.findMany({
      where,
      skip,
      take: query.limit,
      orderBy
    });

    return { items, total };
  }

  async findById(id: string): Promise<Task | null> {
    return this.prisma.task.findUnique({
      where: { id }
    });
  }

  async findByIdWithDetails(id: string) {
    return this.prisma.task.findUnique({
      where: { id },
      include: {
        comments: {
          orderBy: {
            createdAt: "asc"
          }
        },
        activityLogs: {
          orderBy: {
            createdAt: "desc"
          }
        }
      }
    });
  }

  async createWithActivityLog(
    data: Prisma.TaskUncheckedCreateInput,
    actorId: string
  ): Promise<Task> {
    return this.prisma.$transaction(async (transaction) => {
      const task = await transaction.task.create({
        data
      });

      await transaction.activityLog.create({
        data: {
          taskId: task.id,
          userId: actorId,
          action: "TASK_CREATED"
        }
      });

      return task;
    });
  }

  async updateWithActivityLogs(
    taskId: string,
    data: Prisma.TaskUncheckedUpdateInput,
    actorId: string,
    activityLogs: TaskActivityLogInput[]
  ): Promise<Task> {
    return this.prisma.$transaction(async (transaction) => {
      const task = await transaction.task.update({
        where: { id: taskId },
        data
      });

      if (activityLogs.length > 0) {
        await transaction.activityLog.createMany({
          data: activityLogs.map((activityLog) => ({
            taskId,
            userId: actorId,
            action: activityLog.action,
            field: activityLog.field ?? null,
            oldValue: activityLog.oldValue ?? null,
            newValue: activityLog.newValue ?? null
          }))
        });
      }

      return task;
    });
  }

  async archiveWithLog(taskId: string, actorId: string): Promise<Task> {
    return this.prisma.$transaction(async (transaction) => {
      const task = await transaction.task.update({
        where: { id: taskId },
        data: {
          archived: true
        }
      });

      await transaction.activityLog.create({
        data: {
          taskId,
          userId: actorId,
          action: "TASK_ARCHIVED",
          field: "archived",
          oldValue: "false",
          newValue: "true"
        }
      });

      return task;
    });
  }

  private buildWhere(query: ListTasksQuery): Prisma.TaskWhereInput {
    return {
      archived: query.archived,
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.assigneeId ? { assigneeId: query.assigneeId } : {}),
      ...(query.search
        ? {
            OR: [
              {
                title: {
                  contains: query.search
                }
              },
              {
                description: {
                  contains: query.search
                }
              }
            ]
          }
        : {})
    };
  }

  private buildOrderBy(query: ListTasksQuery): Prisma.TaskOrderByWithRelationInput[] {
    if (query.sortBy === "dueDate") {
      return [{ dueDate: query.sortOrder }, { createdAt: "desc" }];
    }

    return [{ createdAt: query.sortOrder }];
  }

  private async listTasksSortedByPriority(query: ListTasksQuery, skip: number): Promise<Task[]> {
    const ids = await this.prisma.$queryRaw<Array<{ id: string }>>(this.buildPriorityQuery(query, skip));

    if (ids.length === 0) {
      return [];
    }

    const tasks = await this.prisma.task.findMany({
      where: {
        id: {
          in: ids.map((item) => item.id)
        }
      }
    });

    const tasksById = new Map(tasks.map((task) => [task.id, task]));

    return ids
      .map((item) => tasksById.get(item.id))
      .filter((task): task is Task => task !== undefined);
  }

  private buildPriorityQuery(query: ListTasksQuery, skip: number): Prisma.Sql {
    const conditions: Prisma.Sql[] = [Prisma.sql`"archived" = ${query.archived}`];

    if (query.status) {
      conditions.push(Prisma.sql`"status" = ${query.status}`);
    }

    if (query.priority) {
      conditions.push(Prisma.sql`"priority" = ${query.priority}`);
    }

    if (query.assigneeId) {
      conditions.push(Prisma.sql`"assigneeId" = ${query.assigneeId}`);
    }

    if (query.search) {
      const searchTerm = `%${query.search.toLowerCase()}%`;
      conditions.push(
        Prisma.sql`(LOWER("title") LIKE ${searchTerm} OR LOWER(COALESCE("description", '')) LIKE ${searchTerm})`
      );
    }

    const whereClause = Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`;
    const priorityDirection = query.sortOrder === "asc" ? Prisma.sql`ASC` : Prisma.sql`DESC`;

    return Prisma.sql`
      SELECT "id"
      FROM "Task"
      ${whereClause}
      ORDER BY CASE "priority"
        WHEN 'LOW' THEN 1
        WHEN 'MEDIUM' THEN 2
        WHEN 'HIGH' THEN 3
        WHEN 'URGENT' THEN 4
      END ${priorityDirection},
      "createdAt" DESC
      LIMIT ${query.limit}
      OFFSET ${skip}
    `;
  }
}
