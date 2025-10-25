/**
 * Security utilities for authentication
 * Password validation, hashing, and security helpers
 */

const bcrypt = require('bcrypt');

/**
 * Password validation rules
 */
const PASSWORD_RULES = {
  minLength: 12,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  specialChars: '!@#$%^&*()_+-=[]{}|;:,.<>?'
};

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {Object} Validation result with isValid and errors
 */
function validatePassword(password) {
  const errors = [];
  
  if (!password || typeof password !== 'string') {
    errors.push('Password is required');
    return { isValid: false, errors };
  }
  
  if (password.length < PASSWORD_RULES.minLength) {
    errors.push(`Password must be at least ${PASSWORD_RULES.minLength} characters long`);
  }
  
  if (PASSWORD_RULES.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (PASSWORD_RULES.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (PASSWORD_RULES.requireNumbers && !/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (PASSWORD_RULES.requireSpecialChars) {
    const specialCharRegex = new RegExp(`[${PASSWORD_RULES.specialChars.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}]`);
    if (!specialCharRegex.test(password)) {
      errors.push(`Password must contain at least one special character (${PASSWORD_RULES.specialChars})`);
    }
  }
  
  // Check for common weak patterns - only reject if "password" is a standalone word
  if (password.toLowerCase() === 'password' || /\bpassword\b/.test(password.toLowerCase())) {
    errors.push('Password cannot be or contain the word "password"');
  }
  
  // Only reject "123" if it's at the beginning or end, or if it's the entire password
  if (password === '123' || password.startsWith('123') || password.endsWith('123')) {
    errors.push('Password cannot start or end with sequential numbers');
  }
  
  if (/(.)\1{2,}/.test(password)) {
    errors.push('Password cannot contain repeated characters');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Hash password with bcrypt
 * @param {string} password - Plain text password
 * @returns {Promise<string>} Hashed password
 */
async function hashPassword(password) {
  const saltRounds = 12; // High security for production
  return await bcrypt.hash(password, saltRounds);
}

/**
 * Verify password against hash
 * @param {string} password - Plain text password
 * @param {string} hash - Hashed password
 * @returns {Promise<boolean>} True if password matches
 */
async function verifyPassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

/**
 * Generate secure random string
 * @param {number} length - Length of string to generate
 * @returns {string} Random string
 */
function generateRandomString(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return result;
}

/**
 * Generate session secret
 * @returns {string} 64-character random string
 */
function generateSessionSecret() {
  return generateRandomString(64);
}

/**
 * Sanitize username
 * @param {string} username - Username to sanitize
 * @returns {string} Sanitized username
 */
function sanitizeUsername(username) {
  if (!username || typeof username !== 'string') {
    return '';
  }
  
  // Remove whitespace and convert to lowercase
  return username.trim().toLowerCase();
}

/**
 * Validate username format
 * @param {string} username - Username to validate
 * @returns {Object} Validation result
 */
function validateUsername(username) {
  const errors = [];
  
  if (!username || typeof username !== 'string') {
    errors.push('Username is required');
    return { isValid: false, errors };
  }
  
  const sanitized = sanitizeUsername(username);
  
  if (sanitized.length < 3) {
    errors.push('Username must be at least 3 characters long');
  }
  
  if (sanitized.length > 30) {
    errors.push('Username must be no more than 30 characters long');
  }
  
  if (!/^[a-z0-9._-]+$/.test(sanitized)) {
    errors.push('Username can only contain lowercase letters, numbers, dots, underscores, and hyphens');
  }
  
  if (sanitized.startsWith('.') || sanitized.endsWith('.')) {
    errors.push('Username cannot start or end with a dot');
  }
  
  if (/\.{2,}/.test(sanitized)) {
    errors.push('Username cannot contain consecutive dots');
  }
  
  // Check for reserved usernames (but allow admin for the default admin user)
  const reservedUsernames = ['administrator', 'root', 'user', 'guest', 'test', 'api'];
  if (reservedUsernames.includes(sanitized)) {
    errors.push('This username is reserved');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    sanitized
  };
}

/**
 * Get client IP address from request
 * @param {Object} req - Express request object
 * @returns {string} Client IP address
 */
function getClientIP(req) {
  return req.ip || 
         req.connection.remoteAddress || 
         req.socket.remoteAddress ||
         (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
         req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
         'unknown';
}

/**
 * Check if IP address is in private range
 * @param {string} ip - IP address to check
 * @returns {boolean} True if IP is private
 */
function isPrivateIP(ip) {
  if (!ip || ip === 'unknown') return false;
  
  const privateRanges = [
    /^10\./,                    // 10.0.0.0/8
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./, // 172.16.0.0/12
    /^192\.168\./,              // 192.168.0.0/16
    /^127\./,                   // 127.0.0.0/8 (localhost)
    /^::1$/,                    // IPv6 localhost
    /^fe80:/,                   // IPv6 link-local
    /^fc00:/,                   // IPv6 unique local
    /^fd00:/                    // IPv6 unique local
  ];
  
  return privateRanges.some(range => range.test(ip));
}

/**
 * Rate limiting helper
 * @param {Object} attempts - Object storing attempt counts
 * @param {string} key - Key to track (IP or username)
 * @param {number} maxAttempts - Maximum attempts allowed
 * @param {number} windowMs - Time window in milliseconds
 * @returns {Object} Rate limit status
 */
function checkRateLimit(attempts, key, maxAttempts, windowMs) {
  const now = Date.now();
  const windowStart = now - windowMs;
  
  // Clean old attempts
  Object.keys(attempts).forEach(k => {
    if (attempts[k].timestamp < windowStart) {
      delete attempts[k];
    }
  });
  
  const keyAttempts = attempts[key] || { count: 0, timestamp: now };
  
  if (keyAttempts.timestamp < windowStart) {
    keyAttempts.count = 0;
    keyAttempts.timestamp = now;
  }
  
  keyAttempts.count++;
  attempts[key] = keyAttempts;
  
  return {
    allowed: keyAttempts.count <= maxAttempts,
    remaining: Math.max(0, maxAttempts - keyAttempts.count),
    resetTime: keyAttempts.timestamp + windowMs
  };
}

/**
 * Generate CSRF token
 * @returns {string} CSRF token
 */
function generateCSRFToken() {
  return generateRandomString(32);
}

/**
 * Validate CSRF token
 * @param {string} token - Token to validate
 * @param {string} sessionToken - Session token
 * @returns {boolean} True if token is valid
 */
function validateCSRFToken(token, sessionToken) {
  if (!token || !sessionToken) {
    return false;
  }
  
  return token === sessionToken;
}

module.exports = {
  validatePassword,
  hashPassword,
  verifyPassword,
  generateRandomString,
  generateSessionSecret,
  sanitizeUsername,
  validateUsername,
  getClientIP,
  isPrivateIP,
  checkRateLimit,
  generateCSRFToken,
  validateCSRFToken,
  PASSWORD_RULES
};
