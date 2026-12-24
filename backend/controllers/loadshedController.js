const NodeCache = require('node-cache');

const keReachCache = new NodeCache({ stdTTL: 600 }); // 10 min cache for KE portal HEAD check

const KARACHI_AREA_PROFILES = {
  'Clifton / DHA': {
    lat: 24.8138,
    lon: 67.0299,
    feederCategory: 'Low-Loss / Exempt Feeder',
    dailyHours: 0,
    slots: [],
    note: 'Exempt from routine load-shedding; only unscheduled or maintenance outages apply.',
  },
  'Saddar / I.I. Chundrigar': {
    lat: 24.8607,
    lon: 67.0104,
    feederCategory: 'Low-Loss / Commercial Exempt',
    dailyHours: 0,
    slots: [],
    note: 'Commercial & civic hub on low-loss feeders with zero scheduled outages.',
  },
  'PECHS / Tariq Road': {
    lat: 24.8719,
    lon: 67.0598,
    feederCategory: 'Low-Loss Feeder',
    dailyHours: 1.5,
    slots: [{ start: '14:00', end: '15:30', label: 'Afternoon Slot' }],
    note: 'Minimal routine outage; ideal to run heavy loads before 2:00 PM on solar.',
  },
  'Bahadurabad': {
    lat: 24.8825,
    lon: 67.0694,
    feederCategory: 'Low-Loss Feeder',
    dailyHours: 1.5,
    slots: [{ start: '15:00', end: '16:30', label: 'Afternoon Slot' }],
    note: 'Single afternoon slot; keep inverter topped up during midday peak sun.',
  },
  'Gulshan-e-Iqbal': {
    lat: 24.9204,
    lon: 67.0942,
    feederCategory: 'Medium-Loss Feeder',
    dailyHours: 3,
    slots: [
      { start: '09:00', end: '10:30', label: 'Morning Slot' },
      { start: '16:30', end: '18:00', label: 'Evening Slot' },
    ],
    note: 'Two 1.5-hour cycles; charge inverter/UPS during midday peak solar (11 AM–3 PM).',
  },
  'Gulistan-e-Jauhar': {
    lat: 24.918,
    lon: 67.129,
    feederCategory: 'Medium-Loss Feeder',
    dailyHours: 4,
    slots: [
      { start: '08:00', end: '10:00', label: 'Morning Slot' },
      { start: '17:30', end: '19:30', label: 'Evening Slot' },
    ],
    note: 'Two 2-hour cycles; schedule water motor between 10:30 AM–2:30 PM.',
  },
  'Federal B Area': {
    lat: 24.9292,
    lon: 67.0647,
    feederCategory: 'Medium-Loss Feeder',
    dailyHours: 3,
    slots: [
      { start: '10:00', end: '11:30', label: 'Morning Slot' },
      { start: '18:00', end: '19:30', label: 'Evening Slot' },
    ],
    note: 'Two 1.5-hour cycles; pre-cool rooms before 6:00 PM.',
  },
  'North Nazimabad': {
    lat: 24.9372,
    lon: 67.0345,
    feederCategory: 'Medium-Loss Feeder',
    dailyHours: 3.5,
    slots: [
      { start: '08:30', end: '10:15', label: 'Morning Slot' },
      { start: '17:00', end: '18:45', label: 'Evening Slot' },
    ],
    note: 'Pre-cool rooms before 5:00 PM if relying on grid/UPS.',
  },
  'Malir / Shah Faisal': {
    lat: 24.8934,
    lon: 67.1965,
    feederCategory: 'Medium-High Loss Feeder',
    dailyHours: 6,
    slots: [
      { start: '07:00', end: '09:00', label: 'Morning Slot' },
      { start: '13:30', end: '15:30', label: 'Afternoon Slot' },
      { start: '21:00', end: '23:00', label: 'Night Slot' },
    ],
    note: 'Three 2-hour cycles; run water motor between 10:00 AM–1:00 PM.',
  },
  'Korangi / Landhi': {
    lat: 24.835,
    lon: 67.152,
    feederCategory: 'High-Loss Feeder',
    dailyHours: 7.5,
    slots: [
      { start: '06:00', end: '08:30', label: 'Morning Slot' },
      { start: '12:30', end: '15:00', label: 'Afternoon Slot' },
      { start: '20:00', end: '22:30', label: 'Night Slot' },
    ],
    note: 'High outage schedule; prioritize battery/solar backup for evening peak.',
  },
  'Orangi / Lyari': {
    lat: 24.89,
    lon: 66.985,
    feederCategory: 'High-Loss Feeder',
    dailyHours: 8,
    slots: [
      { start: '06:30', end: '09:00', label: 'Morning Slot' },
      { start: '13:00', end: '15:30', label: 'Afternoon Slot' },
      { start: '19:30', end: '22:30', label: 'Night Slot' },
    ],
    note: 'Three extended cycles; keep UPS/solar batteries topped up during 9 AM–1 PM.',
  },
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

function findNearestArea(lat, lon) {
  let bestArea = 'Gulshan-e-Iqbal';
  let minKm = Infinity;
  for (const [name, info] of Object.entries(KARACHI_AREA_PROFILES)) {
    const dist = haversineKm(lat, lon, info.lat, info.lon);
    if (dist < minKm) {
      minKm = dist;
      bestArea = name;
    }
  }
  return { area: bestArea, distanceKm: minKm };
}

/**
 * GET /api/loadshedding
 * Supports ?area=..., ?lat=...&lon=..., and ?accountNumber=...
 */
async function getLoadSheddingSchedule(req, res) {
  const rawArea = String(req.query.area || '').trim();
  const accountNumber = String(req.query.accountNumber || '').replace(/\s+/g, '');
  const lat = req.query.lat !== undefined ? Number(req.query.lat) : null;
  const lon = req.query.lon !== undefined ? Number(req.query.lon) : null;

  let resolvedArea = 'Gulshan-e-Iqbal';
  let matchedBy = 'area';
  let distanceKm = null;

  if (
    lat !== null &&
    lon !== null &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lon)
  ) {
    const nearest = findNearestArea(lat, lon);
    resolvedArea = nearest.area;
    distanceKm = nearest.distanceKm;
    matchedBy = 'gps';
  } else if (rawArea) {
    const exact = KARACHI_AREA_PROFILES[rawArea] ? rawArea : null;
    const partial =
      exact ||
      Object.keys(KARACHI_AREA_PROFILES).find((k) =>
        k.toLowerCase().includes(rawArea.toLowerCase())
      );
    resolvedArea = partial || 'Gulshan-e-Iqbal';
  }

  const profile = KARACHI_AREA_PROFILES[resolvedArea];

  let kePortalReachable = keReachCache.get('kePortalReachable');
  if (kePortalReachable === undefined) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    try {
      const keRes = await fetch(
        'https://www.ke.com.pk/customer-services/load-shed-schedule/',
        { method: 'HEAD', signal: controller.signal }
      );
      clearTimeout(timer);
      kePortalReachable = keRes.ok;
    } catch {
      clearTimeout(timer);
      kePortalReachable = false;
    }
    keReachCache.set('kePortalReachable', kePortalReachable);
  }

  return res.status(200).json({
    area: resolvedArea,
    matchedBy,
    distanceKm,
    availableAreas: Object.keys(KARACHI_AREA_PROFILES),
    accountNumber: accountNumber || null,
    kePortalReachable,
    officialPortalUrl: 'https://www.ke.com.pk/customer-services/load-shed-schedule/',
    smsCommand: accountNumber ? `LS ${accountNumber}` : 'LS <13-digit-account-number>',
    smsShortcode: '8119',
    helpline: '118',
    source: 'karachi-feeder-guide',
    schedule: {
      feederCategory: profile.feederCategory,
      dailyHours: profile.dailyHours,
      slots: profile.slots,
      note: profile.note,
    },
  });
}

module.exports = {
  getLoadSheddingSchedule,
};
