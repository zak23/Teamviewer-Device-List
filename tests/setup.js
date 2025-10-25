// Test setup file
const { config } = require('../config');

// Mock environment variables for testing
process.env.API_TOKEN = 'test-token';
process.env.PORT = '1236';
process.env.LOG_LEVEL = 'error'; // Reduce log noise during tests
process.env.CACHE_TTL = '1'; // Short cache for testing
