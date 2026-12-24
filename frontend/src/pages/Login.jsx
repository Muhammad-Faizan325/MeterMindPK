import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FlaskConical, Loader2, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import animatedLogo from '../assets/MeterMind PK logo animation.mp4';

export default function Login() {
  const { login, loginDemo } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setDemoLoading(true);
    try {
      await loginDemo();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to start demo session.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4 py-10">
      <div className="glass-card w-full max-w-md rounded-2xl border border-white/10 p-7 shadow-2xl">
        {/* Brand with Animated Logo */}
        <div className="flex flex-col items-center text-center">
          <div className="w-full overflow-hidden rounded-2xl border border-[#293040] bg-[#0B0F19] p-2 shadow-lg">
            <video
              src={animatedLogo}
              autoPlay
              loop
              muted
              playsInline
              className="mx-auto h-24 w-auto max-w-full rounded-xl object-contain"
            />
          </div>
          <p className="mt-3 text-xs text-slate-400">
            Karachi 200-Unit Slab Shield &amp; Solar Hub
          </p>
        </div>

        <h2 className="mt-6 text-lg font-bold text-white">Sign in to your account</h2>
        <p className="mt-1 text-xs text-slate-400">
          Track your KE meter readings, appliances, and solar generation.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || demoLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Sign In
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] uppercase tracking-wider text-slate-500">or</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Try Demo / Test App Button */}
        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={loading || demoLoading}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-sm font-semibold text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-60"
        >
          {demoLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading Demo Household...
            </>
          ) : (
            <>
              <FlaskConical className="h-4 w-4" />
              Try Demo / Test App
            </>
          )}
        </button>

        <p className="mt-5 text-center text-xs text-slate-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-emerald-400 hover:text-emerald-300">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
