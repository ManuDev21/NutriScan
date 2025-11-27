import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
 apiKey: "AIzaSyA0L7TKT3LLQf4PCMxlwE6uyY2zNTQlDms",
  authDomain: "nutriscan-d86b9.firebaseapp.com",
  projectId: "nutriscan-d86b9",
  storageBucket: "nutriscan-d86b9.firebasestorage.app",
  messagingSenderId: "787979311908",
  appId: "1:787979311908:web:61ad7ff9b53a8af368b1b1",
  measurementId: "G-H2KJ1XM4WW"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);