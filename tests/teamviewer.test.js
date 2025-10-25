/**
 * Tests for TeamViewer Service
 */

const TeamViewerService = require('../services/teamviewer');

// Mock axios
jest.mock('axios');
const axios = require('axios');

describe('TeamViewerService', () => {
  let service;
  let mockClient;

  beforeEach(() => {
    // Create a mock client
    mockClient = {
      get: jest.fn()
    };
    
    // Mock axios.create to return our mock client
    axios.create.mockReturnValue(mockClient);
    
    // Ensure test environment variables are set
    process.env.NODE_ENV = 'test';
    process.env.API_TOKEN = 'test-token';
    
    service = new TeamViewerService();
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    test('should initialize with correct configuration', () => {
      expect(service.apiToken).toBe('test-token');
      expect(service.baseUrl).toBe('https://webapi.teamviewer.com/api/v1');
      expect(service.timeout).toBe(10000);
      expect(service.retryAttempts).toBe(3);
    });
  });

  describe('sortDevices', () => {
    test('should sort offline devices first', () => {
      const devices = [
        { alias: 'Device A', online_state: 'Online' },
        { alias: 'Device B', online_state: 'Offline' },
        { alias: 'Device C', online_state: 'Online' }
      ];

      const sorted = service.sortDevices(devices);
      
      expect(sorted[0].online_state).toBe('Offline');
      expect(sorted[1].online_state).toBe('Online');
      expect(sorted[2].online_state).toBe('Online');
    });

    test('should sort alphabetically when same status', () => {
      const devices = [
        { alias: 'Device C', online_state: 'Offline' },
        { alias: 'Device A', online_state: 'Offline' },
        { alias: 'Device B', online_state: 'Offline' }
      ];

      const sorted = service.sortDevices(devices);
      
      expect(sorted[0].alias).toBe('Device A');
      expect(sorted[1].alias).toBe('Device B');
      expect(sorted[2].alias).toBe('Device C');
    });

    test('should handle devices without alias', () => {
      const devices = [
        { alias: null, online_state: 'Online' },
        { alias: 'Device B', online_state: 'Offline' }
      ];

      const sorted = service.sortDevices(devices);
      
      expect(sorted[0].online_state).toBe('Offline');
      expect(sorted[1].online_state).toBe('Online');
    });
  });

  describe('getAllDevices', () => {
    test('should fetch devices successfully', async () => {
      const mockDevices = [
        { alias: 'Device 1', online_state: 'Online' },
        { alias: 'Device 2', online_state: 'Offline' }
      ];

      mockClient.get.mockResolvedValue({
        data: {
          devices: mockDevices,
          next_page_token: null
        }
      });

      const result = await service.getAllDevices();
      
      expect(result).toHaveLength(2);
      expect(result[0].online_state).toBe('Offline'); // Should be sorted
    });

    test('should handle pagination', async () => {
      const mockDevices1 = [{ alias: 'Device 1', online_state: 'Online' }];
      const mockDevices2 = [{ alias: 'Device 2', online_state: 'Offline' }];

      mockClient.get
        .mockResolvedValueOnce({
          data: {
            devices: mockDevices1,
            next_page_token: 'token123'
          }
        })
        .mockResolvedValueOnce({
          data: {
            devices: mockDevices2,
            next_page_token: null
          }
        });

      const result = await service.getAllDevices();
      
      expect(result).toHaveLength(2);
      expect(mockClient.get).toHaveBeenCalledTimes(2);
    });

    test('should retry on failure', async () => {
      const mockDevices = [{ alias: 'Device 1', online_state: 'Online' }];

      mockClient.get
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          data: {
            devices: mockDevices,
            next_page_token: null
          }
        });

      // Mock sleep function
      service.sleep = jest.fn().mockResolvedValue();

      const result = await service.getAllDevices();
      
      expect(result).toHaveLength(1);
      expect(mockClient.get).toHaveBeenCalledTimes(3);
    });

    test('should throw error after max retries', async () => {
      mockClient.get.mockRejectedValue(new Error('Network error'));

      // Mock sleep function
      service.sleep = jest.fn().mockResolvedValue();

      await expect(service.getAllDevices()).rejects.toThrow('Failed to fetch devices after 3 attempts');
      expect(mockClient.get).toHaveBeenCalledTimes(3);
    });
  });

  describe('testConnection', () => {
    test('should return true on successful connection', async () => {
      mockClient.get.mockResolvedValue({ data: {} });

      const result = await service.testConnection();
      expect(result).toBe(true);
    });

    test('should return false on failed connection', async () => {
      mockClient.get.mockRejectedValue(new Error('Connection failed'));

      const result = await service.testConnection();
      expect(result).toBe(false);
    });
  });
});
