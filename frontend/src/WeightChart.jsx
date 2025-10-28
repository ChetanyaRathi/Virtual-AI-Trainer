import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

function WeightChart({ weightLogs }) {
  const sortedLogs = [...weightLogs].sort((a, b) => new Date(a.log_date) - new Date(b.log_date));

  const chartData = {
    labels: sortedLogs.map(log => log.log_date),
    datasets: [
      {
        label: 'Weight (kg)',
        data: sortedLogs.map(log => log.weight_kg),
        borderColor: 'rgb(255, 99, 132)', // Red
        backgroundColor: 'rgba(255, 99, 132, 0.5)',
      },
    ],
  };

   const options = {
    responsive: true,
    plugins: {
      title: { display: true, text: 'Weight Change Over Time' },
    },
    scales: {
      y: { title: {display: true, text: 'Weight (kg)'} },
    }
  };

  return <Line options={options} data={chartData} />;
}

export default WeightChart;