const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');

router.get('/', async (req, res) => {
  let dbStatus = 'disconnected';
  try {
    const connection = await pool.getConnection();
    await connection.query('SELECT 1');
    connection.release();
    dbStatus = 'connected';
  } catch (err) {
    dbStatus = `error: ${err.message}`;
  }

  return res.status(200).json({
    status: 'ok',
    service: 'Cloud-Based Smart Waste Collection Monitoring System API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    database: {
      status: dbStatus,
      name: process.env.DB_NAME || 'smart_waste_management'
    },
    environment: process.env.NODE_ENV || 'development'
  });
});

module.exports = router;
