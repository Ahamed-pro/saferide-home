import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    emergency_contact_name: user?.emergency_contact_name || '',
    emergency_contact_phone: user?.emergency_contact_phone || '',
  });
  const [msg, setMsg] = useState('');

  const save = async (e) => {
    e.preventDefault();
    await api.patch('/users/me', form);
    const updated = { ...user, ...form };
    setUser(updated);
    localStorage.setItem('sr_user', JSON.stringify(updated));
    setMsg('Profile updated.');
  };

  const changePhoto = async (file) => {
    const fd = new FormData();
    fd.append('profile_photo', file);
    const { data } = await api.patch('/users/me/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    const updated = { ...user, profile_photo_url: data.profile_photo_url };
    setUser(updated);
    localStorage.setItem('sr_user', JSON.stringify(updated));
  };

  if (!user) return null;

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <div className="card p-8">
        <div className="flex items-center gap-4 mb-6">
          <img src={user.profile_photo_url} className="h-20 w-20 rounded-full object-cover border border-white/10" alt="" />
          <div>
            <div className="font-semibold text-lg">{user.full_name}</div>
            <label className="text-safe-400 text-sm cursor-pointer hover:underline">
              Change photo
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files[0] && changePhoto(e.target.files[0])} />
            </label>
          </div>
        </div>

        {msg && <div className="bg-safe-500/10 border border-safe-500/30 text-safe-400 text-sm rounded-xl px-3 py-2 mb-4">{msg}</div>}

        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label">Full name</label>
            <input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          {user.role === 'customer' && (
            <>
              <div>
                <label className="label">Emergency contact name</label>
                <input className="input" value={form.emergency_contact_name} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })} />
              </div>
              <div>
                <label className="label">Emergency contact phone</label>
                <input className="input" value={form.emergency_contact_phone} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })} />
              </div>
            </>
          )}
          <button className="btn-primary w-full">Save changes</button>
        </form>
      </div>
    </div>
  );
}
