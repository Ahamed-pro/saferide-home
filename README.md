# SafeRide Home 🚕

"Uber for drunk people" — a **pre-book only** safe-ride app. Riders must schedule their ride at
least 30 minutes in advance (before they start drinking) — there is deliberately no "Book Now" /
instant-request flow.

## Stack
- **Frontend:** React + Vite + Tailwind CSS + React Router + Axios
- **Backend:** Node.js + Express + JWT auth
- **Database:** MySQL
- **File uploads:** Multer (mandatory profile photo for all users; license + vehicle photos for drivers)

## Core business rules implemented
1. **Pre-booking only** — `POST /api/rides` rejects any `scheduled_time` less than
   `MIN_PREBOOK_MINUTES` (default 30) from now. See `backend/controllers/rideController.js`.
2. **Mandatory profile photo** — registration is rejected without one (`authController.js`).
   Drivers additionally require license + vehicle photos and start `verification_status = pending`
   until an admin approves them; they cannot log in until approved.
3. **Fare formula** — `fare = base_fare + distance_km * per_km_rate`, clamped to `[min_fare, max_fare]`,
   with an optional night surcharge (10pm–5am). Admin edits these from **Admin → Pricing**; every
   change is inserted as a new row in `pricing_config` so there's a full audit history.
4. **Safety features** — mandatory emergency contact for customers, a floating **SOS button** shown
   during active rides (`components/SOSButton.jsx`) that posts to `/api/rides/:id/sos`, and a live
   **Admin → SOS Alerts** panel that polls for active alerts.
5. **Mandatory live location at booking** — `BookRide.jsx` requires the browser's geolocation
   permission before a ride can be confirmed; the captured coordinates are stored as
   `rides.customer_lat/customer_lng` so a driver has a precise fix, independent of the typed
   address.
6. **Real nearby-drivers lookup** — `GET /api/rides/nearby-drivers` only ever returns real,
   verified, currently-`location_sharing_enabled` drivers within range (default 5km, configurable
   via `NEARBY_RADIUS_KM`), computed with a haversine distance check. An empty list is a normal,
   expected result — nothing is faked or hard-coded.
7. **Driver live location** — drivers toggle sharing on `DriverDashboard`, which streams GPS
   updates via `navigator.geolocation.watchPosition` to `PATCH /api/users/me/location`. Customers
   poll `GET /api/rides/:id/driver-location` every 10s while a ride is `assigned`/`en_route`.
8. **Ride start/end timestamps** — `rides.trip_started_at` is set when a driver marks a ride
   `en_route`, and `rides.trip_completed_at` when marked `completed`. Both are shown on the
   customer and driver dashboards.
9. **Password reset** — `POST /api/auth/forgot-password` issues a 6-digit code (15 min expiry,
   logged server-side); `POST /api/auth/reset-password` verifies it and updates the password. No
   email/SMS provider is wired up yet — see the note in `authController.js` for what to replace
   before production.
10. **Contact Us** — `POST /api/contact` accepts messages from logged-in or anonymous visitors;
    admins review, mark read/resolved from **Admin → Contact Messages**.

## Project structure
```
saferide-home/
  backend/
    config/       db.js, seed.js
    controllers/  authController.js, rideController.js, adminController.js, contactController.js
    middleware/   auth.js (JWT), upload.js (Multer), optionalAuth.js (Contact Us)
    routes/       authRoutes.js, rideRoutes.js, adminRoutes.js, userRoutes.js, contactRoutes.js
    utils/        fare.js (fare calc + haversine distance)
    schema.sql    full MySQL schema (fresh installs)
    migration_v2.sql   additive ALTER/CREATE statements for existing databases
    server.js
  frontend/
    src/
      api/axios.js          axios instance with JWT interceptor
      context/AuthContext.jsx
      components/           Navbar, Footer, SOSButton, ProtectedRoute
      pages/                Landing, Login, Register, ForgotPassword, ContactUs, BookRide,
                             CustomerDashboard, DriverDashboard, AdminDashboard, Profile
```

## Setup

### 1. Database

**Fresh install:**
```bash
mysql -u root -p < backend/schema.sql
```

**Existing database (upgrading from an earlier version):**
```bash
mysql -u root -p saferide_home < backend/migration_v2.sql
```
This adds the new columns/tables (password reset, live location, ride timing, contact
messages) without touching existing data. Requires MySQL 8.0.29+ for `ADD COLUMN IF NOT EXISTS`;
on older MySQL, drop the `IF NOT EXISTS` clauses and re-run once.

### 2. Backend
```bash
cd backend
cp .env.example .env      # fill in DB credentials + JWT_SECRET
npm install
npm run seed               # creates admin@saferidehome.com / Admin@123 — change password after first login
npm run dev                # starts on http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev                 # starts on http://localhost:5173, proxies /api to :5000
```

Open http://localhost:5173 — register as a **Customer** to book, or **Driver** to (after admin
approval) accept rides. Log in as `admin@saferidehome.com` to reach `/admin` for pricing, driver
verification, user management, SOS alerts, and Contact Us messages.

## Notes / next steps for production
- Replace lat/lng manual entry in `BookRide.jsx` with a real map/geocoding picker (Google Maps or
  Mapbox) — coordinates are wired end-to-end so this is a drop-in swap.
- Wire the SOS trigger and password-reset code to a real SMS/email provider (Twilio, nodemailer,
  SES) instead of `console.log` / the `dev_code` field returned outside production.
- Add refresh tokens / token rotation, rate limiting, and HTTPS in front of the API.
- Move uploaded files to S3/Cloud Storage instead of local disk for horizontal scaling.
- Consider websockets (Socket.IO) instead of polling for driver-location tracking at scale.
