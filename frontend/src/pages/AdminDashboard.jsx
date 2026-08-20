import React, { useEffect, useState } from 'react';
import api from '../api/axios';

const tabs = ['Overview', 'Pricing', 'Driver Verification', 'Users', 'SOS Alerts', 'Contact Messages'];

export default function AdminDashboard() {
  const [tab, setTab] = useState('Overview');

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-6">Admin dashboard</h1>
      <div className="flex gap-2 mb-6 flex-wrap">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium ${tab === t ? 'bg-safe-500 text-night-950' : 'bg-white/5 text-slate-300'}`}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Overview' && <Overview />}
      {tab === 'Pricing' && <Pricing />}
      {tab === 'Driver Verification' && <DriverVerification />}
      {tab === 'Users' && <Users />}
      {tab === 'SOS Alerts' && <SOSAlerts />}
      {tab === 'Contact Messages' && <ContactMessages />}
    </div>
  );
}

function Overview() {
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get('/admin/stats').then(({ data }) => setStats(data)); }, []);
  if (!stats) return <p className="text-slate-400">Loading…</p>;
  const items = [
    ['Customers', stats.totalUsers], ['Verified drivers', stats.totalDrivers], ['Pending drivers', stats.pendingDrivers],
    ['Total rides', stats.totalRides], ['Completed rides', stats.completedRides], ['Active SOS', stats.activeSOS],
    ['New messages', stats.newMessages], ['Revenue', `Rs. ${stats.revenue}`],
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {items.map(([label, value]) => (
        <div key={label} className="card p-5">
          <div className="text-slate-400 text-sm">{label}</div>
          <div className="text-2xl font-bold mt-1">{value}</div>
        </div>
      ))}
    </div>
  );
}

function Pricing() {
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => { api.get('/admin/pricing').then(({ data }) => setForm(data.pricing)); }, []);

  const save = async (e) => {
    e.preventDefault();
    setMsg('');
    const { base_fare, per_km_rate, min_fare, max_fare, night_surcharge_pct } = form;
    const { data } = await api.put('/admin/pricing', { base_fare, per_km_rate, min_fare, max_fare, night_surcharge_pct });
    setForm(data.pricing);
    setMsg('Pricing updated successfully.');
  };

  if (!form) return <p className="text-slate-400">Loading…</p>;

  const field = (key, label, suffix) => (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        <input className="input" type="number" step="0.01" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        {suffix && <span className="absolute right-3.5 top-2.5 text-slate-500 text-sm">{suffix}</span>}
      </div>
    </div>
  );

  return (
    <div className="card p-6 max-w-lg">
      <h2 className="font-semibold text-lg mb-4">Fare configuration</h2>
      <p className="text-sm text-slate-400 mb-4">Fare = base fare + (distance × per-km rate), clamped between min and max, with a night surcharge applied 10pm–5am.</p>
      {msg && <div className="bg-safe-500/10 border border-safe-500/30 text-safe-400 text-sm rounded-xl px-3 py-2 mb-4">{msg}</div>}
      <form onSubmit={save} className="space-y-4">
        {field('base_fare', 'Base fare', 'Rs.')}
        {field('per_km_rate', 'Per-km rate', 'Rs./km')}
        {field('min_fare', 'Minimum fare', 'Rs.')}
        {field('max_fare', 'Maximum fare', 'Rs.')}
        {field('night_surcharge_pct', 'Night surcharge (10pm–5am)', '%')}
        <button className="btn-primary w-full">Save pricing</button>
      </form>
    </div>
  );
}

function DriverVerification() {
  const [drivers, setDrivers] = useState([]);
  const load = () => api.get('/admin/drivers/pending').then(({ data }) => setDrivers(data.drivers));
  useEffect(() => { load(); }, []);

  const decide = async (id, decision) => {
    const reason = decision === 'rejected' ? window.prompt('Reason for rejection (shown to driver):') : undefined;
    await api.patch(`/admin/drivers/${id}/verify`, { decision, reason });
    load();
  };

  if (drivers.length === 0) return <div className="card p-10 text-center text-slate-400">No pending driver verifications.</div>;

  return (
    <div className="space-y-4">
      {drivers.map((d) => (
        <div key={d.id} className="card p-5 flex items-start gap-4">
          <img src={d.profile_photo_url} className="h-16 w-16 rounded-xl object-cover border border-white/10" alt="" />
          <div className="flex-1">
            <div className="font-semibold">{d.full_name} <span className="text-slate-500 font-normal text-sm">· {d.email} · {d.phone}</span></div>
            <div className="text-sm text-slate-400 mt-1">License #{d.license_number} · {d.vehicle_make_model} · Plate {d.vehicle_plate_no}</div>
            <div className="flex gap-3 mt-2">
              <a href={d.license_photo_url} target="_blank" rel="noreferrer" className="text-safe-400 text-sm underline">View license photo</a>
              <a href={d.vehicle_photo_url} target="_blank" rel="noreferrer" className="text-safe-400 text-sm underline">View vehicle photo</a>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <button onClick={() => decide(d.id, 'approved')} className="btn-primary !py-1.5 !px-3 text-sm">Approve</button>
            <button onClick={() => decide(d.id, 'rejected')} className="btn-danger !py-1.5 !px-3 text-sm">Reject</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Users() {
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState('');
  const load = () => api.get('/admin/users', { params: role ? { role } : {} }).then(({ data }) => setUsers(data.users));
  useEffect(() => { load(); }, [role]);

  const toggle = async (u) => {
    await api.patch(`/admin/users/${u.id}/suspend`, { is_active: !u.is_active });
    load();
  };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {['', 'customer', 'driver'].map((r) => (
          <button key={r} onClick={() => setRole(r)} className={`px-3 py-1.5 rounded-lg text-sm ${role === r ? 'bg-safe-500 text-night-950' : 'bg-white/5 text-slate-300'}`}>
            {r || 'All'}
          </button>
        ))}
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/5 text-slate-400">
            <tr><th className="text-left p-3">Name</th><th className="text-left p-3">Role</th><th className="text-left p-3">Contact</th><th className="text-left p-3">Status</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-white/5">
                <td className="p-3">{u.full_name}</td>
                <td className="p-3 capitalize">{u.role}</td>
                <td className="p-3 text-slate-400">{u.email}<br/>{u.phone}</td>
                <td className="p-3">{u.is_active ? <span className="badge bg-teal-500/15 text-teal-400">Active</span> : <span className="badge bg-alert-500/15 text-alert-500">Suspended</span>}</td>
                <td className="p-3 text-right">
                  <button onClick={() => toggle(u)} className="btn-secondary !py-1 !px-3 text-xs">{u.is_active ? 'Suspend' : 'Reactivate'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SOSAlerts() {
  const [alerts, setAlerts] = useState([]);
  const load = () => api.get('/admin/sos').then(({ data }) => setAlerts(data.alerts));
  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // poll for new SOS alerts
    return () => clearInterval(t);
  }, []);

  const resolve = async (id) => { await api.patch(`/admin/sos/${id}/resolve`); load(); };

  if (alerts.length === 0) return <div className="card p-10 text-center text-slate-400">No active SOS alerts. 🟢</div>;

  return (
    <div className="space-y-4">
      {alerts.map((a) => (
        <div key={a.id} className="ticket-dark p-5 !border-alert-500/40">
          <div className="flex items-start justify-between">
            <div>
              <span className="badge bg-alert-500/15 text-alert-500">ACTIVE SOS</span>
              <div className="mt-2 font-semibold">{a.full_name} · {a.phone}</div>
              <div className="text-sm text-slate-400">Emergency contact: {a.emergency_contact_name} · {a.emergency_contact_phone}</div>
              <div className="text-sm text-slate-400 mt-1">Ride: {a.pickup_address} → {a.drop_address}</div>
              {a.lat && <div className="text-sm text-slate-400">Location: {a.lat}, {a.lng}</div>}
              <div className="text-xs text-slate-500 mt-1">Triggered {new Date(a.created_at).toLocaleString()}</div>
            </div>
            <button onClick={() => resolve(a.id)} className="btn-primary !py-1.5 !px-3 text-sm">Mark resolved</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function ContactMessages() {
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState('');
  const load = () => api.get('/admin/contact-messages', { params: filter ? { status: filter } : {} }).then(({ data }) => setMessages(data.messages));
  useEffect(() => { load(); }, [filter]);

  const setStatus = async (id, status) => {
    await api.patch(`/admin/contact-messages/${id}`, { status });
    load();
  };

  const statusBadge = {
    new: 'bg-safe-400/15 text-safe-400',
    read: 'bg-blue-500/15 text-blue-400',
    resolved: 'bg-teal-500/15 text-teal-400',
  };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {['', 'new', 'read', 'resolved'].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm capitalize ${filter === s ? 'bg-safe-400 text-night-950' : 'bg-white/5 text-slate-300'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {messages.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">No messages{filter ? ` with status "${filter}"` : ''}.</div>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <div key={m.id} className="card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`badge font-mono ${statusBadge[m.status]}`}>{m.status.toUpperCase()}</span>
                    <span className="font-semibold">{m.name}</span>
                    <span className="text-slate-500 text-sm">{m.email}</span>
                  </div>
                  {m.subject && <div className="text-sm font-medium text-slate-300 mt-2">{m.subject}</div>}
                  <p className="text-sm text-slate-400 mt-1 whitespace-pre-wrap">{m.message}</p>
                  <div className="text-xs text-slate-600 mt-2 font-mono">{new Date(m.created_at).toLocaleString()}</div>
                </div>
                <div className="flex flex-col gap-2 shrink-0">
                  {m.status !== 'read' && <button onClick={() => setStatus(m.id, 'read')} className="btn-secondary !py-1 !px-3 text-xs">Mark read</button>}
                  {m.status !== 'resolved' && <button onClick={() => setStatus(m.id, 'resolved')} className="btn-primary !py-1 !px-3 text-xs">Resolve</button>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
