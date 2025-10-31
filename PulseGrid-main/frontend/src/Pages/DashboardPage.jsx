import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; // We've already installed this

// 1. Import the CSS module for this page
import styles from './DashboardPage.module.css';

function DashboardPage() {
  // State to hold the feedback text
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState(''); // To show a "success" message
  const navigate = useNavigate();

  // 2. Handle the feedback submission
  const handleSubmitFeedback = async (event) => {
    event.preventDefault();
    if (feedback.trim() === '') {
      setMessage('Please enter some feedback before submitting.');
      return;
    }
    else{
      try {
        // Send feedback to the backend
        const response = await axios.post('http://localhost:5000/api/feedback', {
          text: feedback
        });
        
        console.log('Feedback submitted:', feedback);
        console.log('Response from backend:', response.data);
        
        // Clear the form and show a success message
        setFeedback('');
        setMessage('Your anonymous feedback has been submitted successfully!');
        
        // Hide the message after 3 seconds
        setTimeout(() => setMessage(''), 3000);
        
      } catch (error) {
        console.error('Error submitting feedback:', error);
        setMessage('An error occurred. Please try again.');
      }
    };
  }

  // 3. Handle logout
  const handleLogout = () => {
    // In a real app, you'd clear any authentication tokens here
    console.log('User logged out');
    navigate('/'); // Send the user back to the login page
  };

  return (
    <div>
      {/* --- Navigation Bar --- */}
      <nav className={styles.navbar}>
        <div className={styles.navBrand}>PulseGrid</div>
        <button onClick={handleLogout} className={styles.logoutButton}>
          Logout
        </button>
      </nav>

      {/* --- Main Content --- */}
      <main className={styles.dashboardContainer}>
        <div className={styles.feedbackBox}>
          <h1 className={styles.title}>Submit Anonymous Feedback</h1>
          <p className={styles.subtitle}>
            Your feedback is 100% anonymous. Share your thoughts openly
            to help us improve.
          </p>
          
          <form onSubmit={handleSubmitFeedback}>
            <textarea
              className={styles.textarea}
              rows="8"
              placeholder="What's on your mind? (e.g., thoughts on management, company culture, meetings...)"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
            <button type="submit" className={styles.submitButton}>
              Submit Anonymously
            </button>
          </form>
          
          {/* Show a success/error message after submission */}
          {message && <p className={styles.message}>{message}</p>}
        </div>
      </main>
    </div>
  );
}

export default DashboardPage;