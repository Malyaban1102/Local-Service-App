const ServiceProvider = require('../models/ServiceProvider');
const User = require('../models/User');
const { AppError } = require('../middlewares/errorHandler');
const redisClient = require('../config/redis');
const { CACHE_TTL } = require('../config/constants');

class ServiceProviderController {
  static async createProfile(req, res, next) {
    try {
      const userId = req.user.id;

      // Check if profile already exists
      const existing = await ServiceProvider.findByUserId(userId);
      if (existing) {
        throw new AppError('Service provider profile already exists', 409);
      }

      const providerId = await ServiceProvider.create(userId, req.body);

      res.status(201).json({
        success: true,
        message: 'Service provider profile created successfully',
        data: { providerId }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getProfile(req, res, next) {
    try {
      const userId = req.user.id;
      
      const profile = await ServiceProvider.findByUserId(userId);
      if (!profile) {
        throw new AppError('Service provider profile not found', 404);
      }

      res.json({
        success: true,
        data: { profile }
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const userId = req.user.id;
      
      const profile = await ServiceProvider.findByUserId(userId);
      if (!profile) {
        throw new AppError('Service provider profile not found', 404);
      }

      await ServiceProvider.update(profile.id, req.body);

      // Invalidate cache
      await redisClient.del(`provider:${profile.id}`);

      res.json({
        success: true,
        message: 'Profile updated successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async searchProviders(req, res, next) {
    try {
      const { latitude, longitude, radius, category, page, limit } = req.query;

      if (!latitude || !longitude) {
        throw new AppError('Latitude and longitude are required', 400);
      }

      const cacheKey = `search:${latitude}:${longitude}:${radius}:${category}:${page}:${limit}`;
      
      // Check cache
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return res.json({
          success: true,
          data: JSON.parse(cached),
          cached: true
        });
      }

      const result = await ServiceProvider.searchNearby({
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        radius: parseFloat(radius) || 10,
        category,
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 20
      });

      // Cache result
      await redisClient.setEx(cacheKey, CACHE_TTL.MEDIUM, JSON.stringify(result));

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  static async getProviderById(req, res, next) {
    try {
      const { id } = req.params;
      
      // Check cache
      const cacheKey = `provider:${id}`;
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return res.json({
          success: true,
          data: { provider: JSON.parse(cached) },
          cached: true
        });
      }

      const provider = await ServiceProvider.findById(id);
      if (!provider) {
        throw new AppError('Service provider not found', 404);
      }

      // Cache result
      await redisClient.setEx(cacheKey, CACHE_TTL.LONG, JSON.stringify(provider));

      res.json({
        success: true,
        data: { provider }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ServiceProviderController;