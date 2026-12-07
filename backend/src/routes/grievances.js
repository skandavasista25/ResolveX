const express = require('express');
const multer = require('multer');
const path = require('path');
const { db, audit, notify } = require('../db');
const { auth, requireRole } = require('../middleware/auth');
const { classify, detectPriority, summarize, findDuplicates } = require('../utils/ai');
const router = express.Router();

const STATUSES = ['Submitted','Acknowledged','Under Review','Assigned','In Progress','Awaiting User Response','Resolved','Closed','Reopened','Escalated'];
const upload = multer({ dest: path.join(__dirname, '..', '..', 'uploads'), limits: { fileSize: 5 * 1024 * 1024 } });

function nextTrackingId() {
  const year = new Date().getFullYear();
  const row = db.prepare("SELECT COUNT(*) c FROM grievances").get();
  return `RVX-${year}-${String(row.c + 1).padStart(4, '0')}`;
}
function canSee(req, g) {
  if (req.user.role === 'Admin') return true;
  if (req.user.role === 'Officer') return true; // officers see their department queue in this project build
  return g.user_id === req.user.id;
}

// CREATE – Student/Faculty (also used for anonymous: user_id stored, name hidden in responses)
router.post('/', auth, upload.single('attachment'), (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.description || b.description.length < 20) return res.status(400).json({ error: 'Title and a description of 20+ characters are required' });
  const suggestion = classify(b.title + ' ' + b.description);
  const category = b.category || suggestion.category;
  const department = b.department || suggestion.department;
  const priority = b.priority || detectPriority(b.title + ' ' + b.description);
  const duplicates = findDuplicates(db, b.title);
  const trackingId = nextTrackingId();
  const expected = new Date(Date.now() + (Number(process.env.ESCALATION_DAYS || 7)) * 864e5).toISOString().slice(0, 10);
  const info = db.prepare(`INSERT INTO grievances (tracking_id,user_id,is_anonymous,title,description,summary,category,department,location,incident_date,priority,contact_preference,expected_resolution_date)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(trackingId, req.user.id, b.isAnonymous ? 1 : 0, b.title, b.description, summarize(b.description), category, department, b.location || '', b.incidentDate || '', priority, b.contactPreference || 'In-app', expected);
  const gid = info.lastInsertRowid;
  if (req.file) db.prepare('INSERT INTO complaint_attachments (grievance_id,file_name,file_path) VALUES (?,?,?)').run(gid, req.file.originalname, req.file.path);
  db.prepare('INSERT INTO status_history (grievance_id,new_status,note,changed_by) VALUES (?,?,?,?)').run(gid, 'Submitted', 'Complaint submitted', req.user.id);
  notify(req.user.id, 'submission', `Complaint ${trackingId} submitted successfully.`, gid);
  audit(req.user.id, 'CREATE', 'grievances', gid, trackingId);
  res.status(201).json({ grievance: getOne(gid), suggestion, duplicates });
});

function getOne(id) {
  const g = db.prepare('SELECT * FROM grievances WHERE id=?').get(id);
  if (!g) return null;
  g.timeline = db.prepare('SELECT * FROM status_history WHERE grievance_id=? ORDER BY id').all(id);
  g.updates = db.prepare('SELECT * FROM complaint_updates WHERE grievance_id=? ORDER BY id').all(id);
  g.attachments = db.prepare('SELECT * FROM complaint_attachments WHERE grievance_id=?').all(id);
  g.feedback = db.prepare('SELECT * FROM feedback WHERE grievance_id=?').get(id) || null;
  if (g.is_anonymous) g.reporter_name = 'Anonymous';
  return g;
}

// LIST – role-filtered, with search + status/category filters
router.get('/', auth, (req, res) => {
  let list = db.prepare('SELECT * FROM grievances ORDER BY id DESC').all();
  if (!['Admin', 'Officer'].includes(req.user.role)) list = list.filter(g => g.user_id === req.user.id);
  if (req.query.status) list = list.filter(g => g.status === req.query.status);
  if (req.query.category) list = list.filter(g => g.category === req.query.category);
  if (req.query.search) { const q = req.query.search.toLowerCase(); list = list.filter(g => (g.title + g.tracking_id + g.category).toLowerCase().includes(q)); }
  list.forEach(g => { if (g.is_anonymous && req.user.role !== 'Admin') delete g.user_id; });
  res.json({ grievances: list });
});

// TRACK – public by tracking ID (limited fields, no internal notes)
router.get('/track/:trackingId', (req, res) => {
  const g = db.prepare('SELECT * FROM grievances WHERE tracking_id=?').get(req.params.trackingId.toUpperCase());
  if (!g) return res.status(404).json({ error: 'No complaint found with that ID' });
  const full = getOne(g.id);
  full.updates = full.updates.filter(u => !u.is_internal);
  delete full.user_id;
  res.json({ grievance: full });
});

// DETAIL
router.get('/:id', auth, (req, res) => {
  const g = getOne(Number(req.params.id));
  if (!g) return res.status(404).json({ error: 'Not found' });
  if (!canSee(req, g)) return res.status(403).json({ error: 'Not your complaint' });
  if (g.is_anonymous && req.user.role !== 'Admin') delete g.user_id;
  res.json({ grievance: g });
});

// UPDATE STATUS – Officer/Admin only. This is how progress moves to the next stage.
router.patch('/:id/status', auth, requireRole('Officer', 'Admin'), (req, res) => {
  const { status, note, officerId, resolutionDetails } = req.body || {};
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status', allowed: STATUSES });
  const g = db.prepare('SELECT * FROM grievances WHERE id=?').get(Number(req.params.id));
  if (!g) return res.status(404).json({ error: 'Not found' });
  db.prepare("UPDATE grievances SET status=?, assigned_officer_id=COALESCE(?,assigned_officer_id), resolution_details=COALESCE(?,resolution_details), updated_at=datetime('now') WHERE id=?")
    .run(status, officerId || null, resolutionDetails || null, g.id);
  db.prepare('INSERT INTO status_history (grievance_id,old_status,new_status,note,changed_by) VALUES (?,?,?,?,?)').run(g.id, g.status, status, note || '', req.user.id);
  notify(g.user_id, 'status_change', `Complaint ${g.tracking_id} is now ${status}.`, g.id);
  audit(req.user.id, 'STATUS_CHANGE', 'grievances', g.id, `${g.status} -> ${status}`);
  res.json({ grievance: getOne(g.id) });
});

// ADD REMARK / MESSAGE (isInternal=1 is visible only to Officer/Admin)
router.post('/:id/updates', auth, (req, res) => {
  const g = db.prepare('SELECT * FROM grievances WHERE id=?').get(Number(req.params.id));
  if (!g) return res.status(404).json({ error: 'Not found' });
  if (!canSee(req, g)) return res.status(403).json({ error: 'Not your complaint' });
  const isInternal = req.body.isInternal && ['Officer', 'Admin'].includes(req.user.role) ? 1 : 0;
  db.prepare('INSERT INTO complaint_updates (grievance_id,author_id,message,is_internal) VALUES (?,?,?,?)').run(g.id, req.user.id, String(req.body.message || '').slice(0, 2000), isInternal);
  res.status(201).json({ grievance: getOne(g.id) });
});

// FEEDBACK + REOPEN
router.post('/:id/feedback', auth, (req, res) => {
  const g = db.prepare('SELECT * FROM grievances WHERE id=?').get(Number(req.params.id));
  if (!g || g.user_id !== req.user.id) return res.status(403).json({ error: 'Only the reporter can give feedback' });
  if (req.body.reopen) {
    db.prepare("UPDATE grievances SET status='Reopened' WHERE id=?").run(g.id);
    db.prepare('INSERT INTO status_history (grievance_id,old_status,new_status,note,changed_by) VALUES (?,?,?,?,?)').run(g.id, g.status, 'Reopened', 'Reopened by reporter', req.user.id);
    return res.json({ grievance: getOne(g.id) });
  }
  const rating = Math.min(5, Math.max(1, Number(req.body.rating || 5)));
  db.prepare('INSERT OR REPLACE INTO feedback (grievance_id,user_id,rating,comment) VALUES (?,?,?,?)').run(g.id, req.user.id, rating, req.body.comment || '');
  db.prepare("UPDATE grievances SET status='Closed' WHERE id=?").run(g.id);
  db.prepare('INSERT INTO status_history (grievance_id,old_status,new_status,note,changed_by) VALUES (?,?,?,?,?)').run(g.id, g.status, 'Closed', 'Feedback submitted', req.user.id);
  res.json({ grievance: getOne(g.id) });
});

// ESCALATE – Officer/Admin
router.post('/:id/escalate', auth, requireRole('Officer', 'Admin'), (req, res) => {
  const g = db.prepare('SELECT * FROM grievances WHERE id=?').get(Number(req.params.id));
  if (!g) return res.status(404).json({ error: 'Not found' });
  db.prepare("UPDATE grievances SET status='Escalated' WHERE id=?").run(g.id);
  db.prepare('INSERT INTO status_history (grievance_id,old_status,new_status,note,changed_by) VALUES (?,?,?,?,?)').run(g.id, g.status, 'Escalated', req.body.note || 'Escalated', req.user.id);
  audit(req.user.id, 'ESCALATE', 'grievances', g.id, g.tracking_id);
  res.json({ grievance: getOne(g.id) });
});

module.exports = router;
