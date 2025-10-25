/**
 * TeamViewer Device List Server
 * Enhanced with security, caching, error handling, and monitoring
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const pino = require('pino');
require('dotenv').config();

const { config, validateConfig } = require('./config');
const TeamViewerService = require('./services/teamviewer');
const authRoutes = require('./routes/auth');
const { 
  createSessionConfig, 
  requireAuth, 
  csrfProtection, 
  initCSRFToken, 
  securityHeaders 
} = require('./middleware/auth');
const { createInitialAdmin } = require('./database/init');

// Initialize logger
const logger = pino({
  level: config.logging.level,
  ...(config.logging.pretty && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true
      }
    }
  })
});

// Validate configuration on startup
try {
  validateConfig();
  logger.info('Configuration validated successfully');
} catch (error) {
  logger.error('Configuration validation failed:', error.message);
  if (process.env.NODE_ENV !== 'test') {
    process.exit(1);
  }
}

const app = express();
const port = config.port;

// Initialize TeamViewer service
const teamViewerService = new TeamViewerService();

// Session configuration
const sessionConfig = createSessionConfig(config);
app.use(sessionConfig);

// Initialize CSRF token middleware
app.use(initCSRFToken);

// Security headers middleware
app.use(securityHeaders);

// In-memory cache for devices
let deviceCache = {
  data: null,
  timestamp: null,
  ttl: config.cache.ttl * 1000 // Convert to milliseconds
};

/**
 * Cache management functions
 */
const cache = {
  /**
   * Checks if cache is valid
   * @returns {boolean} True if cache is valid and not expired
   */
  isValid() {
    if (!deviceCache.data || !deviceCache.timestamp) {
      return false;
    }
    return (Date.now() - deviceCache.timestamp) < deviceCache.ttl;
  },

  /**
   * Gets cached data if valid
   * @returns {Array|null} Cached devices or null if invalid
   */
  get() {
    return this.isValid() ? deviceCache.data : null;
  },

  /**
   * Sets cache data with current timestamp
   * @param {Array} data - Device data to cache
   */
  set(data) {
    deviceCache.data = data;
    deviceCache.timestamp = Date.now();
    logger.info(`Cache updated with ${data ? data.length : 0} devices`);
  },

  /**
   * Clears the cache
   */
  clear() {
    deviceCache.data = null;
    deviceCache.timestamp = null;
    logger.info('Cache cleared');
  }
};

// Security middleware - TEMPORARILY DISABLED FOR DEBUGGING
// app.use(helmet({
//   contentSecurityPolicy: {
//     directives: {
//       defaultSrc: ["'self'"],
//       styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net", "https://stackpath.bootstrapcdn.com"],
//       scriptSrc: ["'self'", "'unsafe-inline'", "https://code.jquery.com", "https://cdn.jsdelivr.net", "https://stackpath.bootstrapcdn.com"],
//       imgSrc: ["'self'", "data:", "https:"],
//       connectSrc: ["'self'", "https://stackpath.bootstrapcdn.com", "https://code.jquery.com", "https://cdn.jsdelivr.net"],
//       fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
//       baseUri: ["'self'"],
//       formAction: ["'self'"],
//       frameAncestors: ["'self'"],
//       objectSrc: ["'none'"],
//       scriptSrcAttr: ["'none'"]
//       // REMOVED: upgradeInsecureRequests to prevent HTTPS forcing
//     }
//   }
// }));

// CORS configuration
app.use(cors(config.cors));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: Math.ceil(config.rateLimit.windowMs / 1000)
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/', limiter);

// Request logging middleware
app.use((req, res, next) => {
  logger.info({
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  }, 'Incoming request');
  next();
});

// Parse JSON bodies
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CSRF protection for all routes except auth, health, and API
app.use((req, res, next) => {
  if (req.path.startsWith('/api/') || req.path === '/health') {
    return next();
  }
  csrfProtection(req, res, next);
});

// Authentication routes (after CSRF setup)
app.use('/api/auth', authRoutes);

// Test route to verify API routing works
app.get('/api/test', (req, res) => {
  res.json({ message: 'API routing works!' });
});

/**
 * Fetches devices from TeamViewer API or cache
 * @returns {Promise<Array>} Array of devices
 */
