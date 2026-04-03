import type { NextFunction, Request, Response } from "express";

import { logger } from "../config/logger";
import { errorResponse } from "../utils/apiResponse";
import { AppError } from "../utils/errors";

export const errorHandler = (
  error: unknown,
  _request: Request,
  response: Response,
  _next: NextFunction
): void => {
  if (error instanceof AppError) {
    response
      .status(error.statusCode)
      .json(errorResponse(error.code, error.message, error.details));
    return;
  }

  logger.error("Unhandled error", {
    error: error instanceof Error ? error.message : "Unknown error"
  });

  response
    .status(500)
    .json(errorResponse("INTERNAL_SERVER_ERROR", "An unexpected error occurred."));
};
