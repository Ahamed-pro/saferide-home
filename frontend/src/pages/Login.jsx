import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await login(form.email.trim(), form.password);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'driver') navigate('/driver');
      else navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-16 grid lg:grid-cols-2 gap-10 items-center">
      <div className="hidden lg:block">
        <span className="eyebrow">Welcome back</span>
        <h1 className="font-display text-4xl font-bold mt-3 leading-tight">Your next ride is<br />already scheduled.</h1>
        <p className="text-slate-400 mt-4 max-w-sm leading-relaxed">
          Log in to check your upcoming pickups, track your driver's live location, or trigger SOS if you're mid-ride.
        </p>
        <div className="ticket-dark p-6 mt-10 max-w-sm">
          <div className="eyebrow mb-3">Reminder</div>
          <p className="text-sm text-slate-300 leading-relaxed">
            All bookings need at least a 30-minute lead time — if you're planning a ride for
            tonight, log in now and get it scheduled before you head out.
          </p>
        </div>
      </div>

      <div className="card p-8 w-full max-w-md mx-auto">
        <h1 className="font-display text-2xl font-bold mb-1">Log in</h1>
        <p className="text-slate-400 text-sm mb-6">Manage your pre-booked rides.</p>
        {error && <div className="bg-alert-500/10 border border-alert-500/30 text-alert-500 text-sm rounded-xl px-3 py-2 mb-4">{error}</div>}
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="label !mb-0">Password</label>
              <Link to="/forgot-password" className="text-xs text-safe-400 hover:underline">Forgot password?</Link>
            </div>
            <div className="relative mt-1.5">
              <input
                className="input pr-16"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400 hover:text-slate-200"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          <button className="btn-primary w-full" disabled={loading}>{loading ? 'Logging in…' : 'Log in'}</button>
        </form>
        <p className="text-sm text-slate-400 mt-4 text-center">
          No account yet? <Link to="/register" className="text-safe-400 hover:underline">Register</Link>
        </p>
      </div>
    </div>
  );
}
