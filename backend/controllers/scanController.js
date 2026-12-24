const { GoogleGenAI, Type } = require('@google/genai');
const connectDB = require('../config/db');
const Reading = require('../models/Reading');

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

/**
 * POST /api/scan/meter
 * Extracts kWh meter reading from an uploaded meter photo using Gemini Vision.
 */
async function scanMeter(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No meter image file provided.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
    }

    const base64Image = req.file.buffer.toString('base64');

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: req.file.mimetype,
                data: base64Image,
              },
            },
            {
              text: 'Read the cumulative kWh electricity meter reading from this K-Electric / Pakistan electricity meter photo. If the image is NOT an electricity meter or the digits are blurry/unreadable, set isMeterImage to false and readingKwh to 0. Never guess or invent a reading. Return only valid JSON matching the schema.',
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isMeterImage: {
              type: Type.BOOLEAN,
              description: 'True only if this is a clearly readable electricity meter.',
            },
            readingKwh: {
              type: Type.NUMBER,
              description: 'The cumulative kWh reading displayed on the meter (0 if unreadable).',
            },
            confidence: {
              type: Type.NUMBER,
              description: 'Confidence score from 0 to 100.',
            },
            notes: {
              type: Type.STRING,
              description: 'Short note about meter type or visibility.',
            },
          },
          required: ['isMeterImage', 'readingKwh', 'confidence', 'notes'],
        },
      },
    });

    const parsed = JSON.parse(response.text);
    const readingKwh = Number(parsed.readingKwh);
    const confidence = Number(parsed.confidence) || 0;

    if (!parsed.isMeterImage || confidence < 40 || Number.isNaN(readingKwh) || readingKwh <= 0) {
      return res.status(422).json({
        error: 'Could not detect a clear electricity meter reading in this photo. Please upload a clearer photo of your meter.',
      });
    }

    const shouldSave = req.body?.save === 'true' || req.query?.save === 'true';
    let savedDoc = null;

    if (shouldSave && process.env.MONGO_URI && req.userId) {
      await connectDB();
      savedDoc = await Reading.create({
        userId: req.userId,
        readingKwh,
        prevReading: Number(req.body?.prevReading) || 0,
        billingDay: Number(req.body?.billingDay) || 1,
        source: 'ai-scan',
      });
    }

    return res.status(200).json({
      readingKwh,
      reading: readingKwh,
      confidence: Number(parsed.confidence) || 90,
      notes: parsed.notes || 'Extracted via Gemini Vision',
      savedId: savedDoc?._id || null,
    });
  } catch (err) {
    console.error('scanMeter error:', err.message);
    return res.status(500).json({
      error: 'Failed to process meter image. Please try a clearer photo.',
    });
  }
}

/**
 * POST /api/scan/bill
 * Decodes a K-Electric bill photo into plain-language breakdown & complaint draft.
 */
async function scanBill(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No bill image file provided.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
    }

    const base64Image = req.file.buffer.toString('base64');

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: req.file.mimetype,
                data: base64Image,
              },
            },
            {
              text: 'Analyze this K-Electric (KE) electricity bill photo. If the image is NOT a utility/electricity bill or is completely unreadable, set isBillImage to false. Otherwise set isBillImage to true and extract the total bill in PKR, units billed, whether it is Protected (<=200 units) or Unprotected (>200 units), a plain-English summary, a concise Roman Urdu summary, a clear Urdu script (اردو) summary, any billing anomalies (e.g. high FPA, QTA, slab cliff jump, or estimated reading), and a polite formal complaint email draft to K-Electric.',
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isBillImage: {
              type: Type.BOOLEAN,
              description: 'True only if the image is a readable electricity bill.',
            },
            totalBillPKR: { type: Type.NUMBER },
            unitsBilled: { type: Type.NUMBER },
            billingType: {
              type: Type.STRING,
              description: 'e.g. Protected (<=200 Units) or Unprotected (>200 Units)',
            },
            plainSummary: { type: Type.STRING },
            romanUrduSummary: { type: Type.STRING },
            urduSummary: {
              type: Type.STRING,
              description: 'Natural Urdu script (اردو) explanation of the bill and charges.',
            },
            anomalies: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            complaintDraft: { type: Type.STRING },
            breakdown: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  amountPKR: { type: Type.NUMBER },
                  note: { type: Type.STRING },
                },
                required: ['label', 'amountPKR', 'note'],
              },
            },
          },
          required: [
            'isBillImage',
            'totalBillPKR',
            'unitsBilled',
            'billingType',
            'plainSummary',
            'romanUrduSummary',
            'urduSummary',
            'anomalies',
            'complaintDraft',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text);
    if (!parsed.isBillImage) {
      return res.status(422).json({
        error: 'Could not read a valid K-Electric bill from this image. Please upload a clearer photo.',
      });
    }

    return res.status(200).json({
      ...parsed,
      totalPayablePKR: parsed.totalBillPKR,
      slabStatus: parsed.billingType,
    });
  } catch (err) {
    console.error('scanBill error:', err.message);
    return res.status(500).json({
      error: 'Failed to decode KE bill image. Please ensure the bill text is legible.',
    });
  }
}

/**
 * GET /api/scan/reading
 * Fetch the latest saved meter reading for the authenticated user.
 */
async function getLatestReading(req, res) {
  try {
    if (!process.env.MONGO_URI) {
      return res.status(200).json({ reading: null });
    }
    await connectDB();
    const reading = await Reading.findOne({ userId: req.userId })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ reading: reading || null });
  } catch (err) {
    console.error('getLatestReading error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch latest meter reading.' });
  }
}

/**
 * POST /api/scan/reading
 * Save a manual meter reading for the authenticated user.
 */
async function saveReading(req, res) {
  try {
    const { readingKwh, prevReading = 0, billingDay = 1, source = 'manual' } = req.body || {};
    const parsedReading = Number(readingKwh);
    const parsedPrev = Number(prevReading) || 0;
    const parsedDay = Math.min(31, Math.max(1, Number(billingDay) || 1));

    if (Number.isNaN(parsedReading) || parsedReading < 0) {
      return res.status(400).json({ error: 'Valid readingKwh (>= 0) is required.' });
    }
    if (parsedReading < parsedPrev) {
      return res.status(400).json({
        error: `Current reading (${parsedReading}) cannot be lower than previous reading (${parsedPrev}).`,
      });
    }

    if (!process.env.MONGO_URI) {
      return res.status(201).json({
        reading: {
          readingKwh: parsedReading,
          prevReading: parsedPrev,
          billingDay: parsedDay,
          source,
          createdAt: new Date().toISOString(),
        },
      });
    }

    await connectDB();
    const created = await Reading.create({
      userId: req.userId,
      readingKwh: parsedReading,
      prevReading: parsedPrev,
      billingDay: parsedDay,
      source,
    });

    return res.status(201).json({ reading: created });
  } catch (err) {
    console.error('saveReading error:', err.message);
    return res.status(500).json({ error: 'Failed to save meter reading.' });
  }
}

module.exports = {
  scanMeter,
  scanBill,
  getLatestReading,
  saveReading,
};
