const connectDB = require('../config/db');
const Bill = require('../models/Bill');

function annotateSpikes(bills) {
  // bills sorted newest first; compare each bill ONLY to the previous bill for the SAME location
  return bills.map((bill, idx) => {
    const locKey = String(bill.locationName || '').trim().toLowerCase();
    const prev = bills
      .slice(idx + 1)
      .find((b) => String(b.locationName || '').trim().toLowerCase() === locKey);

    if (!prev || prev.units <= 0 || prev.costPKR <= 0) {
      return { ...bill, isSpike: false, unitDeltaPct: 0, costDeltaPct: 0 };
    }

    const rawUnitPct = ((bill.units - prev.units) / prev.units) * 100;
    const rawCostPct = ((bill.costPKR - prev.costPKR) / prev.costPKR) * 100;
    const unitDeltaPct = Math.round(rawUnitPct);
    const costDeltaPct = Math.round(rawCostPct);
    // Flag rises strictly above 20% only (20% -> false, >20% -> true)
    const isSpike = rawUnitPct > 20 || rawCostPct > 20;

    return {
      ...bill,
      isSpike,
      unitDeltaPct,
      costDeltaPct,
      comparedToMonth: prev.billingMonth,
    };
  });
}

module.exports.annotateSpikes = annotateSpikes;

/**
 * GET /api/bills
 */
async function getBills(req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(200).json({ bills: [] });
    }
    await connectDB();
    const docs = await Bill.find({ userId: req.userId }).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ bills: annotateSpikes(docs) });
  } catch (err) {
    console.error('getBills error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch bills ledger.' });
  }
}

/**
 * POST /api/bills
 */
async function createBill(req, res) {
  try {
    const {
      locationName,
      locationType = 'Home',
      billingMonth,
      units,
      costPKR,
    } = req.body || {};

    if (!locationName || !String(locationName).trim()) {
      return res.status(400).json({ error: 'locationName is required.' });
    }
    if (!billingMonth || !String(billingMonth).trim()) {
      return res.status(400).json({ error: 'billingMonth is required.' });
    }

    const validType = ['Campus', 'Home', 'Hospital'].includes(locationType)
      ? locationType
      : 'Home';
    const parsedUnits = Number(units);
    const parsedCost = Number(costPKR);

    if (Number.isNaN(parsedUnits) || parsedUnits < 0) {
      return res.status(400).json({ error: 'Valid units (>= 0) is required.' });
    }
    if (Number.isNaN(parsedCost) || parsedCost < 0) {
      return res.status(400).json({ error: 'Valid costPKR (>= 0) is required.' });
    }

    if (!process.env.MONGO_URI) {
      return res.status(201).json({
        bill: {
          _id: `local-bill-${Date.now()}`,
          locationName: String(locationName).trim(),
          locationType: validType,
          billingMonth: String(billingMonth).trim(),
          units: parsedUnits,
          costPKR: parsedCost,
          createdAt: new Date().toISOString(),
        },
      });
    }

    await connectDB();
    const created = await Bill.create({
      userId: req.userId,
      locationName: String(locationName).trim(),
      locationType: validType,
      billingMonth: String(billingMonth).trim(),
      units: parsedUnits,
      costPKR: parsedCost,
    });

    return res.status(201).json({ bill: created });
  } catch (err) {
    console.error('createBill error:', err.message);
    return res.status(500).json({ error: 'Failed to save bill.' });
  }
}

/**
 * DELETE /api/bills/:id
 */
async function deleteBill(req, res) {
  try {
    const { id } = req.params;
    if (!process.env.MONGO_URI) {
      return res.status(200).json({ deleted: true, id });
    }
    await connectDB();
    const deleted = await Bill.findOneAndDelete({ _id: id, userId: req.userId });
    if (!deleted) {
      return res.status(404).json({ error: 'Bill not found.' });
    }
    return res.status(200).json({ deleted: true, id });
  } catch (err) {
    console.error('deleteBill error:', err.message);
    return res.status(500).json({ error: 'Failed to delete bill.' });
  }
}

module.exports = {
  getBills,
  createBill,
  deleteBill,
  annotateSpikes,
};
