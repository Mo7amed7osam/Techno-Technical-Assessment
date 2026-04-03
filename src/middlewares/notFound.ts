import type { Request, Response } from "express";

import { errorResponse } from "../utils/apiResponse";

export const notFoundHandler = (_request: Request, response: Response): void => {
  response.status(404).json(errorResponse("NOT_FOUND", "Resource not found."));
};
