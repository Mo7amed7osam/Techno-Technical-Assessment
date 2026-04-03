import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

import { createSuccessEnvelopeSchema } from "../../utils/openapi";
import { userDtoSchema } from "./user.schemas";

export const registerUserPaths = (registry: OpenAPIRegistry): void => {
  registry.register("User", userDtoSchema);

  registry.registerPath({
    method: "get",
    path: "/users",
    summary: "List users",
    responses: {
      200: {
        description: "Users fetched successfully.",
        content: {
          "application/json": {
            schema: createSuccessEnvelopeSchema(z.array(userDtoSchema), z.null())
          }
        }
      }
    }
  });
};