async function fetchDevices() {
  // Check cache first
  const cachedDevices = cache.get();
  if (cachedDevices) {
    logger.debug('Returning cached devices');
    return cachedDevices;
  }

  // Fetch from API
  logger.info('Fetching devices from TeamViewer API');
  try {
    const devices = await teamViewerService.getAllDevices();
    logger.info(`Fetched ${devices ? devices.length : 0} devices from API`);
    cache.set(devices || []);
    return devices || [];
  } catch (error) {
    logger.error('Failed to fetch devices:', error.message);
    throw error;
  }
}

// Health check endpoint (no auth required)
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: require('./package.json').version
  });
});

// Login page (no auth required) - TEMPORARY SIMPLIFIED VERSION
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// API status endpoint (TEMPORARILY NO AUTH FOR TESTING)
app.get('/api/status', (req, res) => {
  const cacheStatus = cache.isValid() ? 'valid' : 'expired';
  const lastFetch = deviceCache.timestamp ? new Date(deviceCache.timestamp).toISOString() : null;
  
  res.json({
    cache: {
      status: cacheStatus,
      lastFetch,
      ttl: config.cache.ttl,
      deviceCount: deviceCache.data ? deviceCache.data.length : 0
    },
    api: {
      baseUrl: config.teamviewer.baseUrl,
      timeout: config.teamviewer.timeout,
      retryAttempts: config.teamviewer.retryAttempts
    }
  });
});

// Endpoint to fetch all devices (requires authentication)
app.get('/api/devices', requireAuth, async (req, res) => {
  try {
    const devices = await fetchDevices();
    
    // Add cache headers
    const maxAge = cache.isValid() ? Math.ceil((deviceCache.ttl - (Date.now() - deviceCache.timestamp)) / 1000) : 0;
    res.set({
      'Cache-Control': `public, max-age=${maxAge}`,
      'X-Cache-Status': cache.isValid() ? 'HIT' : 'MISS'
    });
    
    res.json(devices);
  } catch (error) {
    logger.error('Error in /api/devices:', error.message);
    res.status(500).json({
      error: 'Failed to fetch devices',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Manual cache refresh endpoint (requires authentication)
app.post('/api/refresh', requireAuth, async (req, res) => {
  try {
    cache.clear();
    const devices = await fetchDevices();
    res.json({
      message: 'Cache refreshed successfully',
      deviceCount: devices.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error refreshing cache:', error.message);
    res.status(500).json({
      error: 'Failed to refresh cache',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Serve the HTML file (requires authentication)
app.get('/', requireAuth, (req, res) => {
  // Read the index.html file and inject CSRF token
  const indexHtmlPath = path.join(__dirname, 'public', 'index.html');
  
  fs.readFile(indexHtmlPath, 'utf8', (err, data) => {
    if (err) {
      logger.error('Error reading index.html:', err);
      return res.status(500).send('Internal Server Error');
    }
    
    // Inject CSRF token into the HTML
    const htmlWithToken = data.replace(
      '<head>',
      `<head>\n    <meta name="csrf-token" content="${req.session.csrfToken || ''}">`
    );
    
    res.send(htmlWithToken);
  });
});

// Serve static files from the 'public' directory (after all API routes)
app.use(express.static(path.join(__dirname, 'public')));

// 404 handler - catch all unmatched routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} not found`,
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use((error, req, res, next) => {
  logger.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message,
    timestamp: new Date().toISOString()
  });
});

// Graceful shutdown handler
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Initialize admin user on startup
async function initializeApp() {
  try {
    const bcrypt = require('bcrypt');
    const adminPasswordHash = await bcrypt.hash(config.auth.adminPassword, 12);
    createInitialAdmin(config.auth.adminUsername, adminPasswordHash);
    logger.info('Application initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize application:', error.message);
    process.exit(1);
  }
}

// Start the server
const server = app.listen(port, async () => {
  await initializeApp();
  logger.info(`Server is running at http://localhost:${port}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`Log level: ${config.logging.level}`);
  logger.info(`Authentication enabled with admin user: ${config.auth.adminUsername}`);
});

// Handle server errors
server.on('error', (error) => {
  logger.error('Server error:', error);
  if (process.env.NODE_ENV !== 'test') {
    process.exit(1);
  }
});

module.exports = app;