module.exports = {
    USER_ROLES: {
      ADMIN: 'admin',
      CUSTOMER: 'customer',
      SERVICE_PROVIDER: 'service_provider'
    },
    
    SERVICE_CATEGORIES: [
      'plumber', 'electrician', 'carpenter', 'painter', 'driver',
      'teacher', 'cook', 'cleaner', 'gardener', 'mechanic', 'other'
    ],
    
    BOOKING_STATUS: {
      PENDING: 'pending',
      CONFIRMED: 'confirmed',
      IN_PROGRESS: 'in_progress',
      COMPLETED: 'completed',
      CANCELLED: 'cancelled'
    },
    
    PROVIDER_STATUS: {
      PENDING: 'pending',
      APPROVED: 'approved',
      REJECTED: 'rejected',
      SUSPENDED: 'suspended'
    },
    
    CACHE_TTL: {
      SHORT: 300,      // 5 minutes
      MEDIUM: 1800,    // 30 minutes
      LONG: 3600       // 1 hour
    }
  };