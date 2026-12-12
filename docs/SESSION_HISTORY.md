# Session History & Resume Guide (`haven-usa-stays`)

## 1. Project Links
- **Brand Name:** HavenUSA Stays (`haven-usa-stays`)
- **Live Website:** https://haven-usa-stays.vercel.app
- **GitHub Repository:** https://github.com/mokaya928-dotcom/haven-usa-stays (branch: `master`)
- **Vercel Project:** `mokaya2/haven-usa-stays`
- **Local Project Path:** `C:\Users\MY PC\Documents\ai-website-cloner`

## 2. Everything Built & Deployed
- **Original HavenUSA Stays Brand (`477/477` static pages + 14 API routes):**
  - 100% original HavenUSA house emblem & wordmark, favicon, metadata, HavenShield Protection, and internal routes (zero external third-party brand marks)
  - **28 major US cities / 224 verified Superhost homes** + US Boutique Hotels, Experiences & Concierge Services verticals
  - Interactive Leaflet USA Map (`Show map` / `Show list`, clickable price pins, `"Search this area"`) + 50-state live autocomplete (`/api/locations`)
- **Verified Accounts + 1-Click Continue with Google:**
  - `POST /api/auth/send-code`, `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
  - `GET /api/auth/google` + `GET /api/auth/google/callback` (standard OAuth 2.0 flow)
  - Branded transactional emails with inline business profile avatar & verified blue checkmark badge (sanitized Reply-To, Resend API + SMTP support, zero personal email leaks)
- **24-Hour Free Hold + Verified Property Manager Direct Deposit Flow (`/rooms/[id]`, `/api/bookings`, `/trips`):**
  - `$0.00` charged on the website; guests place a free 24-hour hold with an official hold code (`HM...`) and click **Chat with Property Manager Now** (pre-filled with full booking details & preferred payment method) to finalize the 80% deposit directly.
- **Multi-Channel Property Manager & Concierge Hub (`TawkChat.tsx` + `/api/chat`):**
  - 3-tab hub (`Home`, `Chat`, `Email` → Verified Property Manager Desk) with AI Concierge + 1-click Tawk.to live agent handoff.
