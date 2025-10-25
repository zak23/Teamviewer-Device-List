/**
 * User model for authentication
 * Handles user CRUD operations and authentication logic
 */

const bcrypt = require('bcrypt');
const { getDatabase } = require('../database/init');

class User {
  constructor() {
    this.db = getDatabase();
  }

  /**
   * Create a new user
   * @param {string} username - Username
   * @param {string} password - Plain text password
   * @param {string} role - User role (admin/viewer)
   * @returns {Object} Created user object
   */
  async createUser(username, password, role = 'viewer') {
    const passwordHash = await bcrypt.hash(password, 12);
    
    const stmt = this.db.prepare(`
      INSERT INTO users (username, password_hash, role)
      VALUES (?, ?, ?)
    `);
    
    const result = stmt.run(username, passwordHash, role);
    
    return {
      id: result.lastInsertRowid,
      username,
      role,
      created_at: new Date().toISOString()
    };
  }

  /**
   * Find user by username
   * @param {string} username - Username to find
   * @returns {Object|null} User object or null if not found
   */
  findByUsername(username) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE username = ?');
    return stmt.get(username);
  }

  /**
   * Find user by ID
   * @param {number} id - User ID
   * @returns {Object|null} User object or null if not found
   */
  findById(id) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id);
  }

  /**
   * Verify user password
   * @param {string} username - Username
   * @param {string} password - Plain text password
   * @returns {Object|null} User object if password is correct, null otherwise
   */
  async verifyPassword(username, password) {
    const user = this.findByUsername(username);
    if (!user) {
      return null;
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    return isValid ? user : null;
  }

  /**
   * Update user's last login timestamp
   * @param {number} userId - User ID
   */
  updateLastLogin(userId) {
    const stmt = this.db.prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?');
    stmt.run(userId);
  }

  /**
   * Increment failed login attempts
   * @param {string} username - Username
   * @returns {Object} Updated user object
   */
  incrementFailedAttempts(username) {
    const stmt = this.db.prepare(`
      UPDATE users 
      SET failed_attempts = failed_attempts + 1 
      WHERE username = ?
    `);
    stmt.run(username);
    
    return this.findByUsername(username);
  }

  /**
   * Lock user account
   * @param {string} username - Username
   * @param {number} lockDurationMinutes - Lock duration in minutes
   */
  lockAccount(username, lockDurationMinutes) {
    const lockUntil = Date.now() + (lockDurationMinutes * 60 * 1000);
    const stmt = this.db.prepare(`
      UPDATE users 
      SET locked_until = ? 
      WHERE username = ?
    `);
    stmt.run(lockUntil, username);
  }

  /**
   * Reset failed attempts and unlock account
   * @param {string} username - Username
   */
  resetFailedAttempts(username) {
    const stmt = this.db.prepare(`
      UPDATE users 
      SET failed_attempts = 0, locked_until = NULL 
      WHERE username = ?
    `);
    stmt.run(username);
  }

  /**
   * Check if account is locked
   * @param {string} username - Username
   * @returns {boolean} True if account is locked
   */
  isAccountLocked(username) {
    const user = this.findByUsername(username);
    if (!user || !user.locked_until) {
      return false;
    }
    
    return Date.now() < user.locked_until;
  }

  /**
   * Get all users (admin only)
   * @returns {Array} Array of user objects (without password hashes)
   */
  getAllUsers() {
    const stmt = this.db.prepare(`
      SELECT id, username, role, failed_attempts, locked_until, created_at, last_login
      FROM users
      ORDER BY created_at DESC
    `);
    return stmt.all();
  }

  /**
   * Delete user by ID
   * @param {number} userId - User ID
   * @returns {boolean} True if user was deleted
   */
  deleteUser(userId) {
    const stmt = this.db.prepare('DELETE FROM users WHERE id = ?');
    const result = stmt.run(userId);
    return result.changes > 0;
  }

  /**
   * Update user password
   * @param {number} userId - User ID
   * @param {string} newPassword - New plain text password
   */
  async updatePassword(userId, newPassword) {
    const passwordHash = await bcrypt.hash(newPassword, 12);
    const stmt = this.db.prepare(`
      UPDATE users 
      SET password_hash = ?, failed_attempts = 0, locked_until = NULL 
      WHERE id = ?
    `);
    stmt.run(passwordHash, userId);
  }

  /**
   * Update user role
   * @param {number} userId - User ID
   * @param {string} role - New role (admin/viewer)
   */
  updateRole(userId, role) {
    const stmt = this.db.prepare('UPDATE users SET role = ? WHERE id = ?');
    stmt.run(role, userId);
  }
}

module.exports = User;
