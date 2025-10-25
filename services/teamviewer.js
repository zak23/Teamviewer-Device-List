/**
 * TeamViewer API Service Module
 * Handles all interactions with TeamViewer Web API
 */

const axios = require('axios');
const { config } = require('../config');

/**
 * TeamViewer API Service Class
 */
class TeamViewerService {
  constructor() {
    this.apiToken = config.teamviewer.apiToken;
    this.baseUrl = config.teamviewer.baseUrl;
    this.timeout = config.teamviewer.timeout;
    this.retryAttempts = config.teamviewer.retryAttempts;
    this.retryDelay = config.teamviewer.retryDelay;
    
    // Create axios instance with default configuration
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: this.timeout,
      headers: {
        'Authorization': `Bearer ${this.apiToken}`,
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Fetches all devices from TeamViewer API with pagination support
   * @returns {Promise<Array>} Array of device objects
   * @throws {Error} If API call fails after all retry attempts
   */
  async getAllDevices() {
    let devices = [];
    let nextPageToken = null;
    let attempt = 0;

    while (attempt < this.retryAttempts) {
      try {
        do {
          const response = await this.client.get('/devices', {
            params: { page_token: nextPageToken }
          });

          // TeamViewer API returns { devices: [...] } structure
          const responseDevices = response.data.devices || [];
          devices = devices.concat(responseDevices);
          nextPageToken = response.data.next_page_token;
        } while (nextPageToken);

        // Sort devices: offline devices first for better troubleshooting UX
        return this.sortDevices(devices);
        
      } catch (error) {
        attempt++;
        
        if (attempt >= this.retryAttempts) {
          throw new Error(`Failed to fetch devices after ${this.retryAttempts} attempts: ${error.message}`);
        }
        
        // Exponential backoff delay
        const delay = this.retryDelay * Math.pow(2, attempt - 1);
        await this.sleep(delay);
      }
    }
  }

  /**
   * Sorts devices with offline devices first
   * @param {Array} devices - Array of device objects
   * @returns {Array} Sorted array of devices
   */
  sortDevices(devices) {
    return devices.sort((a, b) => {
      // Offline devices first, then online devices
      if (a.online_state === 'Offline' && b.online_state === 'Online') {
        return -1;
      }
      if (a.online_state === 'Online' && b.online_state === 'Offline') {
        return 1;
      }
      // If same status, sort alphabetically by alias
      return (a.alias || '').localeCompare(b.alias || '');
    });
  }

  /**
   * Utility function to create delays for retry logic
   * @param {number} ms - Milliseconds to sleep
   * @returns {Promise} Promise that resolves after the delay
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Tests the API connection
   * @returns {Promise<boolean>} True if connection is successful
   */
  async testConnection() {
    try {
      await this.client.get('/devices', { params: { page_token: null } });
      return true;
    } catch (error) {
      return false;
    }
  }
}

module.exports = TeamViewerService;
