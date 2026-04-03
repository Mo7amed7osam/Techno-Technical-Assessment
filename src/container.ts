import type { PrismaClient } from "@prisma/client";

import { CacheService } from "./config/redis";
import { CommentController } from "./modules/comment/comment.controller";
import { CommentRepository } from "./modules/comment/comment.repository";
import { CommentService } from "./modules/comment/comment.service";
import { TaskController } from "./modules/task/task.controller";
import { TaskRepository } from "./modules/task/task.repository";
import { TaskService } from "./modules/task/task.service";
import { UserController } from "./modules/user/user.controller";
import { UserRepository } from "./modules/user/user.repository";
import { UserService } from "./modules/user/user.service";
import { SocketGateway } from "./websocket/socket";

export interface ApplicationControllers {
  taskController: TaskController;
  commentController: CommentController;
  userController: UserController;
}

export const buildApplicationControllers = (
  prisma: PrismaClient,
  cacheService: CacheService,
  socketGateway: SocketGateway
): ApplicationControllers => {
  const userRepository = new UserRepository(prisma);
  const taskRepository = new TaskRepository(prisma);
  const commentRepository = new CommentRepository(prisma);

  const taskService = new TaskService(taskRepository, userRepository, cacheService, socketGateway);
  const commentService = new CommentService(
    commentRepository,
    taskRepository,
    userRepository,
    cacheService,
    socketGateway
  );
  const userService = new UserService(userRepository, cacheService);

  return {
    taskController: new TaskController(taskService),
    commentController: new CommentController(commentService),
    userController: new UserController(userService)
  };
};
