# Session History & Resume Guide (`airbnb-usa-stays`)

## 1. Project Links
- **Project Name:** Airbnb USA Stays (`airbnb-usa-stays`)
- **GitHub Repository:** https://github.com/mokaya928-dotcom/airbnb-usa-stays (branch: `master`)
- **Vercel Project:** `mokaya2/airbnb-usa-stays`
- **Local Project Path:** `C:\Users\MY PC\Documents\ai-website-cloner`

## 2. Everything Built & Deployed
- **Airbnb USA Stays (`477/477` static pages + 12 API routes):**
  - **28 major US cities / 224 HD Superhost homes** (Los Angeles, New York, Miami Beach, Lake Tahoe, Austin, Nashville, Scottsdale, Aspen, San Francisco, Seattle, Chicago, Boston, San Diego, Honolulu, New Orleans, Savannah, Las Vegas, Denver, Orlando, Atlanta, Dallas, Houston, Washington D.C., Charleston, Portland, Sedona, Key West, Park City) + US Boutique Hotels, Experiences & Services verticals
  - Interactive Leaflet USA Map (`Show map` / `Show list`, clickable price pins, `"Search this area"`) + 50-state live autocomplete (`/api/locations`)
  - Filters modal, persistent Wishlists (`/wishlists`), Trips (`/trips`), currency switcher (default USD `$`), zero external `airbnb.com` redirects
- **Real Backend Sign In & Create Account with Live Gmail SMTP (`marrenrobare928@gmail.com`):**
  - `POST /api/auth/send-code`, `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
  - Dedicated `/signup` and `/login` pages + upgraded `AuthModal` with 6-digit email verification code flow
  - `scrypt` password hashing, HMAC-SHA256 HTTP-only session cookies, and signed account vault cookie for Vercel serverless persistence
  - Live Gmail SMTP (`nodemailer`) configured in `.env.local` (gitignored) and synced to Vercel (`production` & `preview`) for verification codes, welcome emails, new-account admin alerts, 80% deposit booking receipts, and customer support emails
- **Flagship Multi-Channel `Customer Support` Hub (`TawkChat.tsx` + `/api/chat`):**
  - 3-tab Intercom-style concierge hub (`Home`, `Chat`, `Email` → `marrenrobare928@gmail.com`) with AI Concierge + 1-click Tawk.to live agent handoff
- **Account-Required + 80% Deposit Fast-Booking Flow (`/rooms/[id]`, `/api/bookings`, `/trips`):**
  - Guests must sign in / create a verified account before reserving; 80% deposit (default) + 20% balance due at check-in, stay presets, and promo codes (`WELCOME10`, `USA10`, `SAVE10`, `FASTBOOK`).
