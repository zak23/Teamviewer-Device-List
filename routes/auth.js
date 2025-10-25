/**
 * Authentication routes
 * Handles login, logout, and user management endpoints
 */

const express = require('express');
const router = express.Router();

const User = require('../models/user');
const AuditLog = require('../models/auditLog');
const { 
  validatePassword, 
  validateUsername, 
  sanitizeUsername, 
  getClientIP 
} = require('../utils/security');
const { 
  loginRateLimit, 
  checkAccountLockout, 
  logoutUser, 
  requireAuth, 
  requireAdmin 
} = require('../middleware/auth');

/**
 * POST /login - User login
 */
router.post('/login', loginRateLimit(require('../config').config), checkAccountLockout, async (req, res) => {
  try {
    const { username, password, rememberMe } = req.body;
    const ip = getClientIP(req);
    const userAgent = req.get('User-Agent');
    
    // Validate input
    if (!username || !password) {
      return res.status(400).json({
        error: 'Username and password are required'
      });
    }
    
    const usernameValidation = validateUsername(username);
    if (!usernameValidation.isValid) {
      return res.status(400).json({
        error: 'Invalid username format',
        details: usernameValidation.errors
      });
    }
    
    const sanitizedUsername = usernameValidation.sanitized;
    const user = new User();
    const auditLog = new AuditLog();
    
    // Verify credentials
    const userData = await user.verifyPassword(sanitizedUsername, password);
    
    if (!userData) {
      // Log failed attempt
      auditLog.logEvent({
        userId: null,
        username: sanitizedUsername,
        action: 'login_failure',
        ipAddress: ip,
        userAgent: userAgent
      });
      
      // Increment failed attempts
      user.incrementFailedAttempts(sanitizedUsername);
      
      return res.status(401).json({
        error: 'Invalid username or password'
      });
    }
    
    // Check if account is locked
    if (user.isAccountLocked(sanitizedUsername)) {
      auditLog.logEvent({
        userId: userData.id,
        username: sanitizedUsername,
        action: 'login_failure',
        ipAddress: ip,
        userAgent: userAgent
      });
      
      return res.status(423).json({
        error: 'Account is locked due to too many failed attempts'
      });
    }
    
    // Successful login
    req.session.userId = userData.id;
    req.session.username = userData.username;
    req.session.role = userData.role;
    
    // Set extended session if "remember me" is checked
    if (rememberMe) {
      req.session.cookie.maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
    }
    
    // Reset failed attempts and update last login
    user.resetFailedAttempts(sanitizedUsername);
    user.updateLastLogin(userData.id);
    
    // Log successful login
    auditLog.logEvent({
      userId: userData.id,
      username: sanitizedUsername,
      action: 'login_success',
      ipAddress: ip,
      userAgent: userAgent
    });
    
    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: userData.id,
        username: userData.username,
        role: userData.role
      },
      redirect: req.session.returnTo || '/'
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'An error occurred during login'
    });
  }
});

/**
 * POST /logout - User logout
 */
router.post('/logout', requireAuth, logoutUser, (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully',
    redirect: '/login'
  });
});

/**
 * GET /me - Get current user info
 */
router.get('/me', requireAuth, (req, res) => {
  const user = new User();
  const userData = user.findById(req.session.userId);
  
  if (!userData) {
    return res.status(404).json({
      error: 'User not found'
    });
  }
  
  res.json({
    user: {
      id: userData.id,
      username: userData.username,
      role: userData.role,
      lastLogin: userData.last_login,
      createdAt: userData.created_at
    }
  });
});

/**
 * GET /users - Get all users (admin only)
 */
