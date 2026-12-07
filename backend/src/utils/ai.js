// Rule-based "AI" helpers with sensible fallbacks – no external AI API needed.
// If you connect an LLM later, keep the same function signatures and let officers override every suggestion.
function classify(text = '') {
  const t = text.toLowerCase();
  const rules = [
    [/hostel|room|mess|accommodation/, 'Hostel and Accommodation', 'Hostel Administration'],
    [/exam|result|marks|grade/, 'Examination and Results', 'Examination Cell'],
    [/bus|transport|vehicle/, 'Transport', 'Transport Office'],
    [/fee|scholarship|payment/, 'Fees and Scholarships', 'Accounts & Scholarships'],
    [/harass|discrimin|ragging|bully/, 'Harassment and Discrimination', 'Student Welfare'],
    [/water|electric|wifi|internet|repair|broken|facility|classroom|lab/, 'Infrastructure and Facilities', 'Facilities & Maintenance'],
    [/teacher|faculty|class|lecture|course/, 'Academic Issues', 'Academic Office'],
  ];
  for (const [re, cat, dept] of rules) if (re.test(t)) return { category: cat, department: dept };
  return { category: 'Other', department: 'Administration' };
}
function detectPriority(text = '') {
  const t = text.toLowerCase();
  if (/harass|ragging|danger|emergency|safety|discrimin/.test(t)) return 'Critical';
  if (/urgent|no water|no power|leak|broken/.test(t)) return 'High';
  return 'Medium';
}
function summarize(text = '') { return text.trim().slice(0, 140) + (text.trim().length > 140 ? '…' : ''); }
function findDuplicates(db, title) {
  const words = title.toLowerCase().split(/\W+/).filter(w => w.length > 3);
  if (!words.length) return [];
  const all = db.prepare('SELECT id, tracking_id, title FROM grievances').all();
  return all.filter(g => words.some(w => g.title.toLowerCase().includes(w))).slice(0, 3);
}
module.exports = { classify, detectPriority, summarize, findDuplicates };
