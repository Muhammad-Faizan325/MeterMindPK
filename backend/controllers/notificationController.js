const TARIFF_CONFIG = require('../config/tariffConfig');
const connectDB = require('../config/db');
const Notification = require('../models/Notification');
const Reading = require('../models/Reading');
const Bill = require('../models/Bill');

/**
 * GET /api/notifications
 */
async function getNotifications(req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(200).json({ notifications: [], unreadCount: 0 });
    }
    await connectDB();
    const notifications = await Notification.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.status(200).json({ notifications, unreadCount });
  } catch (err) {
    console.error('getNotifications error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
}

/**
 * POST /api/notifications
 * Send/create a notification for the authenticated user.
 */
async function createNotification(req, res) {
  try {
    const { title, message, type = 'system' } = req.body || {};
    if (!title || !String(title).trim() || !message || !String(message).trim()) {
      return res.status(400).json({ error: 'title and message are required.' });
    }

    const validTypes = [
      'slab_warning',
      'bill_spike',
      'solar_tip',
      'load_shedding',
      'system',
    ];
    const safeType = validTypes.includes(type) ? type : 'system';

    if (!process.env.MONGO_URI) {
      return res.status(201).json({
        notification: {
          _id: `local-notif-${Date.now()}`,
          title: String(title).trim(),
          message: String(message).trim(),
          type: safeType,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
      });
    }

    await connectDB();
    const created = await Notification.create({
      userId: req.userId,
      title: String(title).trim(),
      message: String(message).trim(),
      type: safeType,
    });

    return res.status(201).json({ notification: created });
  } catch (err) {
    console.error('createNotification error:', err.message);
    return res.status(500).json({ error: 'Failed to create notification.' });
  }
}

/**
 * POST /api/notifications/check
 * Evaluates user's latest reading & bills and dispatches smart slab/spike alerts if needed.
 */
async function checkAndSendAlerts(req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(200).json({ created: [] });
    }

    await connectDB();
    const [latestReading, bills] = await Promise.all([
      Reading.findOne({ userId: req.userId }).sort({ createdAt: -1 }).lean(),
      Bill.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(2).lean(),
    ]);

    const candidates = [];

    if (latestReading) {
      const limit = TARIFF_CONFIG.protectedSlabLimit;
      const unitsUsed = Math.max(
        0,
        latestReading.readingKwh - (latestReading.prevReading || 0)
      );
      if (unitsUsed > limit) {
        candidates.push({
          title: `${limit}-Unit Slab Cliff Crossed`,
          message: `You are at ${unitsUsed} kWh. Shift heavy loads to solar immediately to limit unprotected KE charges.`,
          type: 'slab_warning',
        });
      } else if (unitsUsed >= TARIFF_CONFIG.watchThresholdUnits) {
        candidates.push({
          title: `Slab Watch: ${unitsUsed} / ${limit} kWh Used`,
          message: `Only ${limit - unitsUsed} kWh buffer left this cycle. Keep AC runtime trimmed to stay under Rs. ${TARIFF_CONFIG.tier2ApproxMaxBillPKR.toLocaleString('en-PK')}.`,
          type: 'slab_warning',
        });
      }
    }

    if (bills.length >= 2) {
      const [latest, prev] = bills;
      if (prev.units > 0 && prev.costPKR > 0) {
        const unitPct = Math.round(((latest.units - prev.units) / prev.units) * 100);
        const costPct = Math.round(((latest.costPKR - prev.costPKR) / prev.costPKR) * 100);
        if (unitPct > 20 || costPct > 20) {
          candidates.push({
            title: `Bill Spike Alert (${latest.billingMonth})`,
            message: `${latest.locationName} jumped +${Math.max(
              unitPct,
              costPct
            )}% vs ${prev.billingMonth}. Inspect anomalies in Bill Decoder.`,
            type: 'bill_spike',
          });
        }
      }
    }

    if (candidates.length === 0) {
      candidates.push({
        title: 'Energy Budget On Track',
        message:
          'No slab cliff or bill spikes detected right now. Peak solar window is 11 AM–3 PM.',
        type: 'solar_tip',
      });
    }

    // Avoid duplicating identical titles within the last 12 hours
    const since = new Date(Date.now() - 12 * 3600 * 1000);
    const recent = await Notification.find({
      userId: req.userId,
      createdAt: { $gte: since },
    })
      .select('title')
      .lean();
    const recentTitles = new Set(recent.map((r) => r.title));

    const toInsert = candidates
      .filter((c) => !recentTitles.has(c.title))
      .map((c) => ({ ...c, userId: req.userId }));

    const created =
      toInsert.length > 0 ? await Notification.insertMany(toInsert) : [];

    return res.status(200).json({ created });
  } catch (err) {
    console.error('checkAndSendAlerts error:', err.message);
    return res.status(500).json({ error: 'Failed to evaluate alerts.' });
  }
}

/**
 * PATCH /api/notifications/read-all
 */
async function markAllRead(req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(200).json({ updated: true });
    }
    await connectDB();
    await Notification.updateMany(
      { userId: req.userId, isRead: false },
      { $set: { isRead: true } }
    );
    return res.status(200).json({ updated: true });
  } catch (err) {
    console.error('markAllRead error:', err.message);
    return res.status(500).json({ error: 'Failed to mark notifications read.' });
  }
}

/**
 * PATCH /api/notifications/:id/read
 */
async function markOneRead(req, res) {
  try {
    const { id } = req.params;
    if (!process.env.MONGO_URI) {
      return res.status(200).json({ updated: true, id });
    }
    await connectDB();
    const updated = await Notification.findOneAndUpdate(
      { _id: id, userId: req.userId },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ error: 'Notification not found.' });
    }
    return res.status(200).json({ updated: true, id });
  } catch (err) {
    console.error('markOneRead error:', err.message);
    return res.status(500).json({ error: 'Failed to update notification.' });
  }
}

/**
 * DELETE /api/notifications/:id
 */
async function deleteNotification(req, res) {
  try {
    const { id } = req.params;
    if (!process.env.MONGO_URI) {
      return res.status(200).json({ deleted: true, id });
    }
    await connectDB();
    const deleted = await Notification.findOneAndDelete({ _id: id, userId: req.userId });
    if (!deleted) {
      return res.status(404).json({ error: 'Notification not found.' });
    }
    return res.status(200).json({ deleted: true, id });
  } catch (err) {
    console.error('deleteNotification error:', err.message);
    return res.status(500).json({ error: 'Failed to delete notification.' });
  }
}

module.exports = {
  getNotifications,
  createNotification,
  checkAndSendAlerts,
  markAllRead,
  markOneRead,
  deleteNotification,
};
