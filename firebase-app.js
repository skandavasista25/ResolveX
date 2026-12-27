// ResolveX – Firebase data layer (Auth + Firestore + Storage), loaded from the official Firebase CDN.
// Firebase is the backend: Auth for login, Firestore for grievances, Storage for attachments.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, doc, setDoc, getDoc, getDocs, updateDoc, query, where, orderBy, serverTimestamp, arrayUnion } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const STATUSES = ["Submitted","Acknowledged","Under Review","Assigned","In Progress","Awaiting User Response","Resolved","Closed","Reopened","Escalated"];

export async function fbRegister(name, email, password, role = "Student") {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  // Public registration is Student/Faculty only – Officer/Admin roles are set by an Admin in Firestore (users/{uid}.role)
  const safeRole = ["Student","Faculty"].includes(role) ? role : "Student";
  await setDoc(doc(db, "users", cred.user.uid), { name, email, role: safeRole, createdAt: serverTimestamp() });
  return cred.user;
}
export const fbLogin = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const fbLogout = () => signOut(auth);
export const fbResetPassword = (email) => sendPasswordResetEmail(auth, email);
export const fbOnUser = (cb) => onAuthStateChanged(auth, cb);
export async function fbUserProfile(uid) { const s = await getDoc(doc(db, "users", uid)); return s.exists() ? { uid, ...s.data() } : null; }

function trackingId() { return "RVX-" + new Date().getFullYear() + "-" + String(Date.now()).slice(-4); }

export async function fbSubmitGrievance(data, file) {
  const user = auth.currentUser;
  const id = trackingId();
  let attachmentUrl = "", attachmentWarning = "";
  if (file) {
    try { const r = ref(storage, `grievances/${id}/${file.name}`); await uploadBytes(r, file); attachmentUrl = await getDownloadURL(r); }
    catch (e) { attachmentWarning = "Complaint submitted, but the attachment could not be uploaded (" + e.message + ")."; }
  }
  const payload = { trackingId: id, userId: user ? user.uid : null, isAnonymous: !!data.isAnonymous,
    title: data.title, description: data.description, category: data.category, department: data.department,
    location: data.location || "", incidentDate: data.incidentDate || "", priority: data.priority || "Medium",
    status: "Submitted", officer: "", attachmentUrl, isDemo: !!data.isDemo, expectedResolutionDate: new Date(Date.now() + 7 * 864e5).toISOString().slice(0,10),
    timeline: [{ status: "Submitted", note: "Complaint submitted", at: new Date().toLocaleString() }],
    remarks: [], feedback: null, createdAt: serverTimestamp() };
  const refDoc = await addDoc(collection(db, "grievances"), payload);
  if (user) await addDoc(collection(db, "notifications"), { userId: user.uid, type: "submission", message: `Complaint ${id} submitted successfully.`, grievanceId: refDoc.id, createdAt: serverTimestamp() });
  return { firestoreId: refDoc.id, trackingId: id, attachmentWarning };
}
export async function fbTrack(id) {
  const q = query(collection(db, "grievances"), where("trackingId", "==", id.trim().toUpperCase()));
  const snap = await getDocs(q);
  return snap.empty ? null : { firestoreId: snap.docs[0].id, ...snap.docs[0].data() };
}
export async function fbListMine() {
  const user = auth.currentUser; if (!user) return [];
  const profile = await fbUserProfile(user.uid);
  const snap = await getDocs(query(collection(db, "grievances"), orderBy("createdAt", "desc")));
  const all = snap.docs.map(d => ({ firestoreId: d.id, ...d.data() }));
  if (profile && ["Admin","Officer"].includes(profile.role)) return all;
  return all.filter(g => g.userId === user.uid);
}
// Officer/Admin only in the UI + Firestore rules – this is how progress moves to the next stage in Firebase.
export async function fbUpdateStatus(firestoreId, status, note, officer = "") {
  if (!STATUSES.includes(status)) throw new Error("Invalid status");
  const refDoc = doc(db, "grievances", firestoreId);
  const snap = await getDoc(refDoc); if (!snap.exists()) throw new Error("Not found");
  await updateDoc(refDoc, { status, officer, timeline: arrayUnion({ status, note: note || ("Status changed to " + status), at: new Date().toLocaleString() }) });
  const g = snap.data();
  if (g.userId) await addDoc(collection(db, "notifications"), { userId: g.userId, type: "status_change", message: `Complaint ${g.trackingId} is now ${status}.`, grievanceId: firestoreId, createdAt: serverTimestamp() });
}
export async function fbAddRemark(firestoreId, text) {
  const user = auth.currentUser;
  await updateDoc(doc(db, "grievances", firestoreId), { remarks: arrayUnion({ by: user ? user.email : "Guest", text, at: new Date().toLocaleString() }) });
}
