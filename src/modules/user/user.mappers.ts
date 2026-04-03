import type { User } from "@prisma/client";

import type { UserDto } from "./user.types";

export const mapUser = (user: User): UserDto => ({
  id: user.id,
  name: user.name,
  email: user.email
});
