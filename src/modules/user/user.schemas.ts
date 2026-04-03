import { z } from "zod";

export const userDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email()
});
