// ResolveX API client – use this to connect the frontend to backend/ (http://localhost:5000)
// Include in index.html BEFORE app.js: <script src="api.js"></script>
const API_BASE = 'http://localhost:5000/api';
function apiToken() { return localStorage.getItem('resolvex_token') || ''; }
async function api(path, options = {}) {
  const res = await fetch(API_BASE + path, { ...options, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiToken(), ...(options.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
const ResolveXAPI = {
  async login(email, password) { const d = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); localStorage.setItem('resolvex_token', d.token); return d; },
  async register(name, email, password, role) { const d = await api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, role }) }); localStorage.setItem('resolvex_token', d.token); return d; },
  submit: (complaint) => api('/grievances', { method: 'POST', body: JSON.stringify(complaint) }),
  list: (q = '') => api('/grievances' + q),
  track: (id) => api('/grievances/track/' + encodeURIComponent(id)),
  updateStatus: (id, status, note, officerId) => api(`/grievances/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note, officerId }) }),
  addRemark: (id, message, isInternal) => api(`/grievances/${id}/updates`, { method: 'POST', body: JSON.stringify({ message, isInternal }) }),
  feedback: (id, rating, comment, reopen) => api(`/grievances/${id}/feedback`, { method: 'POST', body: JSON.stringify({ rating, comment, reopen }) }),
  notifications: () => api('/notifications'),
  adminStats: () => api('/admin/stats'),
};
