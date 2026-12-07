const express = require('express');
const { db } = require('../db');
const { auth } = require('../middleware/auth');
const router = express.Router();
router.use(auth);
router.get('/', (req, res) => res.json({ notifications: db.prepare('SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100').all(req.user.id) }));
router.patch('/:id/read', (req, res) => { db.prepare('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?').run(Number(req.params.id), req.user.id); res.json({ ok: true }); });
module.exports = router;
