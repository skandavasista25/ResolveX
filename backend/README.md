# ResolveX Backend – What to do (step by step)

Stack: Node.js + Express (REST API), JWT authentication, bcrypt password hashing,
SQLite database (built into Node, zero setup) + PostgreSQL schema for production, Multer for attachments.

## 1. Install & run
```bash
cd backend
cp .env.example .env        # then change JWT_SECRET to a long random value
npm install
npm run seed                # creates demo accounts + departments + sample complaints
npm start                   # http://localhost:5000  – check http://localhost:5000/api/health
```

## 2. Demo accounts (password: demo1234)
student@resolvex.demo (Student) · officer@resolvex.demo (Officer) · admin@resolvex.demo (Admin)

## 3. Connect the frontend to this backend
The standalone frontend in the parent folder works offline with browser storage.
To use this real backend instead, include `../api.js` in index.html before app.js and
call the API functions in api.js (login, submit, track, updateStatus, etc.).
api.js already stores the JWT and sends it as `Authorization: Bearer <token>`.

## 4. Main API
| Method | Route | Who | What |
|---|---|---|---|
| POST | /api/auth/register | Public (Student/Faculty only) | Register |
| POST | /api/auth/login | Public | Login, returns JWT |
| GET | /api/auth/me | Logged in | Current user |
| POST | /api/grievances | Student/Faculty | Submit (smart category/priority, duplicate warning, tracking ID) |
| GET | /api/grievances | Logged in, role-filtered | List / search / filter |
| GET | /api/grievances/track/:id | Public | Track by ID with timeline |
| PATCH | /api/grievances/:id/status | Officer/Admin | **Move progress to next status** + timeline + notification + audit log |
| POST | /api/grievances/:id/updates | Reporter/Officer/Admin | Remark or internal note |
| POST | /api/grievances/:id/feedback | Reporter | Rating, close, or reopen |
| POST | /api/grievances/:id/escalate | Officer/Admin | Escalate |
| GET | /api/notifications | Logged in | In-app notifications |
| GET | /api/admin/stats | Admin | Analytics: totals, overdue, category/department/status, satisfaction |
| PATCH | /api/admin/users/:id/role | Admin | Grant Officer/Admin (public registration cannot) |
| GET | /api/admin/audit-logs | Admin | Audit trail |

## 5. How progress / tracking works in the backend
Submitted → Acknowledged → Under Review → Assigned → In Progress → Awaiting User Response → Resolved → Closed (+ Reopened, Escalated).
Only Officer/Admin can call PATCH /status. Every change writes a status_history row, a notification, and an audit_logs row – that is what the Track page timeline shows.

## 6. Security included
JWT auth, bcrypt hashing, role-based access (requireRole), anonymous complaints hide user_id from non-admins,
internal notes hidden on public tracking, rate limiting, input validation, audit logs.
Email is NOT connected: verification/reset are in-app only and reset codes are never returned by the API.
