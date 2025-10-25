/**
 * Configuration module for TeamViewer Device List Application
 * Centralizes all environment variables and application settings
 */

// Load environment variables first
require('dotenv').config();

const config = {
  // Server Configuration
  port: process.env.PORT || 1236,
  
  // TeamViewer API Configuration
  teamviewer: {
    apiToken: process.env.API_TOKEN,
    baseUrl: 'https://webapi.teamviewer.com/api/v1',
    timeout: 10000, // 10 seconds
    retryAttempts: 3,
    retryDelay: 1000 // 1 second base delay
  },
  
  // Cache Configuration
  cache: {
    ttl: parseInt(process.env.CACHE_TTL) || 60, // 60 seconds default
    maxSize: 1000 // Maximum number of cached items
  },
  
  // Rate Limiting Configuration
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000, // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100
  },
  
  // Logging Configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    pretty: process.env.NODE_ENV !== 'production'
  },
  
  // CORS Configuration
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
  },
  
  // Authentication Configuration
  auth: {
    sessionSecret: process.env.SESSION_SECRET || require('../utils/security').generateSessionSecret(),
    adminUsername: process.env.ADMIN_USERNAME || 'admin',
    adminPassword: process.env.ADMIN_PASSWORD || 'AdminSecure2024!',
    sessionTimeoutMinutes: parseInt(process.env.SESSION_TIMEOUT_MINUTES) || 30,
    maxSessionAgeHours: parseInt(process.env.MAX_SESSION_AGE_HOURS) || 24,
    secureCookies: process.env.NODE_ENV === 'production',
    loginRateLimitAttempts: parseInt(process.env.LOGIN_RATE_LIMIT_ATTEMPTS) || 5,
    loginRateLimitWindowMs: parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS) || 900000, // 15 minutes
    accountLockoutAttempts: parseInt(process.env.ACCOUNT_LOCKOUT_ATTEMPTS) || 5,
    accountLockoutDurationMinutes: parseInt(process.env.ACCOUNT_LOCKOUT_DURATION_MINUTES) || 30
  }
};

/**
 * Validates required configuration values
 * @throws {Error} If required configuration is missing
 */
function validateConfig() {
  if (!config.teamviewer.apiToken) {
    throw new Error('API_TOKEN environment variable is required');
  }
  
  if (config.port < 1 || config.port > 65535) {
    throw new Error('PORT must be between 1 and 65535');
  }
  
  if (config.cache.ttl < 1) {
    throw new Error('CACHE_TTL must be greater than 0');
  }
}

module.exports = {
  config,
  validateConfig
};
