import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.07] mt-24">
      <div className="max-w-6xl mx-auto px-4 py-14 grid md:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2.5 font-display font-bold text-lg mb-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-safe-400 text-night-950 text-sm">●</span>
            SafeRide Home
          </div>
          <p className="text-sm text-slate-500 leading-relaxed">
            Pre-booked rides for nights out. Schedule while you're sober, ride home safe.
          </p>
        </div>

        <div>
          <div className="eyebrow mb-3">Product</div>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><a href="#how-it-works" className="hover:text-slate-100 transition">How it works</a></li>
            <li><a href="#safety" className="hover:text-slate-100 transition">Safety</a></li>
            <li><a href="#pricing" className="hover:text-slate-100 transition">Pricing</a></li>
            <li><a href="#faq" className="hover:text-slate-100 transition">FAQ</a></li>
          </ul>
        </div>

        <div>
          <div className="eyebrow mb-3">Get started</div>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link to="/register" className="hover:text-slate-100 transition">Create an account</Link></li>
            <li><Link to="/login" className="hover:text-slate-100 transition">Log in</Link></li>
            <li><Link to="/register" className="hover:text-slate-100 transition">Drive with us</Link></li>
            <li><Link to="/contact" className="hover:text-slate-100 transition">Contact us</Link></li>
          </ul>
        </div>

        <div>
          <div className="eyebrow mb-3">In an emergency</div>
          <p className="text-sm text-slate-400 leading-relaxed">
            The in-app SOS button alerts your emergency contact and our safety team instantly.
            For life-threatening emergencies, always contact local emergency services directly.
          </p>
        </div>
      </div>
      <div className="border-t border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
          <span>© {new Date().getFullYear()} SafeRide Home. Ride responsibly.</span>
          <span className="font-mono">PRE-BOOK ONLY · NO INSTANT DISPATCH</span>
        </div>
      </div>
    </footer>
  );
}