router.get('/users', requireAuth, requireAdmin, (req, res) => {
  try {
    const user = new User();
    const users = user.getAllUsers();
    
    res.json({
      users: users.map(u => ({
        id: u.id,
        username: u.username,
        role: u.role,
        failedAttempts: u.failed_attempts,
        lockedUntil: u.locked_until,
        createdAt: u.created_at,
        lastLogin: u.last_login
      }))
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

/**
 * POST /users - Create new user (admin only)
 */
router.post('/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { username, password, role = 'viewer' } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({
        error: 'Username and password are required'
      });
    }
    
    if (!['admin', 'viewer'].includes(role)) {
      return res.status(400).json({
        error: 'Role must be either "admin" or "viewer"'
      });
    }
    
    const usernameValidation = validateUsername(username);
    if (!usernameValidation.isValid) {
      return res.status(400).json({
        error: 'Invalid username format',
        details: usernameValidation.errors
      });
    }
    
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        error: 'Invalid password',
        details: passwordValidation.errors
      });
    }
    
    const user = new User();
    const sanitizedUsername = usernameValidation.sanitized;
    
    // Check if user already exists
    const existingUser = user.findByUsername(sanitizedUsername);
    if (existingUser) {
      return res.status(409).json({
        error: 'Username already exists'
      });
    }
    
    // Create new user
    const newUser = await user.createUser(sanitizedUsername, password, role);
    
    // Log user creation
    const auditLog = new AuditLog();
    auditLog.logEvent({
      userId: req.session.userId,
      username: req.session.username,
      action: 'user_created',
      ipAddress: getClientIP(req),
      userAgent: req.get('User-Agent')
    });
    
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: {
        id: newUser.id,
        username: newUser.username,
        role: newUser.role,
        createdAt: newUser.created_at
      }
    });
    
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

/**
 * PUT /users/:id - Update user (admin only)
 */
router.put('/users/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { role, password } = req.body;
    
    if (isNaN(userId)) {
      return res.status(400).json({
        error: 'Invalid user ID'
      });
    }
    
    const user = new User();
    const userData = user.findById(userId);
    
    if (!userData) {
      return res.status(404).json({
        error: 'User not found'
      });
    }
    
    // Update role if provided
    if (role && ['admin', 'viewer'].includes(role)) {
      user.updateRole(userId, role);
    }
    
    // Update password if provided
    if (password) {
      const passwordValidation = validatePassword(password);
      if (!passwordValidation.isValid) {
        return res.status(400).json({
          error: 'Invalid password',
          details: passwordValidation.errors
        });
      }
      
      await user.updatePassword(userId, password);
    }
    
    // Log password change if password was updated
    if (password) {
      const auditLog = new AuditLog();
      auditLog.logEvent({
        userId: req.session.userId,
        username: req.session.username,
        action: 'password_change',
        ipAddress: getClientIP(req),
        userAgent: req.get('User-Agent')
      });
    }
    
    res.json({
      success: true,
      message: 'User updated successfully'
    });
    
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

/**
 * DELETE /users/:id - Delete user (admin only)
 */
router.delete('/users/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    if (isNaN(userId)) {
      return res.status(400).json({
        error: 'Invalid user ID'
      });
    }
    
    // Prevent admin from deleting themselves
    if (userId === req.session.userId) {
      return res.status(400).json({
        error: 'Cannot delete your own account'
      });
    }
    
    const user = new User();
    const userData = user.findById(userId);
    
    if (!userData) {
      return res.status(404).json({
        error: 'User not found'
      });
    }
    
    const deleted = user.deleteUser(userId);
    
    if (deleted) {
      // Log user deletion
      const auditLog = new AuditLog();
      auditLog.logEvent({
        userId: req.session.userId,
        username: req.session.username,
        action: 'user_deleted',
        ipAddress: getClientIP(req),
        userAgent: req.get('User-Agent')
      });
      
      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } else {
      res.status(500).json({
        error: 'Failed to delete user'
      });
    }
    
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

/**
 * GET /audit-logs - Get audit logs (admin only)
 */
router.get('/audit-logs', requireAuth, requireAdmin, (req, res) => {
  try {
    const {
      limit = 100,
      offset = 0,
      action,
      username,
      ipAddress,
      startDate,
      endDate
    } = req.query;
    
    const auditLog = new AuditLog();
    const logs = auditLog.getLogs({
      limit: parseInt(limit),
      offset: parseInt(offset),
      action,
      username,
      ipAddress,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined
    });
    
    res.json({
      logs,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: logs.length === parseInt(limit)
      }
    });
    
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

/**
 * GET /security-stats - Get security statistics (admin only)
 */
router.get('/security-stats', requireAuth, requireAdmin, (req, res) => {
  try {
    const { days = 7 } = req.query;
    const auditLog = new AuditLog();
    
    const stats = auditLog.getSecurityStats(parseInt(days));
    const suspiciousActivity = auditLog.getSuspiciousActivity();
    
    res.json({
      stats,
      suspiciousActivity
    });
    
  } catch (error) {
    console.error('Get security stats error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;
