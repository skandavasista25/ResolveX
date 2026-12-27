# ResolveX — Demo & Viva Guide (Updated Final)

**Project:** SIH26264 Institution Complaint & Grievance Tracking Portal (OOM mini-project)
**Final folder/zip:** `resolvex-final` / `resolvex-final.zip`
**Live link:** https://resolvex-6a83f.web.app (after Firebase deploy)
**Repo:** github.com/skandavasista25/ResolveX

## Before the presentation (practice-run checklist)
- [ ] Deploy: `firebase login` (project-owner account) → `firebase deploy --only firestore:rules,storage,hosting`
- [ ] If using Vercel: add the Vercel domain in Firebase Console → Authentication → Settings → Authorized domains
- [ ] Open the live link once on the presentation laptop + phone
- [ ] Click all 3 demo logins once (Student/Officer/Admin) so the accounts exist in Firebase
- [ ] Login → **Load demo data** so hero statistics and dashboards are non-zero
- [ ] Submit one complaint **with a small attachment** to verify Storage upload
- [ ] Track that complaint by its reference ID in a private/incognito window
- [ ] Keep local backup ready: `py -m http.server 8000` in `resolvex-final` → http://localhost:8000

## 2-minute demo script
1. **Home** — problem statement (SIH26264), live stats, How It Works.
2. **Student demo login** → Submit a complaint in 3 steps (smart suggestion, attachment) → show reference ID.
3. **Track** — paste the ID, show the status timeline.
4. **Officer demo login** → open the complaint, move status Submitted → Under Review → In Progress → Resolved with a note.
5. **Student again** — notification + updated timeline → give feedback / close (mention reopen).
6. **Admin demo login** — analytics: category/department charts, resolution rate, overdue list.

## Status flow (10 statuses)
Submitted → Acknowledged → Under Review → Assigned → In Progress →
Awaiting User Response → Resolved → Closed · side states: Reopened, Escalated.

## Likely viva questions
- **Why Firebase?** Auth, Firestore and Storage in one managed backend; real-time data, no server to maintain for a mini-project. Frontend stays plain HTML/CSS/JS.
- **How is tracking public but data safe?** Demo rules allow read-by-ID for transparency; production would verify ID + a second detail and restrict updates by role (`users/{uid}.role`). Be honest: current rules are demo-permissive by design.
- **How do roles work?** Public registration = Student/Faculty only. Officer/Admin roles are set in Firestore; UI shows dashboards by role.
- **Attachment failure?** Upload is non-blocking — complaint still submits with a warning.
- **Anonymous complaints?** Supported at submission; userId is not attached.
- **OOP concepts used?** Encapsulation of the data layer (`firebase-app.js` API), abstraction of status lifecycle, modular separation of UI vs data, event-driven UI updates.
- **Future scope?** Role-enforced rules, email/SMS notifications, SLA escalation automation, multi-institution support, analytics export.

## Troubleshooting
- `auth/unauthorized-domain` → add the site's domain to Firebase Authorized domains.
- Login works locally but not live → you deployed an old copy; re-sync `public/` from root files and redeploy, hard-refresh (Ctrl+Shift+R).
- "Remove demo data" fails → deploy updated `firestore.rules` (only `isDemo` complaints are deletable).
- Blank page from double-clicking index.html → ES modules need HTTP; use the local server command above.
- Hero stats show zero → load demo data before presenting.
