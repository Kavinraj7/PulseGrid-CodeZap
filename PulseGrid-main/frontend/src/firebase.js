// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

/*
  Put your Firebase web config in environment variables or paste here
  (do NOT put server/service account JSON here).
  Example .env:
  REACT_APP_FIREBASE_API_KEY=xxx
  REACT_APP_FIREBASE_AUTH_DOMAIN=xxx.firebaseapp.com
  REACT_APP_FIREBASE_PROJECT_ID=your-project-id
  REACT_APP_FIREBASE_STORAGE_BUCKET=xxx.appspot.com
  REACT_APP_FIREBASE_MESSAGING_SENDER_ID=xxx
  REACT_APP_FIREBASE_APP_ID=1:xxx:web:yyy
*/

const firebaseConfig = {
  apiKey: "AIzaSyB2EFDTtiaAn1X3PfMQg-f0DdbemXMexd4",
  authDomain: "employee-sentiment-ai.firebaseapp.com",
  projectId: "employee-sentiment-ai",
  storageBucket: "employee-sentiment-ai.firebasestorage.app",
  appId: "1:920940761813:web:f2419a4b10e2b79b16885c"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
