import type { Server as HttpServer } from "node:http";

import { Server as SocketIoServer } from "socket.io";

export interface TaskUpdatedEventPayload {
  taskId: string;
  task: unknown;
  changedFields: string[];
}

export interface CommentAddedEventPayload {
  taskId: string;
  comment: unknown;
}

export class SocketGateway {
  private io?: SocketIoServer;

  attach(httpServer: HttpServer): void {
    this.io = new SocketIoServer(httpServer, {
      cors: {
        origin: "*"
      }
    });
  }

  emitTaskUpdated(payload: TaskUpdatedEventPayload): void {
    this.io?.emit("taskUpdated", payload);
  }

  emitCommentAdded(payload: CommentAddedEventPayload): void {
    this.io?.emit("commentAdded", payload);
  }
}
