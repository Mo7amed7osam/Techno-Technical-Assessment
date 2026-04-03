import type { PrismaClient } from "@prisma/client";

export interface SeededDatabase {
  users: Awaited<ReturnType<PrismaClient["user"]["findMany"]>>;
  tasks: Awaited<ReturnType<PrismaClient["task"]["findMany"]>>;
}

export const clearDatabase = async (prisma: PrismaClient): Promise<void> => {
  await prisma.activityLog.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();
};

export const seedDatabase = async (prisma: PrismaClient): Promise<SeededDatabase> => {
  await clearDatabase(prisma);

  const [alice, bob, carol, dave] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Alice Johnson",
        email: "alice@engtasks.dev"
      }
    }),
    prisma.user.create({
      data: {
        name: "Bob Smith",
        email: "bob@engtasks.dev"
      }
    }),
    prisma.user.create({
      data: {
        name: "Carol Lee",
        email: "carol@engtasks.dev"
      }
    }),
    prisma.user.create({
      data: {
        name: "Dave Brown",
        email: "dave@engtasks.dev"
      }
    })
  ]);

  const taskDefinitions = [
    {
      title: "Refine onboarding flow",
      description: "Review the first-run experience and close UX gaps.",
      status: "BACKLOG",
      priority: "LOW",
      category: "Product",
      dueDate: new Date("2026-04-12T10:00:00.000Z"),
      assigneeId: alice.id,
      archived: false
    },
    {
      title: "Ship websocket updates",
      description: "Emit realtime task updates to the dashboard.",
      status: "IN_PROGRESS",
      priority: "HIGH",
      category: "Backend",
      dueDate: new Date("2026-04-08T15:30:00.000Z"),
      assigneeId: bob.id,
      archived: false
    },
    {
      title: "Resolve Redis failover issue",
      description: "Investigate intermittent cache reconnect failures.",
      status: "BLOCKED",
      priority: "URGENT",
      category: "Infrastructure",
      dueDate: new Date("2026-04-05T09:00:00.000Z"),
      assigneeId: carol.id,
      archived: false
    },
    {
      title: "Document deployment checklist",
      description: "Finalize the production release checklist for API deploys.",
      status: "DONE",
      priority: "MEDIUM",
      category: "Documentation",
      dueDate: new Date("2026-04-02T18:00:00.000Z"),
      assigneeId: dave.id,
      archived: false
    },
    {
      title: "Archive obsolete QA tickets",
      description: "Clean out stale QA tasks from the previous milestone.",
      status: "DONE",
      priority: "LOW",
      category: "Maintenance",
      dueDate: null,
      assigneeId: null,
      archived: true
    }
  ] as const;

  const tasks: Awaited<ReturnType<PrismaClient["task"]["findMany"]>> = [];

  for (const taskDefinition of taskDefinitions) {
    const task = await prisma.task.create({
      data: taskDefinition
    });

    tasks.push(task);
  }

  const [backlogTask, realtimeTask, blockedTask, doneTask, archivedTask] = tasks;

  if (!backlogTask || !realtimeTask || !blockedTask || !doneTask || !archivedTask) {
    throw new Error("Seed task creation failed.");
  }

  await Promise.all([
    prisma.comment.create({
      data: {
        taskId: realtimeTask.id,
        authorId: alice.id,
        message: "Socket namespace is ready. We still need client event tests."
      }
    }),
    prisma.comment.create({
      data: {
        taskId: blockedTask.id,
        authorId: bob.id,
        message: "Waiting on infra to confirm the Redis failover policy."
      }
    }),
    prisma.comment.create({
      data: {
        taskId: doneTask.id,
        authorId: carol.id,
        message: "Checklist draft is approved. Ready to publish."
      }
    })
  ]);

  await prisma.activityLog.createMany({
    data: [
      {
        taskId: backlogTask.id,
        userId: alice.id,
        action: "TASK_CREATED"
      },
      {
        taskId: realtimeTask.id,
        userId: bob.id,
        action: "TASK_CREATED"
      },
      {
        taskId: realtimeTask.id,
        userId: bob.id,
        action: "TASK_UPDATED",
        field: "status",
        oldValue: "BACKLOG",
        newValue: "IN_PROGRESS"
      },
      {
        taskId: blockedTask.id,
        userId: carol.id,
        action: "TASK_CREATED"
      },
      {
        taskId: blockedTask.id,
        userId: carol.id,
        action: "TASK_UPDATED",
        field: "priority",
        oldValue: "HIGH",
        newValue: "URGENT"
      },
      {
        taskId: doneTask.id,
        userId: dave.id,
        action: "TASK_CREATED"
      },
      {
        taskId: archivedTask.id,
        userId: dave.id,
        action: "TASK_CREATED"
      },
      {
        taskId: archivedTask.id,
        userId: dave.id,
        action: "TASK_ARCHIVED",
        field: "archived",
        oldValue: "false",
        newValue: "true"
      }
    ]
  });

  return {
    users: [alice, bob, carol, dave],
    tasks
  };
};
