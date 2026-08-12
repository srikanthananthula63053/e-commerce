import IORedis from 'ioredis';
import { env } from './env';

// BullMQ requires this exact setting on connections it manages.
export const redisConnection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });
