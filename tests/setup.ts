import { afterAll } from "vitest";

import { prisma } from "../src/prisma/client";

delete process.env.REDIS_URL;

afterAll(async () => {
  await prisma.$disconnect();
});
