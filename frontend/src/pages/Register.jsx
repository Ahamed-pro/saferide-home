import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  role: 'customer',
  full_name: '', email: '', phone: '', password: '',
  emergency_contact_name: '', emergency_contact_phone: '',
  license_number: '', vehicle_make_model: '', vehicle_plate_no: '',
};

function FileInput({ label, required, onChange, hint }) {
  const [name, setName] = useState('');
  return (
    <div>
      <label className="label">{label}{required && <span className="text-alert-500"> *</span>}</label>
      <label className="input flex items-center justify-between cursor-pointer">
        <span className={name ? 'text-slate-100' : 'text-slate-500'}>{name || 'Choose file…'}</span>
        <span className="text-safe-400 text-sm font-medium">Browse</span>
        <input
          type="file" accept="image/png,image/jpeg,image/webp" className="hidden" required={required}
          onChange={(e) => { const f = e.target.files[0]; setName(f?.name || ''); onChange(f); }}
        />
      </label>
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [files, setFiles] = useState({ profile_photo: null, license_photo: null, vehicle_photo: null });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');

    if (!files.profile_photo) {
      setError('A profile photo is mandatory for registration (safety/KYC requirement).');
      return;
    }
    if (form.role === 'driver' && (!files.license_photo || !files.vehicle_photo)) {
      setError('Drivers must upload both a license photo and a vehicle photo.');
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    Object.entries(files).forEach(([k, v]) => { if (v) fd.append(k, v); });

    setLoading(true);
    try {
      const data = await register(fd);
      if (form.role === 'driver') {
        setSuccess(data.message);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 grid lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] gap-10 items-start">
      <div className="hidden lg:block lg:sticky lg:top-24">
        <span className="eyebrow">Two minutes, once</span>
        <h1 className="font-display text-3xl font-bold mt-3 leading-tight">Why we ask for a photo</h1>
        <p className="text-slate-400 mt-4 leading-relaxed">
          Every account on SafeRide Home — rider or driver — needs a clear profile photo before it's
          active. It's the same reason a ticket has your name on it: it makes sure the person in the
          car is who they said they'd be.
        </p>
        <div className="ticket-dark p-6 mt-8 space-y-4">
          <div className="flex gap-3">
            <span className="text-safe-400 font-mono text-sm">01</span>
            <p className="text-sm text-slate-300">Riders add an emergency contact so it's on file before you ever need it.</p>
          </div>
          <div className="flex gap-3">
            <span className="text-safe-400 font-mono text-sm">02</span>
            <p className="text-sm text-slate-300">Drivers submit license + vehicle photos for manual admin approval.</p>
          </div>
          <div className="flex gap-3">
            <span className="text-safe-400 font-mono text-sm">03</span>
            <p className="text-sm text-slate-300">Nothing is shared publicly — photos are only used for ID verification.</p>
          </div>
        </div>
      </div>

      <div className="card p-8 w-full">
        <h1 className="font-display text-2xl font-bold mb-1">Create your account</h1>
        <p className="text-slate-400 text-sm mb-6">Profile photo is required for everyone — it's how we keep rides safe.</p>

        {error && <div className="bg-alert-500/10 border border-alert-500/30 text-alert-500 text-sm rounded-xl px-3 py-2 mb-4">{error}</div>}
        {success && <div className="bg-safe-500/10 border border-safe-500/30 text-safe-400 text-sm rounded-xl px-3 py-2 mb-4">{success} <Link to="/login" className="underline">Go to login</Link></div>}

        {!success && (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="label">I am registering as</label>
            <div className="grid grid-cols-2 gap-3">
              {['customer', 'driver'].map((r) => (
                <button type="button" key={r} onClick={() => update('role', r)}
                  className={`rounded-xl border px-4 py-3 text-sm font-medium capitalize transition ${form.role === r ? 'border-safe-500 bg-safe-500/10 text-safe-400' : 'border-white/10 bg-night-800 text-slate-300'}`}>
                  {r === 'customer' ? '🍸 Customer' : '🚗 Driver / Vehicle Owner'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Full name</label>
              <input className="input" required value={form.full_name} onChange={(e) => update('full_name', e.target.value)} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" required value={form.phone} onChange={(e) => update('phone', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" required minLength={6} value={form.password} onChange={(e) => update('password', e.target.value)} />
          </div>

          <FileInput label="Profile photo (mandatory KYC)" required hint="Clear face photo — used for driver/customer identification." onChange={(f) => setFiles((s) => ({ ...s, profile_photo: f }))} />

          {form.role === 'customer' && (
            <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
              <div className="col-span-2 text-sm font-semibold text-slate-300">Emergency contact (mandatory)</div>
              <div>
                <label className="label">Contact name</label>
                <input className="input" required value={form.emergency_contact_name} onChange={(e) => update('emergency_contact_name', e.target.value)} />
              </div>
              <div>
                <label className="label">Contact phone</label>
                <input className="input" required value={form.emergency_contact_phone} onChange={(e) => update('emergency_contact_phone', e.target.value)} />
              </div>
            </div>
          )}

          {form.role === 'driver' && (
            <div className="space-y-4 border-t border-white/10 pt-4">
              <div className="text-sm font-semibold text-slate-300">Driver verification (reviewed by admin before you can accept rides)</div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">License number</label>
                  <input className="input" required value={form.license_number} onChange={(e) => update('license_number', e.target.value)} />
                </div>
                <div>
                  <label className="label">Vehicle plate no.</label>
                  <input className="input" required value={form.vehicle_plate_no} onChange={(e) => update('vehicle_plate_no', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="label">Vehicle make & model</label>
                <input className="input" required value={form.vehicle_make_model} onChange={(e) => update('vehicle_make_model', e.target.value)} />
              </div>
              <FileInput label="Driving license photo" required onChange={(f) => setFiles((s) => ({ ...s, license_photo: f }))} />
              <FileInput label="Vehicle photo" required onChange={(f) => setFiles((s) => ({ ...s, vehicle_photo: f }))} />
            </div>
          )}

          <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
        </form>
        )}

        <p className="text-sm text-slate-400 mt-4 text-center">
          Already have an account? <Link to="/login" className="text-safe-400 hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}
