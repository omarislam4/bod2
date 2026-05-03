// ⚠️ IMPORTANT: DO NOT DELETE OR REPLACE THIS CONFIG
// This is the existing Firebase project for "Birth Of Dream"
// All data (tasks, members, spaces, folders) is stored in this project

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Existing Firebase configuration — keep as-is
const firebaseConfig = {
  apiKey: "AIzaSyCOgKEtKkVtNBPW8kG1vbMq2kKMLxzpQ_I",
  authDomain: "birth-of-dream-c6c04.firebaseapp.com",
  projectId: "birth-of-dream-c6c04",
  storageBucket: "birth-of-dream-c6c04.appspot.com",
  messagingSenderId: "209124906176",
  appId: "1:209124906176:web:8a4b2c3d5e6f7a8b9c0d1e"
};

// Initialize Firebase (avoid duplicate initialization)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;
