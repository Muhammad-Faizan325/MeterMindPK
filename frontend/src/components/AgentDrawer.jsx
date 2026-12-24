import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Send, X } from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';
import { askMeterMindAgent } from '../services/api';
import {
  PROTECTED_SLAB_LIMIT,
  formatPKR,
} from '../utils/tariffCalc';
import { TARIFF_CONFIG } from '../config/tariffConfig';
import chatbotIcon from '../assets/Gemini_Generated_Image_c49f4b35ebd6e0ab.jpeg';

const QUICK_PROMPTS = [
  'Can I run the AC tonight?',
  'How do I stay under 200 units?',
  'Best day for water motor?',
];

function buildOfflineFallbackReply(question, context) {
  const q = question.toLowerCase();
  if (context.hasReading === false || context.currentReading === null) {
    return 'No meter reading is logged yet. Scan your meter photo or enter a reading on the Dashboard first.';
  }
  const { unitsUsed, safeDailyAllowance, daysRemaining, forecastSummary } = context;
  const remainingToSlab = Math.max(0, PROTECTED_SLAB_LIMIT - unitsUsed);

  if (q.includes('ac')) {
    const canRunHours = Math.max(0, Math.floor(safeDailyAllowance / 1.35));
    return `You are at ${unitsUsed}/${PROTECTED_SLAB_LIMIT} kWh with ${remainingToSlab} kWh left for ${daysRemaining} days (safe allowance: ${safeDailyAllowance} kWh/day). Run a 1.5T inverter AC at 26°C for ~${canRunHours} hr(s) tonight.`;
  }

  if (q.includes('water motor') || q.includes('motor')) {
    const bestDay = [...(forecastSummary || [])].sort((a, b) => b.kwh - a.kwh)[0];
    return bestDay
      ? `Run your water motor during peak solar (11 AM–3 PM) on ${bestDay.day} (${bestDay.kwh} kWh forecast) to avoid KE grid draw.`
      : `Run your water motor between 11 AM and 3 PM when solar generation peaks.`;
  }

  return `You've used ${unitsUsed}/${PROTECTED_SLAB_LIMIT} kWh (${remainingToSlab} kWh buffer for ${daysRemaining} days, ${safeDailyAllowance} kWh/day budget) to stay near ${formatPKR(TARIFF_CONFIG.tier2.approxMaxBillPKR)} instead of Rs. ${TARIFF_CONFIG.unprotected.baseCliffPKR.toLocaleString('en-PK')}+.`;
}

