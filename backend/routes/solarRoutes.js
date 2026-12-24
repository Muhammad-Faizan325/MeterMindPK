const express = require('express');
const {
  getForecast,
  getSolarLogs,
  saveSolarLog,
} = require('../controllers/solarController');

const router = express.Router();

router.get('/forecast', getForecast);
router.get('/log', getSolarLogs);
router.post('/log', saveSolarLog);

module.exports = router;
