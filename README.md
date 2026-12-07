# ResolveX – Smart Institution Grievance & Complaint Management Portal
SIH Problem Statement: SIH26264 – Institution-Related Complaint & Grievance Tracking Portal

A complete, standalone website code copy of ResolveX. No build step or server is required.

## How to run
1. Unzip this folder.
2. Open `index.html` in any modern browser.
   - OR run a local server: `python3 -m http.server 8000` and open http://localhost:8000

## Demo accounts (shown on the Login screen in the app)
- Student:  student@resolvex.demo / demo1234
- Officer:  officer@resolvex.demo / demo1234
- Admin:    admin@resolvex.demo / demo1234
You can also register a new Student/Faculty account in the app.

## What is included
- Landing page: hero "Your Voice Matters. We Make Institutions Better.", How It Works, Features, Categories, Privacy, FAQ
- Role-based login/register (Student/Faculty, Grievance Officer, Administrator)
- Student dashboard, Officer dashboard, Administrator analytics dashboard
- 3-step Submit Grievance with categories, department, priority, anonymous option, smart category/priority suggestion, duplicate warning, draft saving
- Track Complaint by ID with the 10-status flow:
  Submitted → Acknowledged → Under Review → Assigned → In Progress → Awaiting User Response → Resolved → Closed, plus Reopened and Escalated
- Notifications, remarks/communication, internal officer notes, feedback & reopen
- AI Assistant panel (rule-based, works offline, with fallbacks)
- Data is saved in the browser (localStorage) – dashboards and statistics are calculated from those actual records.

## Files
- `index.html` – all pages/views markup
- `styles.css` – ResolveX design system (navy / indigo / white / cyan, light default + dark mode)
- `app.js` – all application logic, roles, workflow, charts, storage

## Note
This is the standalone code version for submission/demo. The live ResolveX app in Muse additionally uses a hosted backend/database.
