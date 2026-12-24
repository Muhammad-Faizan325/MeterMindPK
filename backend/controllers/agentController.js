const { GoogleGenAI } = require('@google/genai');

function buildFallbackReply(question = '', context = {}) {
  const q = question.toLowerCase();
  const unitsUsed = context.unitsUsed ?? 0;
  const daysRemaining = context.daysRemaining ?? 15;
  const safeDaily = context.safeDailyAllowance ?? 0;
  const remaining = Math.max(0, 200 - unitsUsed);

  if (q.includes('ac') || q.includes('a.c')) {
    const hrs = Math.max(0, Math.floor(safeDaily / 1.35));
    return `You are at ${unitsUsed}/200 kWh with ${remaining} kWh left over ${daysRemaining} days (${safeDaily} kWh/day safe budget). You can run a 1.5T inverter AC at 26°C for ~${hrs} hour(s) tonight without crossing the 200-unit cliff.`;
  }
  return `You have used ${unitsUsed}/200 kWh with ${remaining} kWh buffer across ${daysRemaining} remaining days (${safeDaily} kWh/day safe allowance). Shift heavy loads like your water motor to peak solar hours to stay protected.`;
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
      'You are MeterMind AI, an energy budget advisor for Karachi households on K-Electric (KE).',
      'CRITICAL: Reply strictly in the exact language of the User Question (default to English when the question is in English; only switch languages if the User Question itself is written in another language).',
      'Keep your answer concise (2 to 4 sentences) and directly answer the user question.',
      'Ground your advice in the exact numbers from the provided household context: unitsUsed, daysRemaining, 200-unit protected slab status, topAppliances, and forecast14DayTotal.',
      'Never give generic canned answers—reference the specific appliances, kWh, or weather days relevant to their question.',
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
        temperature: 0.5,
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
