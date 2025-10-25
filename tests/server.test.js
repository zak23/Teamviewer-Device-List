/**
 * Tests for Server API Endpoints
 */

const request = require('supertest');

// Mock TeamViewer service before requiring the app
jest.mock('../services/teamviewer');
const TeamViewerService = require('../services/teamviewer');

describe('Server API Endpoints', () => {
  let mockService;
  let app;

  beforeEach(() => {
    // Set up test environment
    process.env.NODE_ENV = 'test';
    process.env.API_TOKEN = 'test-token';
    
    mockService = {
      getAllDevices: jest.fn(),
      testConnection: jest.fn()
    };
    TeamViewerService.mockImplementation(() => mockService);
    
    // Clear module cache and require fresh app
    jest.resetModules();
    app = require('../server');
    
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    test('should return health status', async () => {
      const response = await request(app).get('/health');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('memory');
      expect(response.body).toHaveProperty('version');
    });
  });

  describe('GET /api/status', () => {
    test('should return API status', async () => {
      const response = await request(app).get('/api/status');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('cache');
      expect(response.body).toHaveProperty('api');
      expect(response.body.cache).toHaveProperty('status');
      expect(response.body.cache).toHaveProperty('ttl');
    });
  });

  describe('GET /api/devices', () => {
    test('should return devices successfully', async () => {
      const mockDevices = [
        { alias: 'Device 1', online_state: 'Online', device_id: '123' },
        { alias: 'Device 2', online_state: 'Offline', device_id: '456' }
      ];

      mockService.getAllDevices.mockResolvedValue(mockDevices);

      const response = await request(app).get('/api/devices');
      
      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockDevices);
      expect(response.headers['cache-control']).toContain('public');
    });

    test('should handle service errors', async () => {
      mockService.getAllDevices.mockRejectedValue(new Error('API Error'));

      const response = await request(app).get('/api/devices');
      
      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error', 'Failed to fetch devices');
      expect(response.body).toHaveProperty('message', 'API Error');
    });
  });

  describe('POST /api/refresh', () => {
    test('should refresh cache successfully', async () => {
      const mockDevices = [
        { alias: 'Device 1', online_state: 'Online' }
      ];

      mockService.getAllDevices.mockResolvedValue(mockDevices);

      const response = await request(app).post('/api/refresh');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Cache refreshed successfully');
      expect(response.body).toHaveProperty('deviceCount', 1);
    });

    test('should handle refresh errors', async () => {
      mockService.getAllDevices.mockRejectedValue(new Error('Refresh Error'));

      const response = await request(app).post('/api/refresh');
      
      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error', 'Failed to refresh cache');
    });
  });

  describe('GET /', () => {
    test('should serve HTML file', async () => {
      const response = await request(app).get('/');
      
      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/html');
    });
  });

  describe('404 Handler', () => {
    test('should return 404 for unknown routes', async () => {
      const response = await request(app).get('/unknown-route');
      
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('error', 'Not Found');
    });
  });
});
