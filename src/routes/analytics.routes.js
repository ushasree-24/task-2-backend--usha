const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

// Analytics endpoints require authentication
router.use(protect);

router.get('/dashboard', analyticsController.getDashboardAnalytics);
router.post('/trigger-cron-simulation', analyticsController.triggerCronSimulation);

module.exports = router;
