require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 300 })); // basic rate limiting on public APIs
app.get('/api/health', (req, res) => res.json({ ok: true, app: 'ResolveX', problem: 'SIH26264' }));
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/grievances', require('./src/routes/grievances'));
app.use('/api/admin', require('./src/routes/admin'));
app.use('/api/notifications', require('./src/routes/notifications'));
// AI assistant – rule-based, never invents institutional policy
app.post('/api/assistant', (req, res) => {
  const q = String(req.body.message || '').toLowerCase();
  let a = 'Use Submit to file a complaint, then Track with your reference ID. Officers move the status forward.';
  if (q.includes('hostel')) a = 'Hostel issues go to Hostel Administration, category: Hostel and Accommodation.';
  else if (q.includes('exam') || q.includes('result')) a = 'Exam/result issues go to the Examination Cell, category: Examination and Results.';
  else if (q.includes('fee') || q.includes('scholarship')) a = 'Fees/scholarship issues go to Accounts & Scholarships.';
  else if (q.includes('track')) a = 'Go to Track, enter your ID like RVX-2026-0001, and you will see the full timeline.';
  else if (q.includes('anonymous')) a = 'You can submit anonymously. Your name is hidden from officers, but admin technical records may still identify you.';
  res.json({ reply: a });
});
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`ResolveX backend running on http://localhost:${PORT}`));
