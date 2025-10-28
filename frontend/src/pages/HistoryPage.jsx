// src/pages/HistoryPage.jsx
import { useState } from 'react';
import '../App.css'; // Reuse App.css for styling

function HistoryPage({ token, userData }) { // Receive token and userData
  // --- History States (Moved from Dashboard, initialized from userData) ---
  // Use state so we can update the lists instantly after deleting items
  const [workouts, setWorkouts] = useState(userData?.recent_workouts || []);
  const [meals, setMeals] = useState(userData?.recent_meals || []);
  const [sleepLogs, setSleepLogs] = useState(userData?.sleep_logs || []);
  const [weightLogs, setWeightLogs] = useState(userData?.weight_logs || []);

  // --- Display States ---
  const [isLoading, setIsLoading] = useState(false); // For delete operation
  const [message, setMessage] = useState(''); // Status messages

  // --- API Handler for Delete (Moved from Dashboard) ---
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
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  // --- Render History Lists ---
  return (
    <div className="history-page-layout"> {/* Optional: Add specific layout class if needed */}
      <h1 className="title" style={{ marginBottom: '2rem' }}>Log History</h1>

      {/* Display general messages */}
      {message && (
        <p className={`message ${message.startsWith('Error') ? 'message-error' : 'message-success'}`} style={{ marginBottom: '2rem', textAlign:'center'}}>
          {message}
        </p>
       )}

      {/* Arrange history sections, maybe in a grid */}
      <div className="history-grid">
        {/* Workout History */}
        <div className="box">
          <h2 className="title-sm">Workout History</h2>
          <div className="history-list">
            {workouts.length === 0 ? ( <p className="history-empty">No workouts logged.</p> ) : (
              workouts.map(log => (
                <div key={log.id} className="history-item">
                  <button onClick={() => handleDeleteLog('workout', log.id)} className="delete-button" disabled={isLoading}>&times;</button>
                  <strong>{log.title}</strong> <small>{log.workout_date}</small> <p>{log.details}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Meal History */}
        <div className="box">
          <h2 className="title-sm">Meal History</h2>
          <div className="history-list">
            {meals.length === 0 ? ( <p className="history-empty">No meals logged.</p> ) : (
              meals.map(log => (
                <div key={log.id} className="history-item">
                  <button onClick={() => handleDeleteLog('meal', log.id)} className="delete-button" disabled={isLoading}>&times;</button>
                  <strong>{log.title}: {log.details}</strong> <small>{log.log_date}</small> <p>{log.calories} cals, {log.protein_g}g protein</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sleep History */}
        <div className="box">
          <h2 className="title-sm">Sleep History</h2>
          <div className="history-list">
            {sleepLogs.length === 0 ? ( <p className="history-empty">No sleep logged.</p> ) : (
              sleepLogs.map(log => (
                <div key={log.id} className="history-item">
                  <button onClick={() => handleDeleteLog('sleep', log.id)} className="delete-button" disabled={isLoading}>&times;</button>
                  <strong>{log.hours} hours</strong> <small>{log.log_date}</small> <p>Quality: {log.quality || 'N/A'}, Stress: {log.stress_level || 'N/A'}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Weight History */}
        <div className="box">
          <h2 className="title-sm">Weight History</h2>
          <div className="history-list">
            {weightLogs.length === 0 ? ( <p className="history-empty">No weight logged.</p> ) : (
              // Use the state variable which includes updates
              weightLogs.map(log => (
                <div key={log.id} className="history-item">
                  <button onClick={() => handleDeleteLog('weight', log.id)} className="delete-button" disabled={isLoading}>&times;</button>
                  <strong>{log.weight_kg} kg</strong> <small>{log.log_date}</small>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default HistoryPage;