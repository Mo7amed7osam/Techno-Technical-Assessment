import { Router } from "express";

import { asyncHandler } from "../../utils/asyncHandler";
import type { UserController } from "./user.controller";

export const createUserRouter = (userController: UserController) => {
  const router = Router();

  router.get("/", asyncHandler(userController.listUsers));

  return router;
};
