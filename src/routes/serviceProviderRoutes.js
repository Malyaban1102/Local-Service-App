const express = require('express');
const ServiceProviderController = require('../controllers/serviceProviderController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validate, schemas } = require('../middlewares/validation');
const { USER_ROLES } = require('../config/constants');

const router = express.Router();

// Public routes
router.get('/search', ServiceProviderController.searchProviders);
router.get('/:id', ServiceProviderController.getProviderById);

// Protected routes
router.post(
  '/profile',
  authenticate,
  authorize(USER_ROLES.SERVICE_PROVIDER),
  validate(schemas.serviceProvider),
  ServiceProviderController.createProfile
);

router.get(
  '/profile/me',
  authenticate,
  authorize(USER_ROLES.SERVICE_PROVIDER),
  ServiceProviderController.getProfile
);

router.put(
  '/profile',
  authenticate,
  authorize(USER_ROLES.SERVICE_PROVIDER),
  ServiceProviderController.updateProfile
);

module.exports = router;