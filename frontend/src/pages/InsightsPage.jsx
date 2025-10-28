// src/pages/InsightsPage.jsx
import { useState } from 'react';
import '../App.css'; // Reuse App.css for styling

function InsightsPage({ token, userData }) { // Receive token and userData
  // --- Display States (Moved from Dashboard) ---
  const [insight, setInsight] = useState(''); // Current insight
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(''); // Status messages

  // --- History State (Moved from Dashboard, initialized from userData) ---
  const [insightHistory, setInsightHistory] = useState(userData?.ai_prompt_logs || []);

  // --- API Handler (Moved from Dashboard) ---
  const handleGetInsight = async () => {
    setIsLoading(true);
    setInsight(''); // Clear previous insight before fetching new one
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
       // Add to the beginning of the array
       setInsightHistory(prevHistory => [newLogEntry, ...prevHistory]);

      setMessage(''); // Clear loading message
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  // --- Render Insight Section ---
  return (
    <div className="insights-page-layout"> {/* Optional: Add specific layout class if needed */}
      <h1 className="title" style={{ marginBottom: '2rem' }}>AI Insights</h1>

      {/* --- Insight Generation Box --- */}
      <div className="box">
        <h2 className="title-sm">Your Daily Insight</h2>
        <button
          onClick={handleGetInsight}
          disabled={isLoading}
          className="btn btn-primary"
          style={{ width: '100%', marginBottom: '1rem' }}
        >
          {isLoading ? 'Generating...' : 'Get New Insight'}
        </button>

        {/* --- Message/Insight Display Area --- */}
        {message && (
          <p className={`message ${message.startsWith('Error') ? 'message-error' : 'message-success'}`}>
            {message}
          </p>
        )}
        {insight && (
          <div className="insight-box">
            <p>{insight}</p>
          </div>
        )}
      </div>

      {/* --- Insight History Box --- */}
      <div className="box" style={{ marginTop: '2rem' }}> {/* Add margin between boxes */}
        <h2 className="title-sm">Insight History</h2>
        <div className="history-list">
          {insightHistory.length === 0 ? (
            <p className="history-empty">No insights generated yet.</p>
          ) : (
            insightHistory.map(log => (
              <div key={log.id} className="history-item insight-history-item">
                <small>{new Date(log.timestamp).toLocaleString()}</small>
                <p>{log.response}</p>
                {/* No delete for insights for now */}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default InsightsPage;