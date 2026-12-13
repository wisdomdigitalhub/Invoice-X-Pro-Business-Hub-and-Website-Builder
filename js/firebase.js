// Replace the placeholder values with the public Firebase web configuration
// from your existing Invoice X Pro Firebase project. Never put service-account
// JSON, private keys, or Cloudflare secrets in this file.
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "PASTE_EXISTING_FIREBASE_WEB_API_KEY",
  authDomain: "invoice-x-pro-technology-rrm.firebaseapp.com",
  projectId: "invoice-x-pro-technology-rrm",
  storageBucket: "invoice-x-pro-technology-rrm.appspot.com",
  messagingSenderId: "PASTE_EXISTING_MESSAGING_SENDER_ID",
  appId: "PASTE_EXISTING_FIREBASE_APP_ID"
};
const appName = "invoice-x-pro-business-hub";
const app = getApps().find(x => x.name === appName) || initializeApp(firebaseConfig, appName);
export const auth = getAuth(app);
export const db = getFirestore(app);
