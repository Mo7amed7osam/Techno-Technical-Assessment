import type { NextFunction, Request, Response } from "express";

import { sanitizeValue } from "../utils/sanitize";

export const sanitizeRequest = (request: Request, _response: Response, next: NextFunction): void => {
  request.body = sanitizeValue(request.body) as Request["body"];
  request.query = sanitizeValue(request.query) as Request["query"];
  request.params = sanitizeValue(request.params) as Request["params"];
  next();
};
