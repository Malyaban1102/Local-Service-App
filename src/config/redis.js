const { createClient } = require('redis');
const { logger } = require('../utils/logger');

const redisClient = createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
  },
  password: process.env.REDIS_PASSWORD || undefined,
});

redisClient.on('connect', () => logger.info('✅ Redis connected successfully'));
redisClient.on('error', (err) => logger.error('❌ Redis Client Error:', err));

(async () => {
  try {
    await redisClient.connect();
  } catch (err) {
    logger.error('🚫 Failed to connect to Redis:', err);
  }
})();

module.exports = redisClient;
