import { z } from "zod";

export const actorHeaderSchema = z
  .object({
    "x-user-id": z.string().cuid()
  })
  .passthrough();

export const entityIdParamSchema = z.object({
  id: z.string().cuid()
});
