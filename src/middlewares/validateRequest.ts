import type { NextFunction, Request, Response } from "express";
import { ZodError, type ZodTypeAny } from "zod";

import { ValidationError } from "../utils/errors";

interface RequestSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
  headers?: ZodTypeAny;
}

const formatZodError = (error: ZodError): Array<{ field: string; message: string }> => {
  return error.issues.map((issue) => ({
    field: issue.path.join(".") || "request",
    message: issue.message
  }));
};

export const validateRequest =
  (schemas: RequestSchemas) =>
  (request: Request, _response: Response, next: NextFunction): void => {
    try {
      if (schemas.headers) {
        request.headers = schemas.headers.parse(request.headers) as Request["headers"];
      }

      if (schemas.params) {
        request.params = schemas.params.parse(request.params) as Request["params"];
      }

      if (schemas.query) {
        request.query = schemas.query.parse(request.query) as Request["query"];
      }

      if (schemas.body) {
        request.body = schemas.body.parse(request.body) as Request["body"];
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ValidationError("Validation failed.", formatZodError(error)));
        return;
      }

      next(error);
    }
  };
