/**
 * Database initialization module
 * Sets up SQLite database with users and audit logs tables
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Ensure database directory exists
const dbDir = path.join(__dirname);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'auth.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

/**
 * Initialize database tables
 */
function initializeDatabase() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'viewer')),
      failed_attempts INTEGER DEFAULT 0,
      locked_until INTEGER DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME DEFAULT NULL
    )
  `);

  // Audit logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      username TEXT,
      action TEXT NOT NULL CHECK (action IN ('login_success', 'login_failure', 'logout', 'password_change', 'user_created', 'user_deleted')),
      ip_address TEXT,
      user_agent TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
    )
  `);

  // Create indexes for performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_ip ON audit_logs(ip_address);
  `);

  console.log('Database initialized successfully');
}

/**
 * Create initial admin user if it doesn't exist
 * @param {string} username - Admin username
 * @param {string} passwordHash - Hashed password
 */
function createInitialAdmin(username, passwordHash) {
  const stmt = db.prepare('SELECT id FROM users WHERE username = ?');
  const existingUser = stmt.get(username);

  if (!existingUser) {
    const insertStmt = db.prepare(`
      INSERT INTO users (username, password_hash, role)
      VALUES (?, ?, 'admin')
    `);
    
    insertStmt.run(username, passwordHash);
    console.log(`Initial admin user '${username}' created`);
  } else {
    console.log(`Admin user '${username}' already exists`);
  }
}

/**
 * Get database instance
 * @returns {Database} SQLite database instance
 */
function getDatabase() {
  return db;
}

/**
 * Close database connection
 */
function closeDatabase() {
  db.close();
}

// Initialize database on module load
initializeDatabase();

module.exports = {
  getDatabase,
  createInitialAdmin,
  closeDatabase,
  initializeDatabase
};
