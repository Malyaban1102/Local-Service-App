const TokenUtils = require('../utils/tokenUtils');
const { AppError } = require('./errorHandler');
const redisClient = require('../config/redis');
const { USER_ROLES } = require('../config/constants');

const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      throw new AppError('Authentication token required', 401);
    }

    // Check if token is blacklisted
    const isBlacklisted = await redisClient.get(`blacklist:${token}`);
    if (isBlacklisted) {
      throw new AppError('Token is invalid', 401);
    }

    const decoded = TokenUtils.verifyAccessToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    next(new AppError(error.message || 'Authentication failed', 401));
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Unauthorized access', 403));
    }
    next();
  };
};

module.exports = { authenticate, authorize };