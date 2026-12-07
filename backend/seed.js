// Run once: npm run seed  – creates demo accounts, departments and sample complaints.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db } = require('./src/db');
(async () => {
  const hash = await bcrypt.hash('demo1234', 10);
  const mk = (name, email, role, dept) => {
    db.prepare('INSERT OR IGNORE INTO users (name,email,password_hash,role,department,is_verified) VALUES (?,?,?,?,?,1)').run(name, email, hash, role, dept || null);
    return db.prepare('SELECT * FROM users WHERE email=?').get(email);
  };
  const student = mk('Demo Student', 'student@resolvex.demo', 'Student');
  const officer = mk('Demo Officer', 'officer@resolvex.demo', 'Officer', 'Facilities & Maintenance');
  mk('Demo Admin', 'admin@resolvex.demo', 'Admin');
  ['Academic Office','Facilities & Maintenance','Hostel Administration','Transport Office','Examination Cell','Human Resources','Administration','Accounts & Scholarships','Student Welfare']
    .forEach(d => db.prepare('INSERT OR IGNORE INTO departments (name) VALUES (?)').run(d));
  const samples = [
    ['No water in Hostel Block B','Water supply has stopped since morning in Block B washrooms.','Infrastructure and Facilities','Facilities & Maintenance','High','In Progress'],
    ['Delay in exam results','Semester results are not published even after 45 days.','Examination and Results','Examination Cell','Medium','Under Review'],
    ['Scholarship amount not credited','Approved scholarship amount is not credited to my account.','Fees and Scholarships','Accounts & Scholarships','High','Acknowledged'],
  ];
  samples.forEach((s, i) => {
    const tid = `RVX-${new Date().getFullYear()}-${String(i + 1).padStart(4, '0')}`;
    const info = db.prepare(`INSERT OR IGNORE INTO grievances (tracking_id,user_id,title,description,category,department,priority,status,assigned_officer_id,expected_resolution_date)
      VALUES (?,?,?,?,?,?,?,?,?,date('now','+7 days'))`).run(tid, student.id, s[0], s[1], s[2], s[3], s[4], s[5], officer.id);
    if (info.changes) db.prepare('INSERT INTO status_history (grievance_id,new_status,note,changed_by) VALUES (?,?,?,?)').run(info.lastInsertRowid, s[5], 'Demo seed status', officer.id);
  });
  console.log('Seed done. Demo logins (password demo1234): student@ / officer@ / admin@resolvex.demo');
})();
