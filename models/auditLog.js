/**
 * Audit log model for security tracking
 * Handles logging of authentication events and security-related actions
 */

const { getDatabase } = require('../database/init');

class AuditLog {
  constructor() {
    this.db = getDatabase();
  }

  /**
   * Log an authentication event
   * @param {Object} logData - Log data object
   * @param {number|null} logData.userId - User ID (null for failed attempts)
   * @param {string} logData.username - Username
   * @param {string} logData.action - Action type (login_success, login_failure, logout, etc.)
   * @param {string} logData.ipAddress - Client IP address
   * @param {string} logData.userAgent - Client user agent
   */
  logEvent({ userId, username, action, ipAddress, userAgent }) {
    const stmt = this.db.prepare(`
      INSERT INTO audit_logs (user_id, username, action, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    stmt.run(userId, username, action, ipAddress, userAgent);
  }

  /**
   * Get audit logs with optional filtering
   * @param {Object} options - Filter options
   * @param {number} options.limit - Maximum number of logs to return
   * @param {number} options.offset - Number of logs to skip
   * @param {string} options.action - Filter by action type
   * @param {string} options.username - Filter by username
   * @param {string} options.ipAddress - Filter by IP address
   * @param {Date} options.startDate - Filter logs after this date
   * @param {Date} options.endDate - Filter logs before this date
   * @returns {Array} Array of audit log objects
   */
  getLogs(options = {}) {
    const {
      limit = 100,
      offset = 0,
      action,
      username,
      ipAddress,
      startDate,
      endDate
    } = options;

    let query = 'SELECT * FROM audit_logs WHERE 1=1';
    const params = [];

    if (action) {
      query += ' AND action = ?';
      params.push(action);
    }

    if (username) {
      query += ' AND username = ?';
      params.push(username);
    }

    if (ipAddress) {
      query += ' AND ip_address = ?';
      params.push(ipAddress);
    }

    if (startDate) {
      query += ' AND timestamp >= ?';
      params.push(startDate.toISOString());
    }

    if (endDate) {
      query += ' AND timestamp <= ?';
      params.push(endDate.toISOString());
    }

    query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const stmt = this.db.prepare(query);
    return stmt.all(...params);
  }

  /**
   * Get failed login attempts for an IP address
   * @param {string} ipAddress - IP address
   * @param {number} timeWindowMinutes - Time window in minutes
   * @returns {number} Number of failed attempts
   */
  getFailedAttemptsForIP(ipAddress, timeWindowMinutes = 15) {
    const cutoffTime = new Date(Date.now() - (timeWindowMinutes * 60 * 1000));
    
    const stmt = this.db.prepare(`
      SELECT COUNT(*) as count 
      FROM audit_logs 
      WHERE action = 'login_failure' 
        AND ip_address = ? 
        AND timestamp >= ?
    `);
    
    const result = stmt.get(ipAddress, cutoffTime.toISOString());
    return result.count;
  }

  /**
   * Get failed login attempts for a username
   * @param {string} username - Username
   * @param {number} timeWindowMinutes - Time window in minutes
   * @returns {number} Number of failed attempts
   */
  getFailedAttemptsForUser(username, timeWindowMinutes = 15) {
    const cutoffTime = new Date(Date.now() - (timeWindowMinutes * 60 * 1000));
    
    const stmt = this.db.prepare(`
      SELECT COUNT(*) as count 
      FROM audit_logs 
      WHERE action = 'login_failure' 
        AND username = ? 
        AND timestamp >= ?
    `);
    
    const result = stmt.get(username, cutoffTime.toISOString());
    return result.count;
  }

  /**
   * Clean up old audit logs
   * @param {number} daysToKeep - Number of days to keep logs
   * @returns {number} Number of logs deleted
   */
  cleanupOldLogs(daysToKeep = 90) {
    const cutoffDate = new Date(Date.now() - (daysToKeep * 24 * 60 * 60 * 1000));
    
    const stmt = this.db.prepare('DELETE FROM audit_logs WHERE timestamp < ?');
    const result = stmt.run(cutoffDate.toISOString());
    
    return result.changes;
  }

  /**
   * Get security statistics
   * @param {number} days - Number of days to analyze
   * @returns {Object} Security statistics
   */
  getSecurityStats(days = 7) {
    const cutoffDate = new Date(Date.now() - (days * 24 * 60 * 60 * 1000));
    
    const stmt = this.db.prepare(`
      SELECT 
        action,
        COUNT(*) as count,
        COUNT(DISTINCT ip_address) as unique_ips,
        COUNT(DISTINCT username) as unique_users
      FROM audit_logs 
      WHERE timestamp >= ?
      GROUP BY action
    `);
    
    const results = stmt.all(cutoffDate.toISOString());
    
    const stats = {
      total_events: 0,
      login_success: 0,
      login_failure: 0,
      logout: 0,
      unique_ips: 0,
      unique_users: 0,
      period_days: days
    };
    
    results.forEach(row => {
      stats.total_events += row.count;
      stats[row.action] = row.count;
      stats.unique_ips = Math.max(stats.unique_ips, row.unique_ips);
      stats.unique_users = Math.max(stats.unique_users, row.unique_users);
    });
    
    return stats;
  }

  /**
   * Get suspicious activity (multiple failed attempts from same IP)
   * @param {number} threshold - Minimum failed attempts to flag
   * @param {number} timeWindowMinutes - Time window in minutes
   * @returns {Array} Array of suspicious IPs with attempt counts
   */
  getSuspiciousActivity(threshold = 10, timeWindowMinutes = 60) {
    const cutoffTime = new Date(Date.now() - (timeWindowMinutes * 60 * 1000));
    
    const stmt = this.db.prepare(`
      SELECT 
        ip_address,
        COUNT(*) as failed_attempts,
        MAX(timestamp) as last_attempt
      FROM audit_logs 
      WHERE action = 'login_failure' 
        AND timestamp >= ?
      GROUP BY ip_address
      HAVING COUNT(*) >= ?
      ORDER BY failed_attempts DESC
    `);
    
    return stmt.all(cutoffTime.toISOString(), threshold);
  }
}

module.exports = AuditLog;
