import type { PrismaClient } from "@prisma/client";

export class CommentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createComment(taskId: string, authorId: string, message: string) {
    return this.prisma.comment.create({
      data: {
        taskId,
        authorId,
        message
      }
    });
  }
}
