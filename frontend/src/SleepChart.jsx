import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

function SleepChart({ sleepLogs }) {
  const sortedLogs = [...sleepLogs].sort((a, b) => new Date(a.log_date) - new Date(b.log_date));

  const chartData = {
    labels: sortedLogs.map(log => log.log_date),
    datasets: [
      {
        label: 'Hours Slept',
        data: sortedLogs.map(log => log.hours),
        borderColor: 'rgb(153, 102, 255)', // Purple
        backgroundColor: 'rgba(153, 102, 255, 0.5)',
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      title: { display: true, text: 'Sleep Duration Over Time' },
    },
    scales: {
      y: { beginAtZero: true, title: {display: true, text: 'Hours'} },
    }
  };

  return <Line options={options} data={chartData} />;
}

export default SleepChart;