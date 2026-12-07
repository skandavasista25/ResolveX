const express = require('express');
const bcrypt = require('bcryptjs');
const { db, audit } = require('../db');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();
router.use(auth, requireRole('Admin'));

router.get('/stats', (req, res) => {
  const all = db.prepare('SELECT * FROM grievances').all();
  const resolved = all.filter(g => ['Resolved', 'Closed'].includes(g.status));
  const overdue = all.filter(g => !['Resolved', 'Closed'].includes(g.status) && g.expected_resolution_date && g.expected_resolution_date < new Date().toISOString().slice(0, 10));
  const by = (k) => { const m = {}; all.forEach(g => m[g[k]] = (m[g[k]] || 0) + 1); return m; };
  const fb = db.prepare('SELECT AVG(rating) a, COUNT(*) c FROM feedback').get();
  res.json({ total: all.length, resolved: resolved.length, pending: all.length - resolved.length, overdue: overdue.length,
    resolutionRate: all.length ? Math.round(resolved.length / all.length * 100) : 0,
    byCategory: by('category'), byDepartment: by('department'), byStatus: by('status'),
    satisfaction: fb.c ? Number(fb.a).toFixed(1) : null });
});
router.get('/users', (req, res) => res.json({ users: db.prepare('SELECT id,name,email,role,department FROM users ORDER BY id').all() }));
// Grant Officer/Admin – only an existing Admin can do this (prevents public role escalation)
router.patch('/users/:id/role', async (req, res) => {
  const { role, department } = req.body || {};
  if (!['Student', 'Faculty', 'Officer', 'Admin'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  db.prepare('UPDATE users SET role=?, department=COALESCE(?,department) WHERE id=?').run(role, department || null, Number(req.params.id));
  audit(req.user.id, 'ROLE_CHANGE', 'users', Number(req.params.id), role);
  res.json({ ok: true });
});
router.post('/users', async (req, res) => { // Admin creates Officer/Admin accounts
  const { name, email, password, role, department } = req.body || {};
  if (!['Officer', 'Admin'].includes(role)) return res.status(400).json({ error: 'Use /register for Student/Faculty' });
  const hash = await bcrypt.hash(password || 'demo1234', 10);
  const info = db.prepare('INSERT INTO users (name,email,password_hash,role,department,is_verified) VALUES (?,?,?,?,?,1)').run(name, email.toLowerCase(), hash, role, department || null);
  res.status(201).json({ user: { id: info.lastInsertRowid, name, email, role } });
});
router.get('/departments', (req, res) => res.json({ departments: db.prepare('SELECT * FROM departments').all() }));
router.post('/departments', (req, res) => { db.prepare('INSERT OR IGNORE INTO departments (name) VALUES (?)').run(req.body.name); res.status(201).json({ ok: true }); });
router.get('/audit-logs', (req, res) => res.json({ logs: db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 200').all() }));
module.exports = router;
