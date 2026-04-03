import { logger } from "../src/config/logger";
import { prisma } from "../src/prisma/client";
import { seedDatabase } from "../src/prisma/seed-data";

const main = async (): Promise<void> => {
  const seeded = await seedDatabase(prisma);

  logger.info("Database seeded", {
    users: seeded.users.length,
    tasks: seeded.tasks.length
  });
};

main()
  .catch((error) => {
    logger.error("Seed failed", {
      error: error instanceof Error ? error.message : "Unknown error"
    });
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
