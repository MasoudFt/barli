
import "server-only";
import { createClient } from "redis";

type RedisClient = ReturnType<typeof createClient>;

const globalForRedis = globalThis as typeof globalThis & {
  redisClient?: RedisClient;
  redisConnectPromise?: Promise<RedisClient>;
};

export async function getRedisClient(): Promise<RedisClient> {
  const url = process.env.REDIS_URL?.trim();

  if (!url) {
    throw new Error("REDIS_URL مشخص نشده است");
  }

  let client = globalForRedis.redisClient;

  if (!client) {
    client = createClient({ url });

    client.on("error", (error) => {
      console.error("Redis connection error:", error);
    });

    globalForRedis.redisClient = client;
  }

  if (!client.isOpen) {
    if (!globalForRedis.redisConnectPromise) {
      globalForRedis.redisConnectPromise = client.connect().then(
        () => client,
        (error) => {
          globalForRedis.redisConnectPromise = undefined;
          throw error;
        },
      );
    }

    await globalForRedis.redisConnectPromise;
  }

  return client;
}
