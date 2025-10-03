import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAiv8oVXPsVdUvozkyddpryTzJ9qid6gDE",
  authDomain: "smartcater-d5969.firebaseapp.com",
  projectId: "smartcater-d5969",
  storageBucket: "smartcater-d5969.firebasestorage.app",
  messagingSenderId: "952624604795",
  appId: "1:952624604795:web:ee1653a55d41e8c1ace4de"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
