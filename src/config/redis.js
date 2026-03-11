import { Redis } from "@upstash/redis";
import dotenv from "dotenv";

dotenv.config();

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN
});

export const setCache = async (key, data, ttl) => {
  await redis.set(key, data, { ex: ttl });
};

export const getCache = async (key) => {
  const data = await redis.get(key);
  return data || null;
};

export const clearCache = async (key) => {
  await redis.del(key);
};