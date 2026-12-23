require('dotenv').config();
const http = require('http');
const app = require('./app');
const { testConnection } = require('./config/db');
const { startSimulationCron, stopSimulationCron } = require('./services/simulationService');

const PORT = parseInt(process.env.PORT || '5000', 10);

const server = http.createServer(app);

const startServer = async () => {
  // Test MySQL DB connection
  await testConnection();

  // Start background sensor simulation
  const simulationInterval = parseInt(process.env.SIMULATION_INTERVAL_SECONDS || '30', 10);
  startSimulationCron(simulationInterval);

  server.listen(PORT, () => {
    console.log('====================================================');
    console.log(` SMART WASTE COLLECTION MONITORING SYSTEM - BACKEND `);
    console.log(` Status: RUNNING`);
    console.log(` Port: ${PORT}`);
    console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(` Health check: http://localhost:${PORT}/api/health`);
    console.log('====================================================');
  });
};

// Graceful termination handling
const handleShutdown = () => {
  console.log('\nShutting down gracefully...');
  stopSimulationCron();
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', handleShutdown);
process.on('SIGINT', handleShutdown);

startServer();
