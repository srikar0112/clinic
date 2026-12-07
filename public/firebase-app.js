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
import { firebaseConfig, firestoreDatabaseId, isFirebaseConfigured } from "./firebase-config.js";

let app = null;
let auth = null;

if (isFirebaseConfigured()) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  if (firebaseConfig.measurementId) {
    isAnalyticsSupported()
      .then((ok) => { if (ok) getAnalytics(app); })
      .catch(() => {});
  }
}

let resolvedDatabaseId = firestoreDatabaseId || "(default)";
const activePollers = new Set();

export { isFirebaseConfigured };

function notifyPollers() {
  activePollers.forEach((fn) => {
    try { fn(); } catch {}
  });
}

async function getIdTokenOrThrow() {
  if (!auth?.currentUser) {
    throw new Error("You must be signed in.");
  }
  return await auth.currentUser.getIdToken();
}

async function firestoreRestOnce(dbId, path, token, { method = "GET", body = null } = {}) {
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${encodeURIComponent(dbId)}/documents${path}`;
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
  } catch (netErr) {
    throw new Error(
      `Cannot reach firestore.googleapis.com (${netErr?.message || "network error"}). Check internet or disable ad-blocker/VPN.`
    );
  }

  if (res.status === 204) return null;

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const serverMsg = json?.error?.message || `HTTP ${res.status}`;
    const err = new Error(serverMsg);
    err.status = res.status;
    err.code = json?.error?.status || "";
    throw err;
  }
  return json;
}

async function firestoreRest(path, options = {}) {
  const token = await getIdTokenOrThrow();
  const candidates = [...new Set([resolvedDatabaseId, "(default)", "default", "clinic"])];
  let lastErr;
  for (const dbId of candidates) {
    try {
      const result = await firestoreRestOnce(dbId, path, token, options);
      resolvedDatabaseId = dbId;
      return result;
    } catch (err) {
      lastErr = err;
      if (err.status === 404 && /database .* does not exist/i.test(err.message)) {
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

function decodeAppointment(docObj) {
  const f = docObj.fields || {};
  const id = (docObj.name || "").split("/").pop();
  const ts = f.createdAt?.timestampValue || docObj.createTime || "";
  const seconds = ts ? Math.floor(new Date(ts).getTime() / 1000) : 0;
  return {
    id,
    name: f.name?.stringValue || "",
    phone: f.phone?.stringValue || "",
    service: f.service?.stringValue || "",
    preferredDate: f.preferredDate?.stringValue || "",
    consultationType: f.consultationType?.stringValue || "offline",
    message: f.message?.stringValue || "",
    status: f.status?.stringValue || "pending",
    guestUid: f.guestUid?.stringValue || "",
    createdAt: { seconds }
  };
}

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
  if (!auth || !uid) return null;
  try {
    const json = await firestoreRest(`/users/${encodeURIComponent(uid)}`);
    const f = json.fields || {};
    return {
      uid,
      name: f.name?.stringValue || "",
      email: f.email?.stringValue || "",
      role: f.role?.stringValue || "doctor"
    };
  } catch (err) {
    if (err.status === 404 && !/database .* does not exist/i.test(err.message)) {
      return null;
    }
    throw err;
  }
}

function friendlyAuthError(err, fallback) {
  const code = err?.code || "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "Invalid email or password.";
  }
  if (code === "auth/invalid-email") {
    return "Please enter a valid email address.";
  }
  if (code === "auth/too-many-requests") {
    return "Too many login attempts. Please wait a minute and try again.";
  }
  if (code === "auth/network-request-failed") {
    return "Network error during sign-in. Please check your internet connection.";
  }
  return err?.message || fallback;
}

export async function loginStaff(email, password) {
  if (!auth) {
    throw new Error("Firebase is not configured yet.");
  }
  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err) {
    throw new Error(friendlyAuthError(err, "Sign in failed."));
  }
  const profile = await getStaffProfile(cred.user.uid);
  if (!profile) {
    await signOut(auth);
    throw new Error(
      "This email has no Admin/Doctor profile yet. Open the 'Admin / Doctor Register' tab with your Clinic Invite Code to activate it."
    );
  }
  return { user: cred.user, profile };
}

export async function registerStaff({ name, email, password, role, inviteCode }) {
  if (!auth) {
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
    isNewAuthUser = false;
    try {
      cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    } catch {
      throw new Error("This email is already registered with a different password. Please sign in on the Login tab.");
    }
    const existingProfile = await getStaffProfile(cred.user.uid);
    if (existingProfile) {
      await signOut(auth);
      throw new Error("This account is already registered. Please sign in on the Login tab.");
    }
  }

  try {
    await firestoreRest(`/users?documentId=${encodeURIComponent(cred.user.uid)}`, {
      method: "POST",
      body: {
        fields: {
          name: { stringValue: name.trim() },
          email: { stringValue: cleanEmail.toLowerCase() },
          role: { stringValue: role },
          inviteCode: { stringValue: inviteCode.trim() },
          createdAt: { timestampValue: new Date().toISOString() }
        }
      }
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
    if (err.status === 403 || err.code === "PERMISSION_DENIED") {
      throw new Error("Invalid clinic invite code (or config/clinic inviteCode is missing in Firestore).");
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
  if (!auth) {
    throw new Error("Firebase is not configured yet.");
  }
  const user = await ensureGuestLogin();
  const mode = consultationType === "online" ? "online" : "offline";
  const res = await firestoreRest("/appointments", {
    method: "POST",
    body: {
      fields: {
        name: { stringValue: name.trim() },
        phone: { stringValue: phone.trim() },
        service: { stringValue: String(service) },
        preferredDate: { stringValue: String(preferredDate) },
        consultationType: { stringValue: mode },
        message: { stringValue: (message || "").trim() },
        status: { stringValue: "pending" },
        guestUid: { stringValue: user.uid },
        createdAt: { timestampValue: new Date().toISOString() }
      }
    }
  });
  notifyPollers();
  return (res?.name || "").split("/").pop();
}

export function subscribeGuestAppointments(uid, callback, onError) {
  if (!auth || !uid) return () => {};
  let stopped = false;

  const refresh = async () => {
    if (stopped || !auth?.currentUser) return;
    try {
      const rows = await firestoreRest(":runQuery", {
        method: "POST",
        body: {
          structuredQuery: {
            from: [{ collectionId: "appointments" }],
            where: {
              fieldFilter: {
                field: { fieldPath: "guestUid" },
                op: "EQUAL",
                value: { stringValue: uid }
              }
            }
          }
        }
      });
      if (stopped) return;
      const items = (Array.isArray(rows) ? rows : [])
        .filter((r) => r.document)
        .map((r) => decodeAppointment(r.document))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      callback(items);
    } catch (err) {
      if (onError && !stopped) onError(err);
    }
  };

  activePollers.add(refresh);
  refresh();
  const timer = setInterval(refresh, 15000);

  return () => {
    stopped = true;
    activePollers.delete(refresh);
    clearInterval(timer);
  };
}

export function subscribeAllAppointments(callback, onError) {
  if (!auth) return () => {};
  let stopped = false;

  const refresh = async () => {
    if (stopped || !auth?.currentUser) return;
    try {
      const json = await firestoreRest("/appointments?pageSize=200");
      if (stopped) return;
      const docs = json?.documents || [];
      const items = docs
        .map(decodeAppointment)
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      callback(items);
    } catch (err) {
      if (onError && !stopped) onError(err);
    }
  };

  activePollers.add(refresh);
  refresh();
  const timer = setInterval(refresh, 15000);

  return () => {
    stopped = true;
    activePollers.delete(refresh);
    clearInterval(timer);
  };
}

export async function updateAppointmentStatus(id, status) {
  if (!auth) return;
  await firestoreRest(`/appointments/${encodeURIComponent(id)}?updateMask.fieldPaths=status`, {
    method: "PATCH",
    body: {
      fields: {
        status: { stringValue: status }
      }
    }
  });
  notifyPollers();
}

export async function deleteAppointment(id) {
  if (!auth) return;
  await firestoreRest(`/appointments/${encodeURIComponent(id)}`, {
    method: "DELETE"
  });
  notifyPollers();
}
