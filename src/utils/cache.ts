import { createHash } from "node:crypto";

export const CACHE_TTL_SECONDS = 60;

export const CACHE_NAMESPACES = {
  tasksList: "tasks:list",
  usersList: "users:list"
} as const;

export const buildVersionedCacheKey = (
  namespace: string,
  version: number,
  suffix: string
): string => `${namespace}:v${version}:${suffix}`;

export const buildCacheHash = (value: unknown): string => {
  return createHash("sha256").update(stableStringify(value)).digest("hex");
};

const stableStringify = (value: unknown): string => {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  const entries = Object.entries(value as Record<string, unknown>).sort(([left], [right]) =>
    left.localeCompare(right)
  );

  return `{${entries
    .map(([key, nestedValue]) => `${JSON.stringify(key)}:${stableStringify(nestedValue)}`)
    .join(",")}}`;
};
