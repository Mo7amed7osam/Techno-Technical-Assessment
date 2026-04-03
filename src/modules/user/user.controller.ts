import type { Request, Response } from "express";

import { successResponse } from "../../utils/apiResponse";
import type { UserService } from "./user.service";

export class UserController {
  constructor(private readonly userService: UserService) {}

  listUsers = async (_request: Request, response: Response): Promise<void> => {
    const users = await this.userService.listUsers();

    response.status(200).json(successResponse(users));
  };
}
