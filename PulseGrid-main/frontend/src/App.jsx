import './App.css'
import { Routes, Route, Navigate } from 'react-router-dom'

// Import pages
import LoginPage from './Pages/LoginPage'
import SignupPage from './Pages/SignupPage'
import DashboardPage from './Pages/DashboardPage'
import HRDashboard from './Pages/HRDashboard'

function App() {
  return (
    <div className="app">
      <Routes>
        {/* Redirect root to login */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        
        {/* Login page */}
        <Route path="/login" element={<LoginPage />} />
        
        {/* Signup page */}
        <Route path="/signup" element={<SignupPage />} />
        
        {/* Employee Dashboard - For regular employees */}
        <Route path="/dashboard" element={<DashboardPage />} />
        
        {/* HR Dashboard - Only accessible with HR credentials */}
        <Route path="/hr-dashboard" element={<HRDashboard />} />
        
        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  )
}

export default App