import React from 'react';
// We will move chart components here
import CalorieProteinChart from '../CalorieProteinChart';
import SleepChart from '../SleepChart';
import WeightChart from '../WeightChart';

function ChartsPage({ token, userData }) {
  const meals = userData?.recent_meals || [];
  const sleepLogs = userData?.sleep_logs || [];
  const weightLogs = userData?.weight_logs || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <h1>Charts</h1>
       <div className="box"> <CalorieProteinChart mealLogs={meals} /> </div>
       <div className="box"> <SleepChart sleepLogs={sleepLogs} /> </div>
       <div className="box"> <WeightChart weightLogs={weightLogs} /> </div>
    </div>
  );
}
export default ChartsPage;