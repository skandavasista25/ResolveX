# ResolveX – Firebase version (project: resolvex-6a83f)

Your Firebase config is now saved in `firebase-config.js` and wired in `firebase-app.js`.
Analytics (getAnalytics) is NOT used in the browser code – it is optional and not needed for Auth/Firestore/Storage.

## What YOU still must check in the Firebase Console (console.firebase.google.com > resolvex-6a83f)
1. Build > Authentication > Sign-in method > **Email/Password = Enabled**
2. Build > Firestore Database > **Database created** (test mode is fine for demo)
3. Build > Storage > **Get started done**
4. Optional for demo: Firestore > Rules – publish `firestore.rules` from this folder, and Storage > Rules – publish `storage.rules`.

## How to run & demo the Firebase model
Firebase code uses ES modules, so do NOT double-click the file. Run a local server in the `resolvex` folder:
```bash
python3 -m http.server 8000
# open http://localhost:8000/firebase-test.html
```
On that page you can, live against YOUR Firebase project:
1. Register a new user (creates a real Firebase Authentication user + a `users` document in Firestore)
2. Login / Logout
3. Submit a complaint (creates a `grievances` document, returns a tracking ID, uploads go to Storage)
4. Track it by ID (reads Firestore)

Then open the Firebase Console > Authentication to show the user, and Firestore > Data > grievances to show the complaint document – this is the best viva/SIH demo proof.

## Files added
- `firebase-config.js` – your project's web config
- `firebase-app.js` – Auth, Firestore & Storage functions: fbRegister, fbLogin, fbLogout, fbResetPassword, fbSubmitGrievance, fbTrack, fbListMine, fbUpdateStatus (officer progress), fbAddRemark
- `firebase-test.html` – simple live test/demo page for the functions above
- `firestore.rules`, `storage.rules` – demo rules to publish

## Important notes
- The old demo accounts (student@resolvex.demo / demo1234 etc.) were for the LOCAL version only. In Firebase, accounts exist only after you Register them on firebase-test.html, or create them in Console > Authentication > Add user.
- Roles: new registrations are Student/Faculty. To make an Officer/Admin in Firebase, edit that user's document in Firestore > users > {uid} and set `role` to `Officer` or `Admin`.
- The main `index.html` / `app.js` still runs the offline localStorage demo. `firebase-app.js` is the Firebase data layer with the same operations, ready to be swapped in – the test page proves the connection end-to-end.
