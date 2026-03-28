const express = require('express');
const router = express.Router();
const { 
  getDashboard, 
  getSummary, 
  getForecast, 
  setBudget, 
  getBudget,
  getForecastCustomizations,
  saveForecastCustomizations,
  resetForecastCustomizations
} = require('../controllers/dashboard.controller');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getDashboard);
router.get('/summary', protect, getSummary);
router.get('/forecast', protect, getForecast);
router.post('/budget', protect, setBudget);
router.get('/budget', protect, getBudget);

// New forecast customization endpoints
router.get('/forecast/customizations', protect, getForecastCustomizations);
router.post('/forecast/customizations', protect, saveForecastCustomizations);
router.post('/forecast/customizations/reset', protect, resetForecastCustomizations);

module.exports = router;
