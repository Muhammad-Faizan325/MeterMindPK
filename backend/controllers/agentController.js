const { GoogleGenAI } = require('@google/genai');
const TARIFF_CONFIG = require('../config/tariffConfig');

function buildFallbackReply(question = '', context = {}) {
  const q = question.toLowerCase();
  if (context.hasReading === false || context.currentReading === null) {
    return 'No meter reading is logged yet. Scan your meter photo or enter a reading on the Dashboard first.';
  }
  const limit = TARIFF_CONFIG.protectedSlabLimit;
  const unitsUsed = context.unitsUsed ?? 0;
  const daysRemaining = context.daysRemaining ?? 15;
  const safeDaily = context.safeDailyAllowance ?? 0;
  const remaining = Math.max(0, limit - unitsUsed);

  if (q.includes('ac') || q.includes('a.c')) {
    const hrs = Math.max(0, Math.floor(safeDaily / 1.35));
    return `You are at ${unitsUsed}/${limit} kWh with ${remaining} kWh left over ${daysRemaining} days (${safeDaily} kWh/day safe budget). You can run a 1.5T inverter AC at 26°C for ~${hrs} hour(s) tonight without crossing the ${limit}-unit cliff.`;
  }
  return `You have used ${unitsUsed}/${limit} kWh with ${remaining} kWh buffer across ${daysRemaining} remaining days (${safeDaily} kWh/day safe allowance). Shift heavy loads like your water motor to peak solar hours to stay protected.`;
}

/**
 * POST /api/agent/chat
 * Context-aware Gemini Energy Advisor for Karachi households.
 */
async function chatWithAgent(req, res) {
  const { question, context = {}, history = [] } = req.body || {};

  if (!question || typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ error: 'A non-empty question is required.' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = [
      'You are MeterMind AI, a simple energy helper for Karachi K-Electric households.',
      'CRITICAL: Reply strictly in the exact language of the User Question (English if asked in English; switch only if the question is in another language).',
      'FORMAT: Keep your reply ultra-short, simple, and easy to scan—maximum 2 short sentences OR 2–3 tiny bullet points (under 40 words total). Never write long paragraphs.',
      'If context.hasReading is false or currentReading is null, or topAppliances is empty, or systemKw is 0 when asked about those topics, clearly say that data is missing and ask the user to add it.',
      'Use everyday words and the exact numbers from context (unitsUsed, daysRemaining, safeDailyAllowance, topAppliances, forecast14DayTotal).',
    ].join(' ');

    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .filter((m) => m && typeof m.text === 'string' && m.text.trim())
          .map((m) => ({
            role: m.role === 'user' ? 'user' : 'model',
            parts: [{ text: String(m.text).trim() }],
          }))
      : [];

    const userTurnText = `Household Context (JSON):\n${JSON.stringify(
      context
    )}\n\nUser Question: ${question.trim()}`;

    const contents = [
      ...formattedHistory,
      { role: 'user', parts: [{ text: userTurnText }] },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents,
      config: {
        systemInstruction,
        temperature: 0.4,
        maxOutputTokens: 120,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      throw new Error('Empty response returned from Gemini');
    }

    return res.status(200).json({ reply, isFallback: false });
  } catch (err) {
    console.error('Gemini Agent Error:', err?.message || err);
    return res.status(200).json({
      reply: buildFallbackReply(question, context),
      isFallback: true,
      fallbackReason: err?.message || 'Unknown Gemini error',
    });
  }
}

module.exports = {
  chatWithAgent,
};
