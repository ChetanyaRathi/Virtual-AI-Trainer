// src/pages/HomePage.jsx
import { useState } from 'react';
import '../App.css'; // Reuse App.css for styling

function HomePage({ token, userData }) { // Receive token and userData as props
  // --- Form States (Moved from Dashboard) ---
  const [workoutTitle, setWorkoutTitle] = useState('');
  const [workoutDetails, setWorkoutDetails] = useState('');
  const [mealTitle, setMealTitle] = useState('Breakfast');
  const [mealDetails, setMealDetails] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [sleepHours, setSleepHours] = useState(8);
  const [sleepQuality, setSleepQuality] = useState('Good');
  const [stressLevel, setStressLevel] = useState(3);
  // Pre-fill weight from profile, fallback to empty string if profile not loaded yet
  const [currentWeight, setCurrentWeight] = useState(userData?.profile?.weight_kg || '');

  // --- Display States ---
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(''); // Status messages for logging

  // --- API Handlers (Moved from Dashboard) ---
  // Note: These don't update history state here, as history is on another page now.
  // We might want to add a function prop later to refetch data in App.jsx after logging.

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
      setWorkoutTitle(''); setWorkoutDetails(''); // Reset form
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  const handleLogMeal = async (e) => {
    e.preventDefault();
    const calValue = parseInt(calories); const protValue = parseFloat(protein);
    if (isNaN(calValue) || isNaN(protValue) || calValue < 0 || protValue < 0) {
        setMessage("Error: Please enter valid positive numbers for calories and protein."); return;
    }
    setIsLoading(true); setMessage('Logging meal...');
    try {
      const response = await fetch('http://localhost:8000/api/logs/meal', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: mealTitle, details: mealDetails, calories: calValue, protein_g: protValue }),
      });
      const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Failed to log meal');
      setMessage('Meal logged successfully!');
      setMealDetails(''); setCalories(''); setProtein(''); // Reset form
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  const handleLogSleep = async (e) => {
    e.preventDefault(); const sleepValue = parseFloat(sleepHours);
     if (isNaN(sleepValue) || sleepValue < 0) { setMessage("Error: Please enter a valid positive number for sleep hours."); return; }
    setIsLoading(true); setMessage('Logging sleep...');
    try {
      const response = await fetch('http://localhost:8000/api/logs/sleep', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ hours: sleepValue, quality: sleepQuality, stress_level: parseInt(stressLevel) }),
      });
      const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Failed to log sleep');
      setMessage('Sleep logged successfully!');
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };

  const handleLogWeight = async (e) => {
    e.preventDefault(); const weightValue = parseFloat(currentWeight);
    if (isNaN(weightValue) || weightValue <= 0) { setMessage("Error: Please enter a valid positive weight."); return; }
    setIsLoading(true); setMessage('Logging weight...');
    try {
      const response = await fetch('http://localhost:8000/api/logs/weight', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ weight_kg: weightValue }),
      });
      const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Failed to log weight');
      setMessage('Weight logged successfully!');
      // Maybe clear the weight field after logging? Or leave it.
    } catch (error) { setMessage(`Error: ${error.message}`); }
    setIsLoading(false);
  };


  // --- Render Forms ---
  return (
    <div className="home-page-layout"> {/* Use a specific class for layout if needed */}
        {/* You could add a welcome message here too */}
        {/* <h1 className="title">Log Your Day</h1> */}

        {/* Display general messages */}
         {message && (
              <p className={`message ${message.startsWith('Error') ? 'message-error' : 'message-success'}`} style={{ marginBottom: '2rem', textAlign:'center'}}>
                {message}
              </p>
         )}

        {/* Arrange forms, maybe in a grid or flex container */}
        <div className="logging-forms-grid">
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
        </div>
    </div>
  );
}

export default HomePage;