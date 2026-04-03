import { createClient } from "redis";

import { env } from "./env";
import { logger } from "./logger";

const DEFAULT_NAMESPACE_VERSION = 1;

export class CacheService {
  private client?: ReturnType<typeof createClient>;

  private enabled = false;

  async connect(): Promise<void> {
    if (!env.REDIS_URL) {
      logger.warn("Redis URL not configured. Cache disabled.");
      return;
    }

    const client = createClient({ url: env.REDIS_URL });

    client.on("error", (error) => {
      logger.warn("Redis client error", { error: error.message });
    });

    try {
      await client.connect();
      this.client = client;
      this.enabled = true;
      logger.info("Redis connected");
    } catch (error) {
      logger.warn("Redis unavailable. Continuing without cache.", {
        error: error instanceof Error ? error.message : "Unknown error"
      });

      if (client.isOpen) {
        await client.quit();
      }
    }
  }

  isEnabled(): boolean {
    return this.enabled && Boolean(this.client);
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.client || !this.enabled) {
      return null;
    }

    const value = await this.client.get(key);

    if (!value) {
      return null;
    }

    return JSON.parse(value) as T;
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    if (!this.client || !this.enabled) {
      return;
    }

    await this.client.set(key, JSON.stringify(value), {
      EX: ttlSeconds
    });
  }

  async getNamespaceVersion(namespace: string): Promise<number> {
    if (!this.client || !this.enabled) {
      return DEFAULT_NAMESPACE_VERSION;
    }

    const versionKey = this.getNamespaceVersionKey(namespace);
    const existingVersion = await this.client.get(versionKey);

    if (existingVersion) {
      return Number(existingVersion);
    }

    await this.client.set(versionKey, String(DEFAULT_NAMESPACE_VERSION), {
      NX: true
    });

    return DEFAULT_NAMESPACE_VERSION;
  }

  async bumpNamespaceVersion(namespace: string): Promise<void> {
    if (!this.client || !this.enabled) {
      return;
    }

    const versionKey = this.getNamespaceVersionKey(namespace);
    const existingVersion = await this.client.get(versionKey);

    if (!existingVersion) {
      await this.client.set(versionKey, String(DEFAULT_NAMESPACE_VERSION + 1));
      return;
    }

    await this.client.incr(versionKey);
  }

  async disconnect(): Promise<void> {
    if (!this.client || !this.client.isOpen) {
      return;
    }

    await this.client.quit();
  }

  private getNamespaceVersionKey(namespace: string): string {
    return `${namespace}:version`;
  }
}
