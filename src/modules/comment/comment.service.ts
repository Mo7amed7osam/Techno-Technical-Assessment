import { CacheService } from "../../config/redis";
import { CACHE_NAMESPACES } from "../../utils/cache";
import { NotFoundError } from "../../utils/errors";
import { SocketGateway } from "../../websocket/socket";
import { mapComment } from "../task/task.mappers";
import type { CreateCommentBody } from "../task/task.schemas";
import { TaskRepository } from "../task/task.repository";
import { UserRepository } from "../user/user.repository";
import { CommentRepository } from "./comment.repository";

export class CommentService {
  constructor(
    private readonly commentRepository: CommentRepository,
    private readonly taskRepository: TaskRepository,
    private readonly userRepository: UserRepository,
    private readonly cacheService: CacheService,
    private readonly socketGateway: SocketGateway
  ) {}

  async createComment(taskId: string, input: CreateCommentBody, actorId: string) {
    const task = await this.taskRepository.findById(taskId);

    if (!task) {
      throw new NotFoundError(`Task ${taskId} was not found.`);
    }

    const user = await this.userRepository.findById(actorId);

    if (!user) {
      throw new NotFoundError(`User ${actorId} was not found.`);
    }

    const comment = await this.commentRepository.createComment(taskId, actorId, input.message);
    await this.cacheService.bumpNamespaceVersion(CACHE_NAMESPACES.tasksList);

    const commentDto = mapComment(comment);
    this.socketGateway.emitCommentAdded({
      taskId,
      comment: commentDto
    });

    return commentDto;
  }
}
