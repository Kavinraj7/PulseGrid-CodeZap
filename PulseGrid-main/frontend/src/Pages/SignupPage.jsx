import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore'; // ✅ Firestore imports
import styles from './SignupPage.module.css';

// ✅ Firebase configuration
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

function SignupPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    userType: 'employee' // 'employee' or 'hr'
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // ✅ Handle form input
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // ✅ Handle signup
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Basic validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    try {
      setIsLoading(true);

      // 🔑 Create user in Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        formData.email,
        formData.password
      );

      const user = userCredential.user;

      // ✅ Save user details to Firestore (users collection)
      await setDoc(doc(db, "users", user.uid), {
        name: formData.name,
        email: formData.email,
        role: formData.userType,
        createdAt: new Date().toISOString()
      });

      console.log('✅ User added to Firestore:', formData.email);

      // ✅ Automatically sign in the user after signup
      await signInWithEmailAndPassword(auth, formData.email, formData.password);

      // ✅ Redirect to appropriate dashboard based on user type
      console.log('Redirecting user with role:', formData.userType);
      if (formData.userType === 'hr') {
        console.log('Navigating to HR dashboard');
        navigate('/hr-dashboard');
      } else {
        console.log('Navigating to employee dashboard');
        navigate('/dashboard');
      }

    } catch (err) {
      console.error('❌ Signup error:', err);
      let msg = 'Failed to create account. Please try again.';
      if (err.code === 'auth/email-already-in-use') {
        msg = 'This email is already registered. Try logging in instead.';
      }
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h2>Create New Account</h2>
        {error && <div className={styles.error}>{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label htmlFor="name">Full Name</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="Enter your full name"
            />
          </div>
          
          <div className={styles.formGroup}>
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Enter your email"
            />
          </div>
          
          <div className={styles.formGroup}>
            <label>Account Type</label>
            <div className={styles.radioGroup}>
              <label className={styles.radioLabel}>
                <input
                  type="radio"
                  name="userType"
                  value="employee"
                  checked={formData.userType === 'employee'}
                  onChange={handleChange}
                />
                Employee
              </label>
              <label className={styles.radioLabel}>
                <input
                  type="radio"
                  name="userType"
                  value="hr"
                  checked={formData.userType === 'hr'}
                  onChange={handleChange}
                />
                HR
              </label>
            </div>
          </div>
          
          <div className={styles.formGroup}>
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Enter password (min 6 characters)"
            />
          </div>
          
          <div className={styles.formGroup}>
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              placeholder="Confirm your password"
            />
          </div>
          
          <button 
            type="submit" 
            className={styles.button} 
            disabled={isLoading}
          >
            {isLoading ? 'Creating Account...' : 'Sign Up'}
          </button>
          
          <div className={styles.loginLink}>
            Already have an account? <Link to="/login">Log in</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SignupPage;