const NodeCache = require('node-cache');
const connectDB = require('../config/db');
const SolarLog = require('../models/SolarLog');

const forecastCache = new NodeCache({ stdTTL: 900, checkperiod: 120 }); // 15 min TTL

function mapWeatherCondition(weatherCode, cloudCover, rainMm) {
  const code = Number(weatherCode) || 0;
  const cloud = Number(cloudCover) || 0;
  const rain = Number(rainMm) || 0;

  // WMO codes: 51-67 drizzle/rain, 80-82 showers, 95-99 thunderstorm
  if (
    rain >= 1.5 ||
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    code >= 95
  ) {
    return { condition: 'Rainy', icon: 'rain', derate: 0.55 };
  }
  if (code === 3 || code === 45 || code === 48 || cloud >= 65) {
    return { condition: 'Cloudy', icon: 'cloud', derate: 0.75 };
  }
  if (code === 2 || cloud >= 25) {
    return { condition: 'Partly Cloudy', icon: 'partly-cloudy', derate: 0.9 };
  }
  return { condition: 'Sunny', icon: 'sun', derate: 1.0 };
}

function buildFallbackForecast(systemKw = 5, efficiency = 0.8) {
  const pattern = [
    { rad: 20.5, cloud: 8, rain: 0, prob: 5, code: 0 },
    { rad: 21.8, cloud: 5, rain: 0, prob: 5, code: 0 },
    { rad: 18.4, cloud: 34, rain: 0, prob: 15, code: 2 },
    { rad: 22.1, cloud: 6, rain: 0, prob: 5, code: 0 },
    { rad: 14.2, cloud: 72, rain: 0.4, prob: 35, code: 3 },
    { rad: 10.6, cloud: 86, rain: 4.8, prob: 75, code: 61 },
    { rad: 21.2, cloud: 10, rain: 0, prob: 10, code: 1 },
    { rad: 22.4, cloud: 4, rain: 0, prob: 5, code: 0 },
    { rad: 19.6, cloud: 28, rain: 0, prob: 10, code: 2 },
    { rad: 15.8, cloud: 68, rain: 0.2, prob: 30, code: 3 },
    { rad: 21.5, cloud: 12, rain: 0, prob: 5, code: 1 },
    { rad: 22.9, cloud: 5, rain: 0, prob: 5, code: 0 },
    { rad: 17.9, cloud: 38, rain: 0, prob: 20, code: 2 },
    { rad: 21.0, cloud: 9, rain: 0, prob: 5, code: 0 },
  ];

  const today = new Date();
  return pattern.map((item, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() + idx);
    const { condition, icon, derate } = mapWeatherCondition(
      item.code,
      item.cloud,
      item.rain
    );
    const predictedKwh =
      Math.round(systemKw * item.rad * 0.2778 * efficiency * derate * 10) / 10;

    return {
      date: d.toISOString().slice(0, 10),
      radiationSum: item.rad,
      cloudCover: item.cloud,
      rainMm: item.rain,
      rainProb: item.prob,
      weatherCode: item.code,
      condition,
      icon,
      predictedKwh,
    };
  });
}

/**
 * GET /api/solar/forecast
 * Proxies Open-Meteo 14-day Karachi solar & weather forecast.
 */
async function getForecast(req, res) {
  const systemKw = Math.max(0.1, Math.min(100, Number(req.query.systemKw) || 5));
  const efficiency = Math.max(0.3, Math.min(1, Number(req.query.efficiency) || 0.8));

  const cacheKey = `solar:${systemKw}:${efficiency}`;
  const cached = forecastCache.get(cacheKey);
  if (cached) {
    return res.status(200).json({ ...cached, cached: true });
  }

  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=24.86&longitude=67.01&forecast_days=14&daily=shortwave_radiation_sum,cloud_cover_mean,precipitation_sum,precipitation_probability_max,weather_code&timezone=Asia%2FKarachi';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }

    const data = await response.json();
    const daily = data?.daily || {};
    const dates = daily.time || [];
    const radiation = daily.shortwave_radiation_sum || [];
    const cloudCover = daily.cloud_cover_mean || [];
    const precipitation = daily.precipitation_sum || [];
    const rainProb = daily.precipitation_probability_max || [];
    const weatherCodes = daily.weather_code || [];

    if (!dates.length) {
      throw new Error('Empty forecast data from Open-Meteo');
    }

    const forecast = dates.slice(0, 14).map((date, idx) => {
      const radMj = Number(radiation[idx]) || 18;
      const cloud = Math.round(Number(cloudCover[idx]) || 0);
      const rainMm = Math.round((Number(precipitation[idx]) || 0) * 10) / 10;
      const prob = Math.round(Number(rainProb[idx]) || 0);
      const wCode = Number(weatherCodes[idx]) || 0;

      const { condition, icon, derate } = mapWeatherCondition(wCode, cloud, rainMm);
      const predictedKwh =
        Math.round(systemKw * radMj * 0.2778 * efficiency * derate * 10) / 10;

      return {
        date,
        radiationSum: Math.round(radMj * 10) / 10,
        cloudCover: cloud,
        rainMm,
        rainProb: prob,
        weatherCode: wCode,
        condition,
        icon,
        predictedKwh,
      };
    });

    const payload = {
      location: 'Karachi, PK',
      systemKw,
      efficiency,
      source: 'open-meteo',
      forecast,
    };
    forecastCache.set(cacheKey, payload);
    return res.status(200).json({ ...payload, cached: false });
  } catch (err) {
    clearTimeout(timer);
    console.warn('Open-Meteo fallback triggered:', err.message);
    return res.status(200).json({
      location: 'Karachi, PK',
      systemKw,
      efficiency,
      source: 'fallback',
      forecast: buildFallbackForecast(systemKw, efficiency),
    });
  }
}

/**
 * GET /api/solar/log
 */
async function getSolarLogs(req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(200).json({ logs: [] });
    }
    await connectDB();
    const logs = await SolarLog.find({ userId: req.userId })
      .sort({ date: -1 })
      .limit(30)
      .lean();
    return res.status(200).json({ logs });
  } catch (err) {
    console.error('getSolarLogs error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch solar logs.' });
  }
}

/**
 * POST /api/solar/log
 */
async function saveSolarLog(req, res) {
  try {
    const { systemKw, generatedToday, usedToday = 0, date } = req.body || {};
    const kw = Number(systemKw);
    const gen = Number(generatedToday);
    const used = Number(usedToday) || 0;

    if (Number.isNaN(kw) || kw <= 0) {
      return res.status(400).json({ error: 'Valid systemKw (> 0) is required.' });
    }
    if (Number.isNaN(gen) || gen < 0) {
      return res.status(400).json({ error: 'Valid generatedToday (>= 0) is required.' });
    }

    if (!process.env.MONGO_URI) {
      return res.status(201).json({
        log: {
          _id: `local-${Date.now()}`,
          systemKw: kw,
          generatedToday: gen,
          usedToday: used,
          date: date || new Date().toISOString(),
        },
      });
    }

    await connectDB();
    const created = await SolarLog.create({
      userId: req.userId,
      systemKw: kw,
      generatedToday: gen,
      usedToday: used,
      date: date ? new Date(date) : new Date(),
    });

    return res.status(201).json({ log: created });
  } catch (err) {
    console.error('saveSolarLog error:', err.message);
    return res.status(500).json({ error: 'Failed to save solar log.' });
  }
}

module.exports = {
  getForecast,
  getSolarLogs,
  saveSolarLog,
};
