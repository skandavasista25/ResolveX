const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db, audit } = require('../db');
const { auth } = require('../middleware/auth');
const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

function tokenFor(u) {
  return jwt.sign({ id: u.id, email: u.email, role: u.role, name: u.name }, SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}
// Public registration is Student/Faculty ONLY. Officer/Admin are created by an Admin (see admin routes).
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  const role = ['Student', 'Faculty'].includes(req.body.role) ? req.body.role : 'Student';
  if (!name || !email || !password || password.length < 6) return res.status(400).json({ error: 'Name, email and a 6+ character password are required' });
  if (db.prepare('SELECT id FROM users WHERE email=?').get(email.toLowerCase())) return res.status(409).json({ error: 'Account already exists' });
  const hash = await bcrypt.hash(password, 10);
  const info = db.prepare('INSERT INTO users (name,email,password_hash,role,is_verified) VALUES (?,?,?,?,1)').run(name, email.toLowerCase(), hash, role);
  const user = { id: info.lastInsertRowid, name, email: email.toLowerCase(), role };
  audit(user.id, 'REGISTER', 'users', user.id, role);
  res.status(201).json({ token: tokenFor(user), user });
});
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE email=?').get((email || '').toLowerCase());
  if (!u || !(await bcrypt.compare(password || '', u.password_hash))) return res.status(401).json({ error: 'Invalid email or password' });
  audit(u.id, 'LOGIN', 'users', u.id, '');
  res.json({ token: tokenFor(u), user: { id: u.id, name: u.name, email: u.email, role: u.role, department: u.department } });
});
router.get('/me', auth, (req, res) => {
  const u = db.prepare('SELECT id,name,email,role,department FROM users WHERE id=?').get(req.user.id);
  res.json({ user: u });
});
router.post('/forgot-password', (req, res) => {
  // Email delivery is not connected in this project build: never leak whether an account exists,
  // and never return a reset code in the API response. Connect an email provider to enable this.
  res.json({ message: 'If this email is registered, a reset link will be sent by the institution email system.' });
});
module.exports = router;
