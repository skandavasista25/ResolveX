# ResolveX — Institution Complaint & Grievance Tracking Portal

**SIH26264 · OOM Mini-Project · BMS College of Engineering, Bengaluru**

ResolveX is a web portal where students file institutional complaints, get a unique
reference ID instantly, and track resolution transparently through a 10-status
timeline — while officers and admins review, assign, update and resolve cases from
role-based dashboards.

**🔗 Live Website:** https://resolvex-6a83f.web.app

**Status:** ✅ Completed and deployed
**💻 Repository:** https://github.com/skandavasista25/ResolveX

---

## 🎯 Problem (SIH26264)

Institutions receive complaints about infrastructure, examinations, fees, hostel,
transport and more, but students usually cannot see whether their complaint was
received, who is handling it, or when it will be resolved. ResolveX makes the whole
lifecycle transparent: submit → track by ID → officer updates → feedback/reopen.

## ✨ Features

- **Landing page** — hero with live statistics from Firestore, How It Works,
  categories, features and FAQ (BMSCE branding, light/dark mode)
- **3-step complaint submission** — category/department selection with smart
  suggestion, duplicate warning, draft saving, anonymous reporting, optional
  attachment upload to Firebase Storage (max 5 MB; upload failure never blocks
  the complaint — you get a warning instead)
- **Track by reference ID** — public tracking with a visual status timeline,
  remarks, expected resolution date and overdue flag
- **10-status lifecycle** — Submitted → Acknowledged → Under Review → Assigned →
  In Progress → Awaiting User Response → Resolved → Closed, plus Reopened and
  Escalated
- **Role-based dashboards** — Student, Officer and Admin views; officers move
  cases through statuses with notes, admins see category/department analytics
  and resolution rate
- **Notifications** — in-app bell notifications on submission and updates
- **AI assistant panel** — rule-based guidance for filing and tracking
- **Feedback & reopen** — rate a resolved complaint or reopen it
- **Demo data tools** — one-click seed/remove of sample complaints for demonstration

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3 (navy design system `#101828` / `#315EFB` / `#F5F7FB`), Vanilla JavaScript (ES modules) |
| Authentication | Firebase Authentication (Email/Password) |
| Database | Cloud Firestore |
| File storage | Firebase Storage |
| Hosting | Firebase Hosting (Vercel also supported via `vercel.json`) |

No build step and no framework — the site is plain static files talking directly
to Firebase from the browser.

## 🗂️ Architecture & Data Model

```
index.html          Single-page UI (home / submit / track / login / dashboard)
styles.css          Complete design system, light + dark mode
app-firebase.js     UI logic: views, dashboards, charts, demo data, AI assistant
firebase-app.js     Data layer: Auth, grievance CRUD, status updates, uploads
firebase-config.js  Firebase web config for project resolvex-6a83f
firestore.rules     Firestore security rules (demo — see Security note)
storage.rules       Storage security rules (demo)
public/             Exact copy of the site files, used by Firebase Hosting
```

Firestore collections:

```
users/{uid}          name, email, role (Student / Faculty / Officer / Admin)
grievances/{id}      trackingId, title, description, category, department,
                     priority, status, officer, attachmentUrl, isDemo,
                     timeline[], remarks[], feedback, createdAt
notifications/{id}   userId, type, message, grievanceId, createdAt
```

## 🚀 Run Locally

The app uses ES modules, so it must be served over HTTP — **opening
`index.html` directly (`file://`) will not work.**

```powershell
cd resolvex-final
py -m http.server 8000
```

Then open http://localhost:8000/index.html

## 👤 Demo Accounts

| Role | Email | Password |
|---|---|---|
| Student | student@resolvex.demo | demo1234 |
| Officer | officer@resolvex.demo | demo1234 |
| Admin | admin@resolvex.demo | demo1234 |

These are **demo-only accounts**: clicking a demo login creates the account in
Firebase on first use. Public registration always creates a Student/Faculty
account; Officer/Admin roles are assigned in Firestore (`users/{uid}.role`).

## ☁️ Deploy (Firebase Hosting)

```powershell
npm install -g firebase-tools
firebase login        # use the Google account that owns project resolvex-6a83f
firebase deploy --only firestore:rules,hosting
# Add ,storage only if Firebase Storage is enabled on the project (Blaze plan)
```

Live at **https://resolvex-6a83f.web.app**. The `public/` folder is the deploy
copy — keep it in sync with the root site files before deploying.

Deploying on Vercel instead? Import the GitHub repo (static site, no build
command); `vercel.json` handles routing. Then add the Vercel domain under
Firebase Console → Authentication → Settings → **Authorized domains**, or login
fails with `auth/unauthorized-domain`.

## 🔐 Security Note (honest)

The included Firestore/Storage rules are **demo rules**, deliberately permissive
so the demo flow works end to end: grievances are publicly readable (that
is what makes track-by-ID work without login), any signed-in user can update a
complaint's status, and only demo-seeded complaints (`isDemo`) can be deleted.
For production, status updates must be restricted by checking the caller's
`users/{uid}.role`, tracking should require the reference ID plus a verification
detail, and demo accounts must be removed.

## 📌 Notes

- Attachment uploads require Firebase Storage to be enabled on the Firebase project. In the current free-tier deployment, complaint submission works normally and attachment upload is gracefully skipped with a warning if Storage is unavailable.
- Demo accounts and demo data are included only for trying the portal quickly.

## 👨‍💻 Author

**Skanda Vasista H A** — B.E. Computer Science Engineering, BMS College of
Engineering, Bengaluru · GitHub: [@skandavasista25](https://github.com/skandavasista25)

*Built for SIH26264: making every student complaint visible, trackable and accountable.*
