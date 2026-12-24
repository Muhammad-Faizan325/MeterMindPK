const express = require('express');
const {
  getNotifications,
  createNotification,
  checkAndSendAlerts,
  markAllRead,
  markOneRead,
  deleteNotification,
} = require('../controllers/notificationController');

const router = express.Router();

router.get('/', getNotifications);
router.post('/', createNotification);
router.post('/check', checkAndSendAlerts);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', markOneRead);
router.delete('/:id', deleteNotification);

module.exports = router;
