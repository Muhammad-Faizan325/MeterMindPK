const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'metermind_token';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'metermind_dev_jwt_secret_change_in_prod';
}

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  };
}

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, getCookieOptions());
}

function clearAuthCookie(res) {
  const opts = getCookieOptions();
  res.clearCookie(COOKIE_NAME, {
    httpOnly: opts.httpOnly,
    secure: opts.secure,
    sameSite: opts.sameSite,
    path: '/',
  });
}

function auth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const cookieToken = req.cookies?.[COOKIE_NAME] || null;
  const token = cookieToken || bearerToken;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.userId = payload.userId;
    req.isDemo = Boolean(payload.isDemo);
    return next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

module.exports = {
  auth,
  getJwtSecret,
  setAuthCookie,
  clearAuthCookie,
  COOKIE_NAME,
};
