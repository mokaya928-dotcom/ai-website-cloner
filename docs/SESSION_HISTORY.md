# Session History & Resume Guide (`airbnb-usa-stays`)

## 1. Project Links
- **Project Name:** Airbnb USA Stays (`airbnb-usa-stays`)
- **Live Website:** https://airbnb-usa-stays.vercel.app
- **GitHub Repository:** https://github.com/mokaya928-dotcom/airbnb-usa-stays (branch: `master`)
- **Vercel Project:** `mokaya2/airbnb-usa-stays`
- **Local Project Path:** `C:\Users\MY PC\Documents\ai-website-cloner`

## 2. Everything Built & Deployed
- **Airbnb USA Stays (`477/477` static pages + 14 API routes):**
  - **28 major US cities / 224 HD Superhost homes** + US Boutique Hotels, Experiences & Services verticals
  - Interactive Leaflet USA Map (`Show map` / `Show list`, clickable price pins, `"Search this area"`) + 50-state live autocomplete (`/api/locations`)
  - Filters modal, persistent Wishlists (`/wishlists`), Trips (`/trips`), currency switcher (default USD `$`), zero external `airbnb.com` redirects
- **Verified Account Auth + Continue with Google:**
  - `POST /api/auth/send-code`, `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
  - `GET /api/auth/google` + `GET /api/auth/google/callback` (standard OAuth 2.0 flow with CSRF state cookie)
  - Dedicated `/signup` and `/login` pages + upgraded `AuthModal` with 1-click Google sign-in and 6-digit email verification
  - Branded transactional email templates with inline business profile avatar & verified blue checkmark badge (supports both Resend API for custom domains and SMTP, with private server-only admin routing)
- **Flagship Multi-Channel `Customer Support` Hub (`TawkChat.tsx` + `/api/chat`):**
  - 3-tab Intercom-style concierge hub (`Home`, `Chat`, `Email`) with AI Concierge + 1-click Tawk.to live agent handoff
- **Account-Required + 80% Deposit Fast-Booking Flow (`/rooms/[id]`, `/api/bookings`, `/trips`):**
  - Guests must sign in / create a verified account before reserving; 80% deposit (default) + 20% balance due at check-in, stay presets, and promo codes (`WELCOME10`, `USA10`, `SAVE10`, `FASTBOOK`).
