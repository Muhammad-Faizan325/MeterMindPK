import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  FlaskConical,
  Loader2,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import brandIcon from '../assets/MeterMind PK icon.svg';
import animatedLogo from '../assets/MeterMind PK logo animation.mp4';

const HIGHLIGHTS = [
  {
    title: '200-Unit Shield & AI Scan',
    desc: 'Snap your KE meter photo and track your daily safe kWh budget before crossing the Rs. 10,500+ cliff.',
    Icon: Camera,
    accent: 'bg-[#003824] text-[#10B981]',
  },
  {
    title: 'What-If 201 Simulator',
    desc: 'Test AC hours and water motor days in real time, then generate a 3-step cutback survival plan.',
    Icon: SlidersHorizontal,
    accent: 'bg-[#141B2B] text-[#10B981]',
  },
  {
    title: 'Solar, Bills & Load Shedding',
    desc: '14-day Karachi solar forecast, English/Roman Urdu/اردو bill decoder, and area outage schedules.',
    Icon: Sun,
    accent: 'bg-[#472A00] text-[#F59E0B]',
  },
];

export default function Landing() {
  const { loginDemo } = useAuth();
  const navigate = useNavigate();
  const [demoLoading, setDemoLoading] = useState(false);

  const handleTryDemo = async () => {
    setDemoLoading(true);
    try {
      await loginDemo();
      navigate('/', { replace: true });
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0F19] text-slate-100">
      {/* Compact Header */}
      <header className="border-b border-[#293040] bg-[#111827]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src={brandIcon}
              alt="MeterMind PK"
              className="h-9 w-9 shrink-0 rounded-xl object-contain"
            />
            <span className="text-base font-bold tracking-tight text-white">
              MeterMind <span className="text-[#10B981]">PK</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="rounded-xl border border-[#293040] bg-[#141B2B] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:text-white"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Concise Hero */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <div className="glass-card rounded-3xl p-6 sm:p-10">
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#003824] px-3 py-1 text-xs font-semibold text-[#10B981]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Karachi K-Electric 200-Unit Slab Protection</span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Stay Under 200 Units.{' '}
                <span className="text-[#10B981]">Protect Your Monthly Bill.</span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
                Track your KE meter with AI, simulate AC &amp; appliance usage before
                hitting the Rs. 10,500+ unprotected slab cliff, and plan around
                Karachi solar &amp; load shedding.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  <span>Go to Login</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#293040] bg-[#141B2B] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e293b]"
                >
                  Create Account
                </Link>

                <button
                  type="button"
                  onClick={handleTryDemo}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#472A00] px-4 py-2.5 text-sm font-semibold text-[#F59E0B] transition hover:bg-[#472A00]/80 disabled:opacity-60"
                >
                  {demoLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Loading Demo...</span>
                    </>
                  ) : (
                    <>
                      <FlaskConical className="h-4 w-4" />
                      <span>Try Demo</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex justify-center md:col-span-4">
              <div className="w-full max-w-[240px] overflow-hidden rounded-2xl border border-[#293040] bg-[#0B0F19] p-3 shadow-xl">
                <video
                  src={animatedLogo}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="mx-auto h-28 w-auto max-w-full rounded-xl object-contain"
                />
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#293040] pt-3 text-center">
                  <div>
                    <span className="block text-[10px] text-slate-400">Protected ≤200</span>
                    <span className="tabular-nums text-xs font-bold text-[#10B981]">
                      ~Rs. 4,600
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400">Cliff &gt;200</span>
                    <span className="tabular-nums text-xs font-bold text-[#EF4444]">
                      Rs. 10,500+
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Compact Feature Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => (
            <div key={item.title} className="glass-card rounded-2xl p-5">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.accent}`}
              >
                <item.Icon className="h-4 w-4" />
              </div>
              <h2 className="mt-3 text-sm font-bold text-white">{item.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#293040] py-4 text-center text-xs text-slate-500">
        MeterMind PK • Smart Electricity &amp; Solar Management for Karachi Households
      </footer>
    </div>
  );
}
