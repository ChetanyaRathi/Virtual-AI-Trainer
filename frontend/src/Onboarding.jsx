// src/Onboarding.jsx

import { useState } from 'react';
import './App.css'; // We can reuse the same CSS

function Onboarding({ token, onProfileCreated }) {
  const [firstName, setFirstName] = useState('');
  const [age, setAge] = useState(25);
  const [weight, setWeight] = useState(70);
  const [height, setHeight] = useState(175);
  const [goal, setGoal] = useState('lose_weight');
  const [activityLevel, setActivityLevel] = useState('sedentary');

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');

    const profileData = {
      first_name: firstName,
      age: parseInt(age),
      weight_kg: parseFloat(weight),
      height_cm: parseFloat(height),
      goal: goal,
      activity_level: activityLevel
    };

    try {
      const response = await fetch('http://localhost:8000/api/onboarding/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Send the auth token!
        },
        body: JSON.stringify(profileData),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to create profile');
      }

      // Tell the parent (App.jsx) that we're done!
      onProfileCreated(data); 

    } catch (error) {
      setMessage(`Error: ${error.message}`);
    }
    setIsLoading(false);
  };

  return (
    <div className="app-container">
      <div className="box">
        <h1 className="title">Complete Your Profile</h1>
        <p style={{ textAlign: 'center', marginBottom: '1rem', color: '#a0aec0' }}>
          Welcome! Let's get some basic info to personalize your plan.
        </p>
        <form className="form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="First Name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="form-input"
            required
          />
          <input
            type="number"
            placeholder="Age"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="form-input"
            required
          />
          <input
            type="number"
            step="0.1"
            placeholder="Weight (in kg)"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="form-input"
            required
          />
          <input
            type="number"
            placeholder="Height (in cm)"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            className="form-input"
            required
          />
          <select value={goal} onChange={(e) => setGoal(e.target.value)} className="form-input">
            <option value="lose_weight">Lose Weight</option>
            <option value="gain_muscle">Gain Muscle</option>
            <option value="maintain">Maintain Weight</option>
          </select>
          <select value={activityLevel} onChange={(e) => setActivityLevel(e.target.value)} className="form-input">
            <option value="sedentary">Sedentary</option>
            <option value="light">Lightly Active</option>
            <option value="moderate">Moderately Active</option>
            <option value="active">Very Active</option>
          </select>

          <button type="submit" disabled={isLoading} className="btn btn-primary">
            {isLoading ? 'Saving...' : 'Save Profile'}
          </button>

          {message && (
            <p className={`message ${message.startsWith('Error') ? 'message-error' : 'message-success'}`}>
              {message}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export default Onboarding;