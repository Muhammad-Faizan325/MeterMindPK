const express = require('express');
const {
  getAppliances,
  createAppliance,
  deleteAppliance,
} = require('../controllers/applianceController');

const router = express.Router();

router.get('/', getAppliances);
router.post('/', createAppliance);
router.delete('/:id', deleteAppliance);

module.exports = router;
