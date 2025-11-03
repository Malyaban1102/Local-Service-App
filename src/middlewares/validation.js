const Joi = require('joi');
const { AppError } = require('./errorHandler');

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return next(new AppError(errors.join(', '), 400));
    }
    next();
  };
};

// Validation schemas
const schemas = {
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    name: Joi.string().min(2).max(100).required(),
    phone: Joi.string().pattern(/^[0-9]{10}$/).required(),
    role: Joi.string().valid('customer', 'service_provider').required()
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  serviceProvider: Joi.object({
    category: Joi.string().required(),
    experience_years: Joi.number().min(0).max(50).required(),
    hourly_rate: Joi.number().min(0).required(),
    description: Joi.string().max(1000).required(),
    address: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    pincode: Joi.string().pattern(/^[0-9]{6}$/).required(),
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
    availability: Joi.object().optional()
  }),

  booking: Joi.object({
    service_provider_id: Joi.number().integer().required(),
    scheduled_date: Joi.date().min('now').required(),
    scheduled_time: Joi.string().required(),
    description: Joi.string().max(500).required(),
    address: Joi.string().required()
  }),

  review: Joi.object({
    booking_id: Joi.number().integer().required(),
    rating: Joi.number().min(1).max(5).required(),
    comment: Joi.string().max(500).optional()
  })
};

module.exports = { validate, schemas };