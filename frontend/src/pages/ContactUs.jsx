import React, { useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function ContactUs() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    subject: '',
    message: '',
  });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await api.post('/contact', form);
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send your message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-16 grid lg:grid-cols-2 gap-14 items-start">
      <div>
        <span className="eyebrow">We're here to help</span>
        <h1 className="font-display text-3xl md:text-4xl font-bold mt-3 leading-tight">Get in touch</h1>
        <p className="text-slate-400 mt-4 leading-relaxed max-w-md">
          Questions about a booking, driver verification, or anything else — send us a message
          and our team will get back to you. Messages go straight to our admin dashboard.
        </p>

        <div className="ticket-dark p-6 mt-10 max-w-sm space-y-4">
          <div>
            <div className="eyebrow mb-1">For emergencies</div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Use the in-app SOS button during an active ride, or contact local emergency
              services directly — this form is not monitored in real time.
            </p>
          </div>
          <div className="ticket-dashed pt-4">
            <div className="eyebrow mb-1">Response time</div>
            <p className="text-sm text-slate-300">Usually within 24 hours.</p>
          </div>
        </div>
      </div>

      <div className="card p-8">
        {sent ? (
          <div className="text-center py-6">
            <div className="text-3xl mb-3">✅</div>
            <h2 className="font-display text-xl font-semibold">Message sent</h2>
            <p className="text-slate-400 text-sm mt-2">Thanks for reaching out — we'll get back to you soon.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {error && <div className="bg-alert-500/10 border border-alert-500/30 text-alert-500 text-sm rounded-xl px-3 py-2">{error}</div>}
            <div>
              <label className="label">Your name</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label">Subject</label>
              <input className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Question about a booking" />
            </div>
            <div>
              <label className="label">Message</label>
              <textarea className="input min-h-[140px] resize-y" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </div>
            <button className="btn-primary w-full" disabled={loading}>{loading ? 'Sending…' : 'Send message'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
