import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import styles from './LoginPage.module.css';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore'; // ✅ Firestore imports
import axios from 'axios';

// ✅ Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB2EFDTtiaAn1X3PfMQg-f0DdbemXMexd4",
  authDomain: "employee-sentiment-ai.firebaseapp.com",
  projectId: "employee-sentiment-ai",
  storageBucket: "employee-sentiment-ai.firebasestorage.app",
  appId: "1:920940761813:web:f2419a4b10e2b79b16885c"
};

// ✅ Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app); // ✅ Initialize Firestore

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // ✅ Handle login
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // 🔑 Firebase Authentication
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 🔍 Fetch role from Firestore
      const userDocRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        const userRole = userData.role;
        const userName = userData.name;

        console.log('✅ Logged in:', user.email);
        console.log('👤 User:', userName, '| Role:', userRole);

        // ✅ Navigate based on role
        if (userRole === 'hr') {
          navigate('/hr-dashboard');
        } else {
          navigate('/dashboard');
        }

      } else {
        console.error('⚠ No user data found in Firestore');
        setError('User role not found. Please contact admin.');
      }

    } catch (err) {
      console.error('❌ Login failed:', err.message);
      setError('Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.loginPage}>
      <div className={styles.formContainer}>
        <h2 className={styles.title}>Welcome to PulseGrid</h2>

        <form onSubmit={handleSubmit}>
          <div className={styles.inputGroup}>
            <label htmlFor="email" className={styles.label}>Email</label>
            <input
              type="email"
              id="email"
              className={styles.input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your company email"
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="password" className={styles.label}>Password</label>
            <input
              type="password"
              id="password"
              className={styles.input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <button type="submit" className={styles.button} disabled={isLoading}>
            {isLoading ? 'Logging in...' : 'Login'}
          </button>

          <div className={styles.signupContainer}>
            <span>Don't have an account? </span>
            <Link to="/signup" className={styles.signupLink}>Sign up</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;