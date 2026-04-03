import rateLimit from "express-rate-limit";

import { env } from "./env";
import { errorResponse } from "../utils/apiResponse";

export const createGlobalRateLimiter = () =>
  rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json(
        errorResponse("RATE_LIMIT_EXCEEDED", "Too many requests. Please try again later.")
      );
    }
  });
