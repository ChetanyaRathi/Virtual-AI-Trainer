import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

function CalorieProteinChart({ mealLogs }) {
  // Aggregate data by date
  const dailyData = mealLogs.reduce((acc, log) => {
    const date = log.log_date;
    if (!acc[date]) {
      acc[date] = { calories: 0, protein: 0 };
    }
    acc[date].calories += log.calories || 0;
    acc[date].protein += log.protein_g || 0;
    return acc;
  }, {});

  const sortedDates = Object.keys(dailyData).sort((a, b) => new Date(a) - new Date(b));

  const chartData = {
    labels: sortedDates,
    datasets: [
      {
        label: 'Calories',
        data: sortedDates.map(date => dailyData[date].calories),
        borderColor: 'rgb(54, 162, 235)', // Blue
        backgroundColor: 'rgba(54, 162, 235, 0.5)',
        yAxisID: 'y', // Assign to left y-axis
      },
      {
        label: 'Protein (g)',
        data: sortedDates.map(date => dailyData[date].protein),
        borderColor: 'rgb(75, 192, 192)', // Green
        backgroundColor: 'rgba(75, 192, 192, 0.5)',
        yAxisID: 'y1', // Assign to right y-axis
      },
    ],
  };

  const options = {
    responsive: true,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      title: { display: true, text: 'Daily Calories & Protein Intake' },
    },
    scales: {
      y: { // Left y-axis for calories
        type: 'linear',
        display: true,
        position: 'left',
        title: { display: true, text: 'Calories'}
      },
      y1: { // Right y-axis for protein
        type: 'linear',
        display: true,
        position: 'right',
        title: { display: true, text: 'Protein (g)'},
        grid: { drawOnChartArea: false }, // only want the grid lines for one axis
      },
    },
  };

  return <Line options={options} data={chartData} />;
}

export default CalorieProteinChart;