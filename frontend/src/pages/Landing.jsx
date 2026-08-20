import React from 'react';
import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div>
      <Hero />
      <TrustStrip />
      <HowItWorks />
      <Safety />
      <Pricing />
      <ForDrivers />
      <FAQ />
      <FinalCTA />
    </div>
  );
}

function Hero() {
  return (
    <section className="max-w-6xl mx-auto px-4 pt-16 pb-24 grid lg:grid-cols-2 gap-14 items-center">
      <div>
        <span className="eyebrow">Pre-book only — no instant dispatch</span>
        <h1 className="font-display text-4xl md:text-[3.25rem] leading-[1.05] font-bold mt-4">
          Book the ride home
          <br />
          <span className="text-safe-400">before</span> the first round.
        </h1>
        <p className="mt-5 text-slate-400 text-lg leading-relaxed max-w-lg">
          SafeRide Home only takes bookings made in advance. Set your pickup window while you're
          still sober, and a verified driver shows up exactly when you scheduled — no fumbling
          with an app at 1am.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link to="/register" className="btn-primary text-base px-6 py-3">Pre-book your first ride</Link>
          <a href="#how-it-works" className="btn-secondary text-base px-6 py-3">See how it works</a>
        </div>
        <div className="mt-8 flex items-center gap-6 text-sm text-slate-500">
          <div><span className="font-display text-xl font-bold text-slate-100">30 min</span><br />minimum lead time</div>
          <div className="h-8 w-px bg-white/10" />
          <div><span className="font-display text-xl font-bold text-slate-100">100%</span><br />ID-verified drivers</div>
          <div className="h-8 w-px bg-white/10" />
          <div><span className="font-display text-xl font-bold text-slate-100">24/7</span><br />SOS monitoring</div>
        </div>
      </div>

      <div className="relative">
        <div className="absolute -inset-6 bg-safe-400/10 blur-3xl rounded-full" aria-hidden="true" />
        <div className="ticket relative max-w-sm mx-auto">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-night-950/50">Boarding pass</span>
              <span className="font-mono text-[11px] text-night-950/50">SRH-284-119</span>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-night-950/50 uppercase tracking-wide">From</div>
                <div className="font-display font-semibold">The Rooftop Bar</div>
              </div>
              <div className="text-night-950/30 px-3">→</div>
              <div className="text-right">
                <div className="text-xs text-night-950/50 uppercase tracking-wide">To</div>
                <div className="font-display font-semibold">Home</div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-night-950/50 uppercase tracking-wide">Departs</div>
                <div className="font-mono font-semibold text-lg">11:45 PM</div>
                <div className="text-xs text-night-950/50">Tonight</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-night-950/50 uppercase tracking-wide">Fare</div>
                <div className="font-mono font-semibold text-lg">Rs. 1,240</div>
                <div className="text-xs text-night-950/50">Locked in at booking</div>
              </div>
            </div>
          </div>

          <div className="ticket-perf ticket-dashed px-6 py-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-night-950/50 uppercase tracking-wide">Driver</div>
              <div className="font-medium text-sm">Assigned 20 min before pickup</div>
            </div>
            <span className="badge bg-night-950 text-safe-400 font-mono">SCHEDULED</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function TrustStrip() {
  const items = [
    ['🪪', 'Photo ID required to register — every rider, driver, and admin'],
    ['🚗', 'Drivers manually verified: license + vehicle photos reviewed before approval'],
    ['🆘', 'One-tap SOS alerts your emergency contact and our safety team'],
    ['💵', 'Fare shown and locked in before you confirm — no surprise surge pricing'],
  ];
  return (
    <section className="border-y border-white/[0.06] bg-white/[0.02]">
      <div className="max-w-6xl mx-auto px-4 py-6 grid sm:grid-cols-2 md:grid-cols-4 gap-4">
        {items.map(([icon, text]) => (
          <div key={text} className="flex items-start gap-3">
            <span className="text-lg">{icon}</span>
            <p className="text-sm text-slate-400 leading-snug">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      time: '7:30 PM',
      title: 'Set your route before you leave',
      body: "Enter pickup, drop-off, and the earliest time you'd like your ride — at least 30 minutes out. See your exact fare before you confirm.",
    },
    {
      time: '11:45 PM',
      title: 'Your driver arrives on schedule',
      body: 'A verified driver is matched from your confirmed booking and arrives at the time you set — not whenever the app happens to find someone nearby.',
    },
    {
      time: '12:10 AM',
      title: 'Ride home, tracked and protected',
      body: 'Your emergency contact and trip details are on file. If anything feels wrong, one tap sends an SOS with your live location.',
    },
  ];
  return (
    <section id="how-it-works" className="section max-w-6xl mx-auto px-4">
      <SectionHeading eyebrow="A real schedule, not a guess" title="How a SafeRide Home booking runs" />
      <div className="mt-14 grid md:grid-cols-3 gap-6">
        {steps.map((s, i) => (
          <div key={s.time} className="relative">
            {i < steps.length - 1 && (
              <div className="hidden md:block absolute top-6 left-[calc(100%-0.75rem)] w-[calc(100%-1.5rem)] h-px bg-gradient-to-r from-white/15 to-transparent" />
            )}
            <div className="font-mono text-safe-400 text-sm font-semibold">{s.time}</div>
            <h3 className="font-display text-xl font-semibold mt-2">{s.title}</h3>
            <p className="text-slate-400 text-sm mt-2 leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Safety() {
  const features = [
    {
      title: 'Mandatory photo verification',
      body: 'Every account — rider, driver, or admin — requires a clear profile photo at signup. Drivers additionally submit license and vehicle photos for manual admin review before they can accept a single ride.',
    },
    {
      title: 'Emergency contact on file',
      body: "Riders provide an emergency contact during registration. It's attached to every ride so it's ready to notify instantly if needed — not something you have to dig up while impaired.",
    },
    {
      title: 'One-tap SOS',
      body: 'A persistent SOS button is visible for the entire duration of an active ride. Triggering it shares your live location with your emergency contact and flags our admin safety dashboard in real time.',
    },
    {
      title: 'No last-minute decisions',
      body: "The 30-minute minimum lead time isn't a limitation — it's the safety feature. You choose your route, driver terms, and fare while sober, removing the riskiest decision point of the night.",
    },
  ];
  return (
    <section id="safety" className="section bg-white/[0.015] border-y border-white/[0.06]">
      <div className="max-w-6xl mx-auto px-4">
        <SectionHeading eyebrow="Built around one job" title="Safety isn't a feature here — it's the product" center />
        <div className="mt-14 grid md:grid-cols-2 gap-6">
          {features.map((f) => (
            <div key={f.title} className="card p-6">
              <h3 className="font-display font-semibold text-lg">{f.title}</h3>
              <p className="text-slate-400 text-sm mt-2 leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="section max-w-6xl mx-auto px-4">
      <div className="grid lg:grid-cols-2 gap-14 items-center">
        <div>
          <SectionHeading eyebrow="No surprises at 2am" title="One transparent fare formula" />
          <p className="text-slate-400 mt-5 leading-relaxed">
            Every fare is calculated the same way, shown to you before you confirm, and locked at
            booking time — it won't change because demand spikes at closing time.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            <li className="flex gap-3"><span className="text-safe-400 font-mono">01</span><span className="text-slate-300">A fixed base fare covers dispatch and driver assignment.</span></li>
            <li className="flex gap-3"><span className="text-safe-400 font-mono">02</span><span className="text-slate-300">A per-kilometre rate is added for the distance of your route.</span></li>
            <li className="flex gap-3"><span className="text-safe-400 font-mono">03</span><span className="text-slate-300">The total is bounded by a platform-wide minimum and maximum fare.</span></li>
            <li className="flex gap-3"><span className="text-safe-400 font-mono">04</span><span className="text-slate-300">A modest, published surcharge applies only for late-night hours (10pm–5am).</span></li>
          </ul>
        </div>

        <div className="ticket-dark p-7">
          <div className="eyebrow mb-4">Sample calculation</div>
          <div className="font-mono text-sm space-y-2 text-slate-300">
            <div className="flex justify-between"><span className="text-slate-500">Base fare</span><span>Rs. 300.00</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Distance</span><span>8.4 km × Rs. 80/km</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>Rs. 972.00</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Night surcharge (15%)</span><span>+ Rs. 145.80</span></div>
            <div className="ticket-dashed mt-3 pt-3 flex justify-between text-base">
              <span className="text-slate-200 font-semibold not-italic">Total fare</span>
              <span className="text-safe-400 font-semibold">Rs. 1,117.80</span>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-5 leading-relaxed">
            Base fare, per-km rate, and min/max bounds are set platform-wide by SafeRide Home admins
            and shown in full before every booking — never hidden or adjusted after the fact.
          </p>
        </div>
      </div>
    </section>
  );
}

function ForDrivers() {
  return (
    <section className="section bg-white/[0.015] border-y border-white/[0.06]">
      <div className="max-w-6xl mx-auto px-4 grid lg:grid-cols-2 gap-14 items-center">
        <div className="order-2 lg:order-1 space-y-4">
          {[
            ['License & vehicle review', 'Submit your license and vehicle photos once — an admin manually reviews and approves before you see a single booking.'],
            ['Know your ride before you drive', 'Every job is a confirmed booking with a set pickup time, so you can plan your night instead of chasing pings.'],
            ['Fair, published rates', "You're paid against the same transparent fare formula riders see — no algorithmic rate changes."],
          ].map(([t, b]) => (
            <div key={t} className="flex gap-4">
              <div className="h-9 w-9 shrink-0 rounded-lg bg-safe-400/15 text-safe-400 flex items-center justify-center font-display font-semibold">✓</div>
              <div>
                <h3 className="font-display font-semibold">{t}</h3>
                <p className="text-slate-400 text-sm mt-1 leading-relaxed">{b}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="order-1 lg:order-2">
          <span className="eyebrow">For drivers &amp; vehicle owners</span>
          <h2 className="font-display text-3xl font-bold mt-3 leading-tight">Drive scheduled trips, not guesswork</h2>
          <p className="text-slate-400 mt-4 leading-relaxed">
            Because every ride on SafeRide Home is booked in advance, you always know the pickup
            time, route, and fare before you commit — get verified once and start accepting
            confirmed bookings.
          </p>
          <Link to="/register" className="btn-primary inline-block mt-6">Apply to drive</Link>
        </div>
      </div>
    </section>
  );
}

function FAQ() {
  const faqs = [
    ["Why can't I just book a ride right now?", "SafeRide Home is intentionally pre-book only, with a 30-minute minimum lead time. The goal is to make sure your route, pickup time, and fare are all decided while you're sober — the highest-risk decisions happen well before last call, not after it."],
    ['What if my plans change after I book?', 'You can cancel a scheduled ride any time before a driver is assigned, directly from your dashboard. Once a driver accepts, please give them a heads-up as early as possible.'],
    ['How are drivers actually verified?', "Drivers upload a profile photo, license photo, and vehicle photo at signup. An admin reviews all three manually and approves or rejects the account — drivers can't accept any rides until approved."],
    ['What happens when I press SOS?', 'Your ride is flagged immediately, your live location (if available) and emergency contact details are sent to our admin safety dashboard, and your emergency contact is notified. Always call local emergency services directly for immediate danger.'],
    ['Can the fare change after I book?', 'No. Your fare is calculated and shown at booking time using the current platform rate and is locked to that ride.'],
  ];
  return (
    <section id="faq" className="section max-w-3xl mx-auto px-4">
      <SectionHeading eyebrow="Good to know" title="Frequently asked questions" center />
      <div className="mt-10 space-y-3">
        {faqs.map(([q, a]) => (
          <details key={q} className="card p-5 group open:bg-white/[0.03]">
            <summary className="cursor-pointer list-none flex items-center justify-between font-medium text-slate-100">
              {q}
              <span className="text-safe-400 font-mono text-sm transition group-open:rotate-45">+</span>
            </summary>
            <p className="text-slate-400 text-sm mt-3 leading-relaxed">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="max-w-6xl mx-auto px-4 pb-24">
      <div className="ticket-dark p-10 md:p-14 text-center">
        <h2 className="font-display text-3xl md:text-4xl font-bold">Plan tonight's ride home now.</h2>
        <p className="text-slate-400 mt-3 max-w-md mx-auto">
          It takes two minutes to set up, and your ride is booked before you even head out the door.
        </p>
        <Link to="/register" className="btn-primary inline-block mt-7 text-base px-7 py-3">Create your account</Link>
      </div>
    </section>
  );
}

function SectionHeading({ eyebrow, title, center }) {
  return (
    <div className={center ? 'text-center max-w-2xl mx-auto' : 'max-w-xl'}>
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="font-display text-3xl md:text-4xl font-bold mt-3 leading-tight">{title}</h2>
    </div>
  );
}
