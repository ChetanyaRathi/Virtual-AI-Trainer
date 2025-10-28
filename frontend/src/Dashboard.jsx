// src/Dashboard.jsx

import { useState } from 'react';
import './App.css';
import CalorieProteinChart from './CalorieProteinChart';
import SleepChart from './SleepChart';
import WeightChart from './WeightChart';
import Chatbot from './Chatbot'; // Import the Chatbot component

function Dashboard({ token, userData, onLogout }) {
  // --- Form States ---
  const [workoutTitle, setWorkoutTitle] = useState('');
  const [workoutDetails, setWorkoutDetails] = useState('');
  const [mealTitle, setMealTitle] = useState('Breakfast');
  const [mealDetails, setMealDetails] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [sleepHours, setSleepHours] = useState(8);
  const [sleepQuality, setSleepQuality] = useState('Good');
  const [stressLevel, setStressLevel] = useState(3);
  const [currentWeight, setCurrentWeight] = useState(userData?.profile?.weight_kg || '');

  // --- Display States ---
  const [insight, setInsight] = useState('');
  const [isLoading, setIsLoading] = useState(false); // General loading state for forms/AI
  const [message, setMessage] = useState(''); // General status messages

  // --- History States (Initialize directly from userData prop) ---
  const [workouts, setWorkouts] = useState(userData?.recent_workouts || []);
  const [meals, setMeals] = useState(userData?.recent_meals || []);
  const [sleepLogs, setSleepLogs] = useState(userData?.sleep_logs || []);
  const [weightLogs, setWeightLogs] = useState(userData?.weight_logs || []);
  const [insightHistory, setInsightHistory] = useState(userData?.ai_prompt_logs || []);


  // --- API Handlers ---

  const handleLogWorkout = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('Logging workout...');
    try {
      const response = await fetch('http://localhost:8000/api/logs/workout', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: workoutTitle, details: workoutDetails }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Failed to log workout');
      setMessage('Workout logged successfully!');
      setWorkouts([data, ...workouts]); // Update state instantly
      setWorkoutTitle(''); setWorkoutDetails(''); // Reset form
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  const handleLogMeal = async (e) => {
    e.preventDefault();
    // Validate inputs
    const calValue = parseInt(calories);
    const protValue = parseFloat(protein);
    if (isNaN(calValue) || isNaN(protValue) || calValue < 0 || protValue < 0) {
        setMessage("Error: Please enter valid positive numbers for calories and protein.");
        return;
    }
    setIsLoading(true);
    setMessage('Logging meal...');
    try {
      const response = await fetch('http://localhost:8000/api/logs/meal', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: mealTitle, details: mealDetails, calories: calValue, protein_g: protValue }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Failed to log meal');
      setMessage('Meal logged successfully!');
      setMeals([data, ...meals]); // Update state instantly
      setMealDetails(''); setCalories(''); setProtein(''); // Reset form
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  const handleLogSleep = async (e) => {
    e.preventDefault();
     const sleepValue = parseFloat(sleepHours);
     if (isNaN(sleepValue) || sleepValue < 0) {
        setMessage("Error: Please enter a valid positive number for sleep hours.");
        return;
    }
    setIsLoading(true);
    setMessage('Logging sleep...');
    try {
      const response = await fetch('http://localhost:8000/api/logs/sleep', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ hours: sleepValue, quality: sleepQuality, stress_level: parseInt(stressLevel) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Failed to log sleep');
      setMessage('Sleep logged successfully!');
      setSleepLogs([data, ...sleepLogs]); // Update state instantly
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  const handleLogWeight = async (e) => {
    e.preventDefault();
    const weightValue = parseFloat(currentWeight);
    if (isNaN(weightValue) || weightValue <= 0) {
        setMessage("Error: Please enter a valid positive weight.");
        return;
    }
    setIsLoading(true);
    setMessage('Logging weight...');
    try {
      const response = await fetch('http://localhost:8000/api/logs/weight', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ weight_kg: weightValue }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Failed to log weight');
      setMessage('Weight logged successfully!');
      const updatedLogs = [data, ...weightLogs].sort((a, b) => new Date(b.log_date) - new Date(a.log_date));
      setWeightLogs(updatedLogs); // Update state instantly
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  const handleGetInsight = async () => {
    setIsLoading(true);
    setInsight('');
    setMessage('Generating insight...');
    try {
      const response = await fetch('http://localhost:8000/api/ai/generate-insight', {
        method: 'POST', headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Failed to get insight');
      setInsight(data.insight); // Show the new insight

       // Add to history (simulated, as endpoint doesn't return full log object)
       const newLogEntry = {
            id: Date.now(), // Temporary ID for React key
            response: data.insight,
            timestamp: new Date().toISOString() // Approximate timestamp
       };
       setInsightHistory([newLogEntry, ...insightHistory]);

      setMessage(''); // Clear loading message
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  const handleDeleteLog = async (logType, logId) => {
    if (!window.confirm("Are you sure you want to delete this log?")) {
        return;
    }
    setIsLoading(true);
    setMessage('Deleting log...');
    try {
      const response = await fetch(`http://localhost:8000/api/logs/${logType}/${logId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
         const errorData = await response.json().catch(() => ({ detail: `Failed to delete ${logType} log`}));
         throw new Error(errorData.detail || `Failed to delete ${logType} log`);
      }
      setMessage(`${logType.charAt(0).toUpperCase() + logType.slice(1)} log deleted successfully!`);
      // Remove item from state
      if (logType === 'workout') { setWorkouts(workouts.filter(log => log.id !== logId)); }
      else if (logType === 'meal') { setMeals(meals.filter(log => log.id !== logId)); }
      else if (logType === 'sleep') { setSleepLogs(sleepLogs.filter(log => log.id !== logId)); }
      else if (logType === 'weight') { setWeightLogs(weightLogs.filter(log => log.id !== logId)); }
      // Note: Deleting insight history not implemented here
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  // --- Render ---
  return (
    <div className="app-container">
      <div className="dashboard-layout">
        <header className="dashboard-header">
          <h1 className="title">Welcome, {userData?.profile?.first_name}!</h1>
          <button onClick={onLogout} className="btn btn-danger">Log Out</button>
        </header>

        <div className="dashboard-main">
          {/* --- Left Column: Logging --- */}
          <div className="dashboard-column">
            {/* Workout Box */}
            <div className="box">
              <h2 className="title-sm">Log a Workout</h2>
              <form className="form" onSubmit={handleLogWorkout}>
                <input type="text" placeholder="Workout Title (e.g., Push Day)" value={workoutTitle} onChange={(e) => setWorkoutTitle(e.target.value)} className="form-input" required />
                <textarea placeholder="Details (e.g., Bench Press: 3x5@150lbs...)" value={workoutDetails} onChange={(e) => setWorkoutDetails(e.target.value)} className="form-input" rows="3" required />
                <button type="submit" disabled={isLoading} className="btn btn-primary">Log Workout</button>
              </form>
            </div>

            {/* Meal Box */}
            <div className="box">
              <h2 className="title-sm">Log a Meal</h2>
              <form className="form" onSubmit={handleLogMeal}>
                <select value={mealTitle} onChange={(e) => setMealTitle(e.target.value)} className="form-input">
                  <option value="Breakfast">Breakfast</option> <option value="Lunch">Lunch</option> <option value="Dinner">Dinner</option> <option value="Snack">Snack</option>
                </select>
                <input type="text" placeholder="Details (e.g., Chicken and rice)" value={mealDetails} onChange={(e) => setMealDetails(e.target.value)} className="form-input" required />
                <input type="number" placeholder="Calories" value={calories} onChange={(e) => setCalories(e.target.value)} className="form-input" required min="0"/>
                <input type="number" step="0.1" placeholder="Protein (g)" value={protein} onChange={(e) => setProtein(e.target.value)} className="form-input" required min="0"/>
                <button type="submit" disabled={isLoading} className="btn btn-primary">Log Meal</button>
              </form>
            </div>

            {/* Sleep Log Box */}
            <div className="box">
              <h2 className="title-sm">Log Sleep & Stress</h2>
              <form className="form" onSubmit={handleLogSleep}>
                <label>Hours Slept:</label>
                <input type="number" step="0.5" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} className="form-input" required min="0"/>
                <label>Sleep Quality:</label>
                <select value={sleepQuality} onChange={(e) => setSleepQuality(e.target.value)} className="form-input">
                  <option value="Good">Good</option> <option value="Fair">Fair</option> <option value="Poor">Poor</option>
                </select>
                <label>Stress Level (1-5):</label>
                <input type="range" min="1" max="5" value={stressLevel} onChange={(e) => setStressLevel(e.target.value)} className="form-input" />
                <span style={{textAlign: 'center', color: '#a0aec0'}}>Level: {stressLevel}</span>
                <button type="submit" disabled={isLoading} className="btn btn-primary">Log Sleep</button>
              </form>
            </div>

            {/* Weight Log Box */}
            <div className="box">
              <h2 className="title-sm">Log Current Weight</h2>
              <form className="form" onSubmit={handleLogWeight}>
                <label>Weight (kg):</label>
                <input type="number" step="0.1" value={currentWeight} onChange={(e) => setCurrentWeight(e.target.value)} className="form-input" required min="0"/>
                <button type="submit" disabled={isLoading} className="btn btn-primary">Log Weight</button>
              </form>
            </div>

          </div> {/* End Left Column */}

          {/* --- Right Column: Chat, Insights, History & Charts --- */}
          <div className="dashboard-column">

             {/* --- Chatbot --- */}
            <Chatbot token={token} />
            {/* --- End Chatbot --- */}

            {/* Insight Box */}
            <div className="box">
              <h2 className="title-sm">Your Daily Insight</h2>
              <button onClick={handleGetInsight} disabled={isLoading} className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem' }}>
                {isLoading && message.startsWith('Generating') ? 'Generating...' : 'Get New Insight'}
              </button>
              {/* General Message Area for Logging Status/Errors */}
              {message && !message.startsWith('Generating') && ( <p className={`message ${message.startsWith('Error') ? 'message-error' : 'message-success'}`}>{message}</p> )}
              {/* AI Insight Display */}
              {insight && ( <div className="insight-box"><p>{insight}</p></div> )}
            </div>

             {/* Insight History Box */}
            <div className="box">
                <h2 className="title-sm">Insight History</h2>
                <div className="history-list">
                {insightHistory.length === 0 ? (
                    <p className="history-empty">No insights generated yet.</p>
                ) : (
                    insightHistory.map(log => (
                    <div key={log.id} className="history-item insight-history-item">
                        <small>{new Date(log.timestamp).toLocaleString()}</small>
                        <p>{log.response}</p>
                        {/* No delete button for insights for now */}
                    </div>
                    ))
                )}
                </div>
            </div>

            {/* Workout History */}
            <div className="box">
              <h2 className="title-sm">Workout History</h2>
              <div className="history-list">
                {workouts.length === 0 ? ( <p className="history-empty">No workouts logged.</p> ) : (
                  workouts.map(log => (
                    <div key={log.id} className="history-item"> <button onClick={() => handleDeleteLog('workout', log.id)} className="delete-button" disabled={isLoading}>&times;</button> <strong>{log.title}</strong> <small>{log.workout_date}</small> <p>{log.details}</p> </div> ))
                )}
              </div>
            </div>

            {/* Meal History */}
            <div className="box">
              <h2 className="title-sm">Meal History</h2>
              <div className="history-list">
                {meals.length === 0 ? ( <p className="history-empty">No meals logged.</p> ) : (
                  meals.map(log => (
                    <div key={log.id} className="history-item"> <button onClick={() => handleDeleteLog('meal', log.id)} className="delete-button" disabled={isLoading}>&times;</button> <strong>{log.title}: {log.details}</strong> <small>{log.log_date}</small> <p>{log.calories} cals, {log.protein_g}g protein</p> </div> ))
                )}
              </div>
            </div>

            {/* Sleep History */}
            <div className="box">
              <h2 className="title-sm">Sleep History</h2>
              <div className="history-list">
                {sleepLogs.length === 0 ? ( <p className="history-empty">No sleep logged.</p> ) : (
                  sleepLogs.map(log => (
                    <div key={log.id} className="history-item"> <button onClick={() => handleDeleteLog('sleep', log.id)} className="delete-button" disabled={isLoading}>&times;</button> <strong>{log.hours} hours</strong> <small>{log.log_date}</small> <p>Quality: {log.quality || 'N/A'}, Stress: {log.stress_level || 'N/A'}</p> </div> ))
                )}
              </div>
            </div>

            {/* Weight History */}
            <div className="box">
              <h2 className="title-sm">Weight History</h2>
              <div className="history-list">
                {weightLogs.length === 0 ? ( <p className="history-empty">No weight logged.</p> ) : (
                  weightLogs.map(log => (
                    <div key={log.id} className="history-item"> <button onClick={() => handleDeleteLog('weight', log.id)} className="delete-button" disabled={isLoading}>&times;</button> <strong>{log.weight_kg} kg</strong> <small>{log.log_date}</small> </div> ))
                )}
              </div>
            </div>

            {/* --- CHARTS --- */}
            <div className="box">
                <CalorieProteinChart mealLogs={meals} />
            </div>
            <div className="box">
                <SleepChart sleepLogs={sleepLogs} />
            </div>
            <div className="box">
                <WeightChart weightLogs={weightLogs} />
            </div>
            {/* --- END CHARTS --- */}

          </div> {/* End Right Column */}
        </div> {/* End Dashboard Main */}
      </div> {/* End Dashboard Layout */}
    </div> /* End App Container */
  );
}

export default Dashboard;