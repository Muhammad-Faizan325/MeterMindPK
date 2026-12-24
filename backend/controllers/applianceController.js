const connectDB = require('../config/db');
const Appliance = require('../models/Appliance');

/**
 * Helper to compute monthly kWh for a single appliance entry.
 */
function calculateMonthlyKwh(watts, hoursPerDay, quantity = 1) {
  const w = Math.max(0, Number(watts) || 0);
  const h = Math.max(0, Number(hoursPerDay) || 0);
  const q = Math.max(1, Number(quantity) || 1);
  return Math.round(((w * h * 30 * q) / 1000) * 10) / 10;
}

/**
 * GET /api/appliances
 */
async function getAppliances(req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(200).json({
        appliances: [],
        totalMonthlyKwh: 0,
      });
    }

    await connectDB();
    const docs = await Appliance.find({ userId: req.userId }).sort({ createdAt: -1 }).lean();

    const appliances = docs.map((item) => ({
      ...item,
      monthlyKwh: calculateMonthlyKwh(item.watts, item.hoursPerDay, item.quantity),
    }));

    const totalMonthlyKwh =
      Math.round(appliances.reduce((sum, a) => sum + a.monthlyKwh, 0) * 10) / 10;

    return res.status(200).json({ appliances, totalMonthlyKwh });
  } catch (err) {
    console.error('getAppliances error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch appliances.' });
  }
}

/**
 * POST /api/appliances
 */
async function createAppliance(req, res) {
  try {
    const { name, watts, hoursPerDay, quantity = 1 } = req.body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Appliance name is required.' });
    }

    const parsedWatts = Number(watts);
    const parsedHours = Number(hoursPerDay);
    const parsedQty = Math.max(1, Number(quantity) || 1);

    if (Number.isNaN(parsedWatts) || parsedWatts <= 0) {
      return res.status(400).json({ error: 'Valid positive watts value is required.' });
    }

    if (Number.isNaN(parsedHours) || parsedHours < 0 || parsedHours > 24) {
      return res.status(400).json({ error: 'hoursPerDay must be between 0 and 24.' });
    }

    const monthlyKwh = calculateMonthlyKwh(parsedWatts, parsedHours, parsedQty);

    if (!process.env.MONGO_URI) {
      return res.status(201).json({
        appliance: {
          _id: `local-${Date.now()}`,
          name: name.trim(),
          watts: parsedWatts,
          hoursPerDay: parsedHours,
          quantity: parsedQty,
          monthlyKwh,
        },
      });
    }

    await connectDB();
    const created = await Appliance.create({
      userId: req.userId,
      name: name.trim(),
      watts: parsedWatts,
      hoursPerDay: parsedHours,
      quantity: parsedQty,
    });

    return res.status(201).json({
      appliance: {
        ...created.toObject(),
        monthlyKwh,
      },
    });
  } catch (err) {
    console.error('createAppliance error:', err.message);
    return res.status(500).json({ error: 'Failed to save appliance.' });
  }
}

/**
 * DELETE /api/appliances/:id
 */
async function deleteAppliance(req, res) {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'Appliance ID is required.' });
    }

    if (!process.env.MONGO_URI) {
      return res.status(200).json({ deleted: true, id });
    }

    await connectDB();
    const deleted = await Appliance.findOneAndDelete({ _id: id, userId: req.userId });
    if (!deleted) {
      return res.status(404).json({ error: 'Appliance not found.' });
    }

    return res.status(200).json({ deleted: true, id });
  } catch (err) {
    console.error('deleteAppliance error:', err.message);
    return res.status(500).json({ error: 'Failed to delete appliance.' });
  }
}

module.exports = {
  calculateMonthlyKwh,
  getAppliances,
  createAppliance,
  deleteAppliance,
};
