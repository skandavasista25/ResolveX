# ResolveX – COMPLETE PROJECT – How to run (ONE command)

This version is fully integrated: the main website (index.html) runs directly on
Firebase Authentication + Firestore + Storage (project: resolvex-6a83f).
No separate backend server and no localStorage demo – everything is live Firebase.

## Before first run (Firebase Console – one time)
console.firebase.google.com > resolvex-6a83f
1. Build > Authentication > Sign-in method > Email/Password = Enabled
2. Build > Firestore Database = Created (test mode is fine for demo)
3. Build > Storage = Started
4. (Optional) Publish firestore.rules / storage.rules from this folder

## Run
```bash
cd resolvex-complete
python3 -m http.server 8000
```
Windows: `py -m http.server 8000`  |  Mac/Linux: `python3 -m http.server 8000`

Open: **http://localhost:8000/index.html**
Stop: Ctrl + C in the terminal

> Do NOT double-click index.html – Firebase modules only load over http://localhost

## Demo flow to show
1. Click a Demo button on the Login page (Student / Officer / Admin).
   First click CREATES that demo account in your Firebase (password demo1234), next clicks log in.
2. As Student: Submit a complaint -> you get an RVX tracking ID -> it is saved in Firestore.
3. Track it on the Track page (timeline shows Submitted).
4. Logout, login as Officer demo -> Dashboard -> open the complaint -> Update Status to In Progress, then Resolved.
   (This is how progress moves – only Officer/Admin can do it.)
5. Login as Student again -> Track -> give feedback / Close, or Reopen.
6. Login as Admin demo -> Dashboard shows live analytics from Firestore.
7. Proof for viva: Firebase Console > Authentication (users) and Firestore > grievances (documents).

## Optional: Node/Express backend
The `backend/` folder is the alternative Express + SQLite backend from the earlier version.
You do NOT need it for the Firebase complete run above. Run it only if your teacher asks for a custom backend:
`cd backend && npm install && npm run seed && npm start`
