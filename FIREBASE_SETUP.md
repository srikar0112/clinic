# Firebase Setup Guide for Sandhya's Clinics

The clinic website uses **Firebase Authentication** (Anonymous Guest Login + Email/Password for Doctors & Admins) and **Cloud Firestore** (for appointments), so it runs cleanly as a static site on Vercel.

## 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a project (e.g. `sandhyas-clinic`).
2. Register a **Web App** (`</>` icon) in **Project Settings -> General -> Your apps**.
3. Copy the `firebaseConfig` object into `public/firebase-config.js`.

## 2. Enable Authentication Providers
In **Authentication -> Sign-in method**, enable both:
- **Email/Password** (for Admin and Doctor accounts)
- **Anonymous** (for Patient Guest Login)

Also add your Vercel domain (e.g. `your-site.vercel.app`) under **Authentication -> Settings -> Authorized domains**.

## 3. Create the Clinic Secret Invite Code in Firestore
1. Go to **Firestore Database -> Create database** (choose Production mode).
2. In **Firestore -> Data**, click **Start collection**:
   - Collection ID: `config`
   - Document ID: `clinic`
   - Field name: `inviteCode` | Type: `string` | Value: *your chosen secret code (e.g. `SANDHYA-ADMIN-2026`)*
3. Copy the contents of `firestore.rules` into **Firestore -> Rules** and click **Publish**.

## 4. Register Admin / Doctor & Deploy to Vercel
1. Push your changes to GitHub (`git add -A && git commit -m "Add Firebase portal and guest booking" && git push origin master`).
2. Open `/portal.html` on your deployed site, switch to **Admin / Doctor Register**, and create your Admin or Doctor account using the `inviteCode` you saved in `config/clinic`.
