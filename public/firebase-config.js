// Firebase Project settings for sandhyas-clinc
export const firebaseConfig = {
  apiKey: "AIzaSyCDvJkb6GxGff780lnuA8pM_4n16f_uhdY",
  authDomain: "sandhyas-clinc.firebaseapp.com",
  projectId: "sandhyas-clinc",
  storageBucket: "sandhyas-clinc.firebasestorage.app",
  messagingSenderId: "692418864714",
  appId: "1:692418864714:web:fc2b31b2968701e53b68b3",
  measurementId: "G-YYH9KP32MY"
};

// Firestore Database ID (automatically falls back between "(default)", "default", and "clinic")
export const firestoreDatabaseId = "(default)";

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith("YOUR_") &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith("YOUR_")
  );
}
