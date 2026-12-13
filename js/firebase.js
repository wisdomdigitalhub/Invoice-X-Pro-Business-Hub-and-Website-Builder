
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Invoice X Pro Business Hub Firebase Configuration
export const firebaseConfig = {
  apiKey: "AIzaSyB_wmCZ7i8ls7AIaqklmXYdpWgbSOMdfvw",
  authDomain: "invoice-x-pro-technology-rrm.firebaseapp.com",
  projectId: "invoice-x-pro-technology-rrm",
  storageBucket: "invoice-x-pro-technology-rrm.firebasestorage.app",
  messagingSenderId: "1076554149675",
  appId: "1:1076554149675:web:7f118ee7a42e4910cedf6e",
  measurementId: "G-BXETKX480W"
};

// Give Business Hub its own named Firebase app instance.
// This prevents conflicts with the existing Invoice X Pro application.
const appName = "invoice-x-pro-business-hub";

const existingApp = getApps().find(
  (app) => app.name === appName
);

const app = existingApp || initializeApp(firebaseConfig, appName);

// Firebase Authentication
export const auth = getAuth(app);

// Cloud Firestore
export const db = getFirestore(app);

// Export the initialized app
export default app;
