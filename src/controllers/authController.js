const User = require('../models/User');
const TokenUtils = require('../utils/tokenUtils');
const { AppError } = require('../middlewares/errorHandler');
const redisClient = require('../config/redis');

class AuthController {
  static async register(req, res, next) {
    try {
      const { email, password, name, phone, role } = req.body;

      // Check if user exists
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        throw new AppError('Email already registered', 409);
      }

      // Create user
      const userId = await User.create({ email, password, name, phone, role });

      // Generate tokens
      const accessToken = TokenUtils.generateAccessToken({ id: userId, role });
      const refreshToken = TokenUtils.generateRefreshToken({ id: userId, role });

      // Store refresh token in Redis
      await redisClient.setEx(`refresh:${userId}`, 30 * 24 * 60 * 60, refreshToken);

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: { userId, accessToken, refreshToken }
      });
    } catch (error) {
      next(error);
    }
  }

  static async login(req, res, next) {
    try {
      const { email, password } = req.body;

      // Find user
      const user = await User.findByEmail(email);
      if (!user) {
        throw new AppError('Invalid credentials', 401);
      }

      // Verify password
      const isValidPassword = await User.verifyPassword(password, user.password);
      if (!isValidPassword) {
        throw new AppError('Invalid credentials', 401);
      }

      // Update last login
      await User.updateLastLogin(user.id);

      // Generate tokens
      const accessToken = TokenUtils.generateAccessToken({ 
        id: user.id, 
        role: user.role 
      });
      const refreshToken = TokenUtils.generateRefreshToken({ 
        id: user.id, 
        role: user.role 
      });

      // Store refresh token
      await redisClient.setEx(`refresh:${user.id}`, 30 * 24 * 60 * 60, refreshToken);

      res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role
          },
          accessToken,
          refreshToken
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        throw new AppError('Refresh token required', 400);
      }

      // Verify refresh token
      const decoded = TokenUtils.verifyRefreshToken(refreshToken);

      // Check if token exists in Redis
      const storedToken = await redisClient.get(`refresh:${decoded.id}`);
      if (storedToken !== refreshToken) {
        throw new AppError('Invalid refresh token', 401);
      }

      // Generate new tokens
      const newAccessToken = TokenUtils.generateAccessToken({ 
        id: decoded.id, 
        role: decoded.role 
      });
      const newRefreshToken = TokenUtils.generateRefreshToken({ 
        id: decoded.id, 
        role: decoded.role 
      });

      // Update refresh token in Redis
      await redisClient.setEx(`refresh:${decoded.id}`, 30 * 24 * 60 * 60, newRefreshToken);

      res.json({
        success: true,
        data: {
          accessToken: newAccessToken,
          refreshToken: newRefreshToken
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async logout(req, res, next) {
    try {
      const token = req.headers.authorization?.split(' ')[1];
      const userId = req.user.id;

      // Blacklist access token
      await redisClient.setEx(`blacklist:${token}`, 7 * 24 * 60 * 60, 'true');

      // Delete refresh token
      await redisClient.del(`refresh:${userId}`);

      res.json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async getProfile(req, res, next) {
    try {
      const user = await User.findById(req.user.id);
      
      if (!user) {
        throw new AppError('User not found', 404);
      }

      res.json({
        success: true,
        data: { user }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthController;