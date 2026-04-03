import sanitizeHtml from "sanitize-html";

const sanitizeString = (value: string, key?: string): string => {
  const sanitizedValue = sanitizeHtml(value, {
    allowedTags: [],
    allowedAttributes: {}
  }).trim();

  if (key?.toLowerCase().includes("email")) {
    return sanitizedValue.toLowerCase();
  }

  return sanitizedValue;
};

export const sanitizeValue = (value: unknown, key?: string): unknown => {
  if (typeof value === "string") {
    return sanitizeString(value, key);
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, key));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([nestedKey, nestedValue]) => [
        nestedKey,
        sanitizeValue(nestedValue, nestedKey)
      ])
    );
  }

  return value;
};
