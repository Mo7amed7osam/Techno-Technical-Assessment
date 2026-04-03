import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

import { entityIdParamSchema } from "../../utils/requestSchemas";
import {
  createErrorEnvelopeSchema,
  createSuccessEnvelopeSchema,
  validationErrorDetailSchema
} from "../../utils/openapi";
import {
  activityLogDtoSchema,
  commentDtoSchema,
  createCommentBodySchema,
  createTaskBodySchema,
  listTasksQuerySchema,
  taskDetailDtoSchema,
  taskDtoSchema,
  taskListMetaSchema,
  updateTaskBodySchema
} from "./task.schemas";

const actorHeaderDocSchema = z.object({
  "x-user-id": z.string().cuid().describe("Acting user id")
});

const validationErrorResponse = {
  description: "Validation error.",
  content: {
    "application/json": {
      schema: createErrorEnvelopeSchema(z.array(validationErrorDetailSchema))
    }
  }
};

const notFoundResponse = {
  description: "Referenced resource was not found.",
  content: {
    "application/json": {
      schema: createErrorEnvelopeSchema()
    }
  }
};

export const registerTaskPaths = (registry: OpenAPIRegistry): void => {
  registry.register("Task", taskDtoSchema);
  registry.register("TaskDetail", taskDetailDtoSchema);
  registry.register("Comment", commentDtoSchema);
  registry.register("ActivityLog", activityLogDtoSchema);
  registry.register("TaskListMeta", taskListMetaSchema);

  registry.registerPath({
    method: "get",
    path: "/tasks",
    summary: "List tasks",
    request: {
      query: listTasksQuerySchema
    },
    responses: {
      200: {
        description: "Tasks fetched successfully.",
        content: {
          "application/json": {
            schema: createSuccessEnvelopeSchema(z.array(taskDtoSchema), taskListMetaSchema)
          }
        }
      },
      422: validationErrorResponse
    }
  });

  registry.registerPath({
    method: "get",
    path: "/tasks/{id}",
    summary: "Get task details",
    request: {
      params: entityIdParamSchema
    },
    responses: {
      200: {
        description: "Task fetched successfully.",
        content: {
          "application/json": {
            schema: createSuccessEnvelopeSchema(taskDetailDtoSchema, z.null())
          }
        }
      },
      404: {
        description: "Task not found.",
        content: {
          "application/json": {
            schema: createErrorEnvelopeSchema()
          }
        }
      }
    }
  });

  registry.registerPath({
    method: "post",
    path: "/tasks",
    summary: "Create a task",
    request: {
      headers: actorHeaderDocSchema,
      body: {
        content: {
          "application/json": {
            schema: createTaskBodySchema
          }
        }
      }
    },
    responses: {
      201: {
        description: "Task created successfully.",
        content: {
          "application/json": {
            schema: createSuccessEnvelopeSchema(taskDtoSchema, z.null())
          }
        }
      },
      404: notFoundResponse,
      422: validationErrorResponse
    }
  });

  registry.registerPath({
    method: "patch",
    path: "/tasks/{id}",
    summary: "Update a task",
    request: {
      headers: actorHeaderDocSchema,
      params: entityIdParamSchema,
      body: {
        content: {
          "application/json": {
            schema: updateTaskBodySchema
          }
        }
      }
    },
    responses: {
      200: {
        description: "Task updated successfully.",
        content: {
          "application/json": {
            schema: createSuccessEnvelopeSchema(taskDtoSchema, z.null())
          }
        }
      },
      404: notFoundResponse,
      422: validationErrorResponse
    }
  });

  registry.registerPath({
    method: "post",
    path: "/tasks/{id}/comments",
    summary: "Add a task comment",
    request: {
      headers: actorHeaderDocSchema,
      params: entityIdParamSchema,
      body: {
        content: {
          "application/json": {
            schema: createCommentBodySchema
          }
        }
      }
    },
    responses: {
      201: {
        description: "Comment added successfully.",
        content: {
          "application/json": {
            schema: createSuccessEnvelopeSchema(commentDtoSchema, z.null())
          }
        }
      },
      404: notFoundResponse,
      422: validationErrorResponse
    }
  });

  registry.registerPath({
    method: "patch",
    path: "/tasks/{id}/archive",
    summary: "Archive a task",
    request: {
      headers: actorHeaderDocSchema,
      params: entityIdParamSchema
    },
    responses: {
      200: {
        description: "Task archived successfully.",
        content: {
          "application/json": {
            schema: createSuccessEnvelopeSchema(taskDtoSchema, z.null())
          }
        }
      },
      404: notFoundResponse,
      422: validationErrorResponse
    }
  });
};
