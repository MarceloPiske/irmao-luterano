import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js';

// Firebase configuration - Replace with your actual config
const firebaseConfig = {
  apiKey: "AIzaSyAVhX4d6w_L5HSlj-HWOTAuGMIBd2cafCA",
  authDomain: "irmao-luterano.firebaseapp.com",
  projectId: "irmao-luterano",
  storageBucket: "irmao-luterano.firebasestorage.app",
  messagingSenderId: "631702240824",
  appId: "1:631702240824:web:f2d782a67a7014fdd170cd",
  measurementId: "G-VHSG457648"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);