const express = require('express');
const {
  register,
  login,
  loginDemo,
  logout,
  getAccountAnalytics,
} = require('../controllers/authController');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/demo', loginDemo);
router.post('/logout', logout);
router.get('/account-analytics', auth, getAccountAnalytics);

module.exports = router;
