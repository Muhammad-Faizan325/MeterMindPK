const express = require('express');
const { getLoadSheddingSchedule } = require('../controllers/loadshedController');

const router = express.Router();

router.get('/', getLoadSheddingSchedule);

module.exports = router;