export default function AgentDrawer() {
  const { currentReading, prevReading, metrics, appliances, solarData } = useEnergy();
  const [isOpen, setIsOpen] = useState(false);
  const [showFullPill, setShowFullPill] = useState(true);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Assalam-o-Alaikum! I’m MeterMind AI. Ask me about your 200-unit KE slab budget, AC hours, or solar timing in English or Roman Urdu.',
      isFallback: false,
    },
  ]);

  const sendQuestion = useCallback(
    async (questionText) => {
      const trimmed = questionText.trim();
      if (!trimmed || loading) return;

      const historySnapshot = messages.slice(-6).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
      setInput('');
      setLoading(true);

      const forecastList = solarData?.forecast || [];
      const forecast14DayTotal =
        Math.round(
          forecastList.reduce((sum, d) => sum + (Number(d.kwh) || 0), 0) * 10
        ) / 10;

      const contextPayload = {
        hasReading: metrics.hasReading,
        currentReading,
        prevReading,
        unitsUsed: metrics.unitsUsed,
        daysElapsed: metrics.daysElapsed,
        daysRemaining: metrics.daysRemaining,
        safeDailyAllowance: metrics.safeDailyAllowance,
        projectedUnits: metrics.crossing.projectedEndUnits,
        isProtected: metrics.unitsUsed <= PROTECTED_SLAB_LIMIT,
        systemKw: solarData?.systemKw ?? 0,
        forecast14DayTotal,
        topAppliances: appliances.slice(0, 5).map((a) => ({
          name: a.name,
          watts: a.watts,
          hoursPerDay: a.hoursPerDay,
          quantity: a.quantity,
        })),
        forecastSummary: forecastList.map((d) => ({
          day: d.day,
          date: d.date,
          kwh: d.kwh,
          condition: d.condition,
        })),
      };

      const controller = new AbortController();
      try {
        const data = await askMeterMindAgent(
          trimmed,
          contextPayload,
          historySnapshot,
          controller.signal
        );
        const reply = data?.reply || data?.answer || data?.message;
        if (!reply) throw new Error('Empty reply');
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: reply, isFallback: Boolean(data?.isFallback) },
        ]);
      } catch {
        const fallback = buildOfflineFallbackReply(trimmed, contextPayload);
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: fallback, isFallback: true },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages, solarData, currentReading, prevReading, metrics, appliances]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowFullPill(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleAskEvent = (e) => {
      const prompt = e.detail?.prompt;
      setIsOpen(true);
      if (prompt) {
        sendQuestion(prompt);
      }
    };
    window.addEventListener('metermind:ask-agent', handleAskEvent);
    return () => window.removeEventListener('metermind:ask-agent', handleAskEvent);
  }, [sendQuestion]);

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="fixed right-4 bottom-20 z-40 md:right-6 md:bottom-6">
      {/* Compact Chat Drawer */}
      {isOpen && (
        <div className="mb-3 flex h-[450px] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-[#293040] bg-[#111827] shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#293040] bg-[#0B0F19] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <img
                src={chatbotIcon}
                alt="MeterMind AI"
                className="h-8 w-8 shrink-0 rounded-xl object-cover ring-1 ring-[#10B981]/30"
              />
              <div>
                <h3 className="text-sm font-bold text-white">MeterMind AI</h3>
                <p className="text-[11px] text-[#10B981] tabular-nums">
                  {metrics.remainingToSlab} kWh buffer • {metrics.safeDailyAllowance} kWh/day
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1 text-slate-400 transition hover:bg-[#141B2B] hover:text-white"
              aria-label="Close AI drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#10B981] font-medium text-slate-950'
                      : 'border border-[#293040] bg-[#141B2B] text-slate-200'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.isFallback && (
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#472A00] px-2 py-0.5 text-[10px] font-semibold text-[#F59E0B]">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      <span>Offline Fallback</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl border border-[#293040] bg-[#141B2B] px-3.5 py-2.5 text-xs text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#10B981]" />
                  Thinking...
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-[#293040] px-3 py-2">
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendQuestion(chip)}
                disabled={loading}
                className="shrink-0 rounded-full border border-[#293040] bg-[#0B0F19] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-[#10B981]/50 hover:text-[#10B981] disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#293040] bg-[#0B0F19] p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English or Roman Urdu..."
              className="flex-1 rounded-xl border border-[#293040] bg-[#111827] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#10B981] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#10B981] text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
              aria-label="Send question"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Trigger Pill (shows full first, then animates back to icon) */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-label="Ask MeterMind"
          className={`group inline-flex h-12 items-center justify-center overflow-hidden rounded-full border border-[#10B981]/40 bg-[#111827] text-sm font-semibold text-white shadow-lg shadow-[#10B981]/15 transition-all duration-500 ease-in-out hover:border-[#10B981] hover:bg-[#141B2B] ${
            showFullPill
              ? 'pl-1.5 pr-4 gap-2.5'
              : 'w-12 p-0 md:hover:w-auto md:hover:pl-1.5 md:hover:pr-4 md:hover:gap-2.5'
          }`}
        >
          <img
            src={chatbotIcon}
            alt="MeterMind AI"
            className="h-9 w-9 shrink-0 rounded-full object-cover"
          />
          <span
            className={`whitespace-nowrap transition-all duration-500 ease-in-out ${
              showFullPill
                ? 'max-w-[140px] opacity-100'
                : 'max-w-0 opacity-0 md:group-hover:max-w-[140px] md:group-hover:opacity-100'
            }`}
          >
            Ask MeterMind
          </span>
        </button>
      </div>
    </div>
  );
}
