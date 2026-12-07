import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import { getAnalytics, isSupported as isAnalyticsSupported } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-analytics.js";
import {
  getAuth,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  initializeFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured()) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = initializeFirestore(app, {
    experimentalForceLongPolling: true
  });
  if (firebaseConfig.measurementId) {
    isAnalyticsSupported()
      .then((ok) => { if (ok) getAnalytics(app); })
      .catch(() => {});
  }
}

export { isFirebaseConfigured };

export function onAuthChanged(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function ensureGuestLogin() {
  if (!auth) {
    throw new Error("Firebase is not configured yet. Please add your config in public/firebase-config.js.");
  }
  if (auth.currentUser) {
    return auth.currentUser;
  }
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export async function getStaffProfile(uid) {
  if (!db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid,
      name: data.name || "",
      email: data.email || "",
      role: data.role || "doctor"
    };
  } catch (err) {
    if (err?.code === "unavailable" || /offline/i.test(err?.message || "")) {
      throw new Error(
        "Cannot reach Cloud Firestore (client offline). Confirm Firestore Database is created in Firebase Console (sandhyas-clinc) and disable any ad-blocker/VPN blocking firestore.googleapis.com."
      );
    }
    throw err;
  }
}

export async function loginStaff(email, password) {
  if (!auth || !db) {
    throw new Error("Firebase is not configured yet.");
  }
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await getStaffProfile(cred.user.uid);
  if (!profile) {
    await signOut(auth);
    throw new Error("This account does not have Admin or Doctor access.");
  }
  return { user: cred.user, profile };
}

export async function registerStaff({ name, email, password, role, inviteCode }) {
  if (!auth || !db) {
    throw new Error("Firebase is not configured yet.");
  }
  if (!["admin", "doctor"].includes(role)) {
    throw new Error("Invalid role selected.");
  }

  const cleanEmail = email.trim();
  let cred;
  let isNewAuthUser = true;

  try {
    cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  } catch (authErr) {
    if (authErr?.code !== "auth/email-already-in-use") {
      throw authErr;
    }
    // Recover if an earlier attempt created the Auth user before Firestore profile/rules existed
    isNewAuthUser = false;
    try {
      cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    } catch {
      throw new Error("This email is already registered. Please sign in on the Login tab.");
    }
    const existingProfile = await getStaffProfile(cred.user.uid);
    if (existingProfile) {
      await signOut(auth);
      throw new Error("This account is already registered. Please sign in on the Login tab.");
    }
  }

  try {
    await setDoc(doc(db, "users", cred.user.uid), {
      name: name.trim(),
      email: cleanEmail.toLowerCase(),
      role,
      inviteCode: inviteCode.trim(),
      createdAt: serverTimestamp()
    });
  } catch (err) {
    if (isNewAuthUser) {
      try {
        await cred.user.delete();
      } catch {
        await signOut(auth);
      }
    } else {
      await signOut(auth);
    }
    if (err?.code === "permission-denied") {
      throw new Error("Invalid clinic invite code. Please check with the clinic administrator.");
    }
    throw err;
  }
  return {
    user: cred.user,
    profile: { uid: cred.user.uid, name: name.trim(), email: cleanEmail.toLowerCase(), role }
  };
}

export async function logoutUser() {
  if (!auth) return;
  await signOut(auth);
}

export async function submitAppointment({ name, phone, service, preferredDate, consultationType, message }) {
  if (!auth || !db) {
    throw new Error("Firebase is not configured yet.");
  }
  const user = await ensureGuestLogin();
  const payload = {
    name: name.trim(),
    phone: phone.trim(),
    service,
    preferredDate,
    consultationType: consultationType === "online" ? "online" : "offline",
    message: (message || "").trim(),
    status: "pending",
    guestUid: user.uid,
    createdAt: serverTimestamp()
  };
  const docRef = await addDoc(collection(db, "appointments"), payload);
  return docRef.id;
}

export function subscribeGuestAppointments(uid, callback, onError) {
  if (!db || !uid) return () => {};
  const q = query(
    collection(db, "appointments"),
    where("guestUid", "==", uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      callback(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export function subscribeAllAppointments(callback, onError) {
  if (!db) return () => {};
  const q = query(collection(db, "appointments"), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function updateAppointmentStatus(id, status) {
  if (!db) return;
  await updateDoc(doc(db, "appointments", id), { status });
}

export async function deleteAppointment(id) {
  if (!db) return;
  await deleteDoc(doc(db, "appointments", id));
}
