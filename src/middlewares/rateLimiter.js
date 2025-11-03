const rateLimit = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const redisClient = require('../config/redis');

const createRateLimiter = (windowMs, max) => {
  return rateLimit({
    store: new RedisStore({
      sendCommand: (...args) => redisClient.sendCommand(args),
      prefix: 'rl:',
    }),
    windowMs: windowMs || 15 * 60 * 1000, // 15 min
    max: max || 100,
    message: 'Too many requests, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
  });
};

module.exports = {
  generalLimiter: createRateLimiter(15 * 60 * 1000, 100),
  authLimiter: createRateLimiter(15 * 60 * 1000, 5),
  strictLimiter: createRateLimiter(15 * 60 * 1000, 10),
};
