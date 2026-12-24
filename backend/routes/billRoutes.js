const express = require('express');
const { getBills, createBill, deleteBill } = require('../controllers/billController');

const router = express.Router();

router.get('/', getBills);
router.post('/', createBill);
router.delete('/:id', deleteBill);

module.exports = router;
