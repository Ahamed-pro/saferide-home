import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ForgotPassword() {
  const { forgotPassword, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devCode, setDevCode] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const requestCode = async (e) => {
    e.preventDefault();
    setError(''); setInfo(''); setLoading(true);
    try {
      const data = await forgotPassword(email.trim());
      setInfo(data.message);
      if (data.dev_code) setDevCode(data.dev_code); 
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await resetPassword(email.trim(), code.trim(), newPassword);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="card p-8">
        <h1 className="font-display text-2xl font-bold mb-1">Reset your password</h1>
        <p className="text-slate-400 text-sm mb-6">
          {step === 1 ? "We'll send a 6-digit code to your email." : `Enter the code sent to ${email}.`}
        </p>

        {error && <div className="bg-alert-500/10 border border-alert-500/30 text-alert-500 text-sm rounded-xl px-3 py-2 mb-4">{error}</div>}
        {info && step === 2 && <div className="bg-teal-500/10 border border-teal-500/30 text-teal-400 text-sm rounded-xl px-3 py-2 mb-4">{info}</div>}
        {devCode && (
          <div className="bg-safe-400/10 border border-safe-400/30 text-safe-400 text-sm rounded-xl px-3 py-2 mb-4 font-mono">
            Dev mode — no email service configured. Your code is: <strong>{devCode}</strong>
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={requestCode} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button className="btn-primary w-full" disabled={loading}>{loading ? 'Sending…' : 'Send reset code'}</button>
          </form>
        ) : (
          <form onSubmit={submitReset} className="space-y-4">
            <div>
              <label className="label">Reset code</label>
              <input className="input font-mono tracking-widest" required maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} placeholder="000000" />
            </div>
            <div>
              <label className="label">New password</label>
              <input className="input" type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <button className="btn-primary w-full" disabled={loading}>{loading ? 'Resetting…' : 'Reset password'}</button>
            <button type="button" onClick={() => setStep(1)} className="text-sm text-slate-400 hover:text-slate-200 w-full text-center">
              Use a different email
            </button>
          </form>
        )}

        <p className="text-sm text-slate-400 mt-4 text-center">
          Remembered it? <Link to="/login" className="text-safe-400 hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}
