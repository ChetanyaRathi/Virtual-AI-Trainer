// src/App.jsx
import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion'; // Keep for potential future use
import Navbar from './Navbar';
import Onboarding from './Onboarding';
import HomePage from './pages/HomePage';
import InsightsPage from './pages/InsightsPage';
import ChatPage from './pages/ChatPage';
import HistoryPage from './pages/HistoryPage';
import ChartsPage from './pages/ChartsPage';
import './App.css'; // Main CSS file

function App() {
    // --- State ---
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [token, setToken] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [userData, setUserData] = useState(null);
    const [needsOnboarding, setNeedsOnboarding] = useState(false);

    // --- Check for Google Callback & Initial Data Fetch ---
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const googleToken = urlParams.get('token');
        let initialToken = googleToken;

        if (initialToken) {
          console.log("Token found:", initialToken);
          setToken(initialToken);
          if (googleToken) {
             window.history.replaceState({}, document.title, window.location.pathname);
          }
        } else {
            setIsLoading(false);
        }
      }, []);

      // --- Fetch Dashboard Data when Token Changes ---
      useEffect(() => {
        if (token) {
          const fetchDashboardData = async () => {
            setIsLoading(true);
            try {
                const response = await fetch('http://localhost:8000/api/dashboard', { headers: { 'Authorization': `Bearer ${token}` } });
                if (response.status === 404) { setNeedsOnboarding(true); }
                else if (response.ok) { const data = await response.json(); setUserData(data); setNeedsOnboarding(false); }
                else { throw new Error(`Failed to fetch data: ${response.status}`); }
            } catch (error) { console.error("Fetch dashboard error:", error); handleLogout(); setMessage("Session error. Please log in."); }
            finally { setIsLoading(false); }
          };
          fetchDashboardData();
        } else {
            setUserData(null);
            setNeedsOnboarding(false);
        }
      }, [token]);

      // --- Auth Handlers ---
      const handleRegister = async (e) => {
        e.preventDefault(); setIsLoading(true); setMessage('');
        try {
          const response = await fetch('http://localhost:8000/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }), });
          const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Failed to register');
          setMessage(`Registered ${data.email}! Please log in.`);
        } catch (error) { setMessage(`Error: ${error.message}`); } setIsLoading(false);
      };
      const handleLogin = async (e) => {
        e.preventDefault(); setIsLoading(true); setMessage(''); const formData = new URLSearchParams(); formData.append('username', email); formData.append('password', password);
        try {
          const response = await fetch('http://localhost:8000/api/auth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: formData, });
          const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Failed to log in');
          setToken(data.access_token);
        } catch (error) { setMessage(`Error: ${error.message}`); } setIsLoading(false);
      };
      const handleLogout = () => { setToken(null); };
      const handleProfileCreated = (profileData) => { setUserData({ profile: profileData, recent_workouts: [], recent_meals: [], sleep_logs: [], weight_logs: [], ai_prompt_logs: [] }); setNeedsOnboarding(false); };

    // --- RENDER LOGIC ---
    // console.log("Rendering App component. Token:", token, "NeedsOnboarding:", needsOnboarding, "UserData:", !!userData, "IsLoading:", isLoading); // Debug log

    if (isLoading) {
        return <div className="app-container"><h1 className="title">Loading...</h1></div>;
    }

    // 1. If we have no token, show the login form
    if (!token) {
        return (
          <div className="app-container"> {/* Uses flex to center the box */}
            <div className="box login-box"> {/* Use box style */}
              <h1 className="title-sm">Virtual Trainer Login</h1> {/* Use smaller title */}
              <form className="form">
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input" // Use standard input style
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input" // Use standard input style
                />
                <div className="button-group">
                  <button
                    type="button"
                    onClick={handleLogin}
                    disabled={isLoading}
                    className="btn btn-primary" // Use primary button style
                  > Log In </button> {/* Removed loading state here as main isLoading handles page */}
                  <button
                    type="button"
                    onClick={handleRegister}
                    disabled={isLoading}
                    className="btn btn-secondary" // Use secondary button style
                  > Register </button> {/* Removed loading state here */}
                </div>
                {message && (
                  <p className={`message ${message.startsWith('Error') ? 'message-error' : 'message-success'}`}>
                    {message}
                  </p>
                )}
                <a
                  href="http://localhost:8000/api/auth/google/login"
                  className="btn btn-secondary" // Style Google button like secondary
                  style={{ marginTop: '1rem' }} // Add some space above Google button
                >
                  Continue with Google
                </a>
              </form>
            </div>
          </div>
        );
      }


    // 2. Show Onboarding if needed
    if (needsOnboarding) {
      return (
          // Consider wrapping Onboarding in motion.div if you want animation
          <Onboarding
              token={token}
              onProfileCreated={handleProfileCreated}
          />
          // TODO: Refactor Onboarding.jsx to use standard CSS classes from App.css
      );
    }

    // 3. Show Main App Layout if logged in and onboarded
    if (userData) {
        return (
            <div className="main-app-layout">
                <Navbar onLogout={handleLogout} /> {/* TODO: Refactor Navbar later with CSS */}
                <main className="main-content">
                    <Routes>
                        <Route path="/" element={<HomePage token={token} userData={userData} />} />
                        <Route path="/insights" element={<InsightsPage token={token} userData={userData} />} />
                        <Route path="/chat" element={<ChatPage token={token} />} />
                        <Route path="/history" element={<HistoryPage token={token} userData={userData} />} />
                        <Route path="/charts" element={<ChartsPage token={token} userData={userData} />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </main>
            </div>
        );
    }

    // 4. Fallback Loading Screen
    return (
        <div className="app-container">
            <h1 className="title">Loading User Data...</h1>
        </div>
    );
}

export default App;