const express = require('express');
const upload = require('../middleware/upload');
const {
  scanMeter,
  scanBill,
  getLatestReading,
  saveReading,
} = require('../controllers/scanController');

const router = express.Router();

router.post('/meter', upload.single('image'), scanMeter);
router.post('/bill', upload.single('image'), scanBill);
router.get('/reading', getLatestReading);
router.post('/reading', saveReading);

module.exports = router;
