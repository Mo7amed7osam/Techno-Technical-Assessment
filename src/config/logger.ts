type LogLevel = "info" | "warn" | "error";

const log = (level: LogLevel, message: string, details?: unknown): void => {
  const payload = {
    level,
    message,
    ...(details === undefined ? {} : { details }),
    timestamp: new Date().toISOString()
  };

  if (level === "error") {
    console.error(JSON.stringify(payload));
    return;
  }

  console.log(JSON.stringify(payload));
};

export const logger = {
  info: (message: string, details?: unknown): void => log("info", message, details),
  warn: (message: string, details?: unknown): void => log("warn", message, details),
  error: (message: string, details?: unknown): void => log("error", message, details)
};
