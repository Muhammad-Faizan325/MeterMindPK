const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const connectDB = require('../config/db');
const User = require('../models/User');
const Reading = require('../models/Reading');
const Appliance = require('../models/Appliance');
const SolarLog = require('../models/SolarLog');
const Bill = require('../models/Bill');
const {
  getJwtSecret,
  setAuthCookie,
  clearAuthCookie,
} = require('../middleware/auth');
const { seedDemoUser } = require('../seed');

function signToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), isDemo: Boolean(user.isDemo) },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function formatUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    isDemo: Boolean(user.isDemo),
  };
}

/**
 * POST /api/auth/register
 */
async function register(req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(503).json({ error: 'Database not configured (MONGO_URI missing).' });
    }
    await connectDB();

    const { name, email, password } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      isDemo: false,
    });

    const token = signToken(user);
    setAuthCookie(res, token);
    return res.status(201).json({ token, user: formatUser(user) });
  } catch (err) {
    console.error('register error:', err.message);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(503).json({ error: 'Database not configured (MONGO_URI missing).' });
    }
    await connectDB();

    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    setAuthCookie(res, token);
    return res.status(200).json({ token, user: formatUser(user) });
  } catch (err) {
    console.error('login error:', err.message);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
}

/**
 * POST /api/auth/demo
 * Issues a JWT for the dedicated isolated demo account and auto-seeds Karachi demo data if empty.
 */
async function loginDemo(_req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(503).json({ error: 'Database not configured (MONGO_URI missing).' });
    }

    const demoUser = await seedDemoUser({ reset: false });
    const token = signToken(demoUser);
    setAuthCookie(res, token);
    return res.status(200).json({ token, user: formatUser(demoUser) });
  } catch (err) {
    console.error('loginDemo error:', err.message);
    return res.status(500).json({ error: 'Unable to start demo session.' });
  }
}

/**
 * GET /api/auth/account-analytics
 * Returns profile info and small MongoDB analytics for the authenticated user.
 */
async function getAccountAnalytics(req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(200).json({
        user: null,
        stats: {
          totalReadings: 0,
          totalAppliances: 0,
          totalSolarLogs: 0,
          totalBills: 0,
          spikeCount: 0,
          avgBillUnits: 0,
          avgBillPKR: 0,
        },
      });
    }

    await connectDB();
    const [user, totalReadings, totalAppliances, totalSolarLogs, bills] =
      await Promise.all([
        User.findById(req.userId).select('-passwordHash').lean(),
        Reading.countDocuments({ userId: req.userId }),
        Appliance.countDocuments({ userId: req.userId }),
        SolarLog.countDocuments({ userId: req.userId }),
        Bill.find({ userId: req.userId }).sort({ createdAt: 1 }).lean(),
      ]);

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    let spikeCount = 0;
    for (let i = 1; i < bills.length; i += 1) {
      const prev = bills[i - 1];
      const curr = bills[i];
      if (prev.units > 0 && prev.costPKR > 0) {
        const uPct = ((curr.units - prev.units) / prev.units) * 100;
        const cPct = ((curr.costPKR - prev.costPKR) / prev.costPKR) * 100;
        if (uPct > 20 || cPct > 20) spikeCount += 1;
      }
    }

    const totalBills = bills.length;
    const avgBillUnits = totalBills
      ? Math.round(bills.reduce((s, b) => s + b.units, 0) / totalBills)
      : 0;
    const avgBillPKR = totalBills
      ? Math.round(bills.reduce((s, b) => s + b.costPKR, 0) / totalBills)
      : 0;

    return res.status(200).json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        isDemo: Boolean(user.isDemo),
        createdAt: user.createdAt,
      },
      stats: {
        totalReadings,
        totalAppliances,
        totalSolarLogs,
        totalBills,
        spikeCount,
        avgBillUnits,
        avgBillPKR,
      },
    });
  } catch (err) {
    console.error('getAccountAnalytics error:', err.message);
    return res.status(500).json({ error: 'Failed to load account analytics.' });
  }
}

/**
 * POST /api/auth/logout
 * Clears the HttpOnly JWT cookie.
 */
function logout(_req, res) {
  clearAuthCookie(res);
  return res.status(200).json({ loggedOut: true });
}

module.exports = {
  register,
  login,
  loginDemo,
  logout,
  getAccountAnalytics,
};
