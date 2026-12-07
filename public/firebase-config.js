// Replace the placeholder values below with your Firebase Project settings
// from Firebase Console -> Project Settings -> Your apps -> Web app.
export // For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCDvJkb6GxGff780lnuA8pM_4n16f_uhdY",
  authDomain: "sandhyas-clinc.firebaseapp.com",
  projectId: "sandhyas-clinc",
  storageBucket: "sandhyas-clinc.firebasestorage.app",
  messagingSenderId: "692418864714",
  appId: "1:692418864714:web:fc2b31b2968701e53b68b3",
  measurementId: "G-YYH9KP32MY"
};

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith("YOUR_") &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith("YOUR_")
  );
}
