/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Configuration from firebase-applet-config.json
const firebaseConfig = {
  apiKey: "AIzaSyDfXF9F-SofDDIOJaYV8SWQXinxGgu0kBE",
  authDomain: "crmleco-a6fd9.firebaseapp.com",
  projectId: "crmleco-a6fd9",
  storageBucket: "crmleco-a6fd9.firebasestorage.app",
  messagingSenderId: "862196923827",
  appId: "1:862196923827:web:2cacfacb3137d7d861dfc6",
  measurementId: "G-MHVYDYCBCN"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
