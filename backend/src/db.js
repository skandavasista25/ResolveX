// Database layer – uses Node's built-in SQLite (Node >= 22, no native dependency to install).
// For production with PostgreSQL, use database/schema.sql – the table names/columns are identical.
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DB_FILE = process.env.DB_FILE || path.join(__dirname, '..', 'database', 'resolvex.db');
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new DatabaseSync(DB_FILE);

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('Student','Faculty','Officer','Admin')),
  department TEXT, is_verified INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL, officer_id INTEGER REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS grievances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tracking_id TEXT UNIQUE NOT NULL,
  user_id INTEGER REFERENCES users(id),
  is_anonymous INTEGER DEFAULT 0,
  title TEXT NOT NULL, description TEXT NOT NULL, summary TEXT,
  category TEXT NOT NULL, department TEXT NOT NULL, location TEXT,
  incident_date TEXT, priority TEXT DEFAULT 'Medium',
  status TEXT DEFAULT 'Submitted',
  assigned_officer_id INTEGER REFERENCES users(id),
  contact_preference TEXT DEFAULT 'In-app',
  expected_resolution_date TEXT,
  resolution_details TEXT,
  created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS complaint_attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, grievance_id INTEGER REFERENCES grievances(id),
  file_name TEXT, file_path TEXT, uploaded_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS complaint_updates (
  id INTEGER PRIMARY KEY AUTOINCREMENT, grievance_id INTEGER REFERENCES grievances(id),
  author_id INTEGER REFERENCES users(id), message TEXT NOT NULL,
  is_internal INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT, grievance_id INTEGER REFERENCES grievances(id),
  old_status TEXT, new_status TEXT NOT NULL, note TEXT,
  changed_by INTEGER REFERENCES users(id), created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id),
  type TEXT, message TEXT NOT NULL, grievance_id INTEGER,
  is_read INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT, grievance_id INTEGER UNIQUE REFERENCES grievances(id),
  user_id INTEGER REFERENCES users(id), rating INTEGER CHECK(rating BETWEEN 1 AND 5),
  comment TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, action TEXT NOT NULL,
  entity TEXT, entity_id INTEGER, details TEXT, created_at TEXT DEFAULT (datetime('now'))
);
`);

function audit(userId, action, entity, entityId, details) {
  db.prepare('INSERT INTO audit_logs (user_id,action,entity,entity_id,details) VALUES (?,?,?,?,?)')
    .run(userId || null, action, entity || null, entityId || null, details || null);
}
function notify(userId, type, message, grievanceId) {
  if (!userId) return;
  db.prepare('INSERT INTO notifications (user_id,type,message,grievance_id) VALUES (?,?,?,?)')
    .run(userId, type, message, grievanceId || null);
}
module.exports = { db, audit, notify };
