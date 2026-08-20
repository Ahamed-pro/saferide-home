import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const dashboardLink = user?.role === 'admin' ? '/admin' : user?.role === 'driver' ? '/driver' : '/dashboard';
  const onLanding = location.pathname === '/';

  return (
    <nav className="border-b border-white/[0.07] bg-night-950/85 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 font-display font-bold text-lg tracking-tight">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-safe-400 text-night-950 text-base">
            ●
          </span>
          SafeRide <span className="text-safe-400">Home</span>
        </Link>

        {onLanding && (
          <div className="hidden md:flex items-center gap-7 text-sm text-slate-400">
            <a href="#how-it-works" className="hover:text-slate-100 transition">How it works</a>
            <a href="#safety" className="hover:text-slate-100 transition">Safety</a>
            <a href="#pricing" className="hover:text-slate-100 transition">Pricing</a>
            <a href="#faq" className="hover:text-slate-100 transition">FAQ</a>
            <Link to="/contact" className="hover:text-slate-100 transition">Contact</Link>
          </div>
        )}

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link to={dashboardLink} className="hidden sm:inline text-sm text-slate-300 hover:text-white transition">Dashboard</Link>
              {user.role !== 'admin' && (
                <Link to="/profile" className="flex items-center gap-2 text-sm text-slate-300 hover:text-white transition">
                  <img src={user.profile_photo_url} alt="" className="h-7 w-7 rounded-full object-cover border border-white/20" />
                  <span className="hidden sm:inline">{user.full_name?.split(' ')[0]}</span>
                </Link>
              )}
              <button onClick={() => { logout(); navigate('/'); }} className="btn-secondary !py-1.5 !px-3 text-sm">Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary !py-1.5 !px-3 text-sm">Log in</Link>
              <Link to="/register" className="btn-primary !py-1.5 !px-3 text-sm">Get started</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
