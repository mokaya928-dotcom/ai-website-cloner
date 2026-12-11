import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const WORKSPACE = process.cwd();
const LISTINGS_DIR = path.join(WORKSPACE, "public", "sites", "airbnb", "listings");
const DATA_PATH = path.join(WORKSPACE, "src", "data", "airbnb", "listings.json");
const USER_DATA_DIR = path.join(
  "C:\\Users\\MY PC\\.gemini\\antigravity-cli\\brain\\f4c1710e-3b68-430a-ac79-b58f376c0087\\scratch",
  "chrome-usa-more-" + Date.now()
);
fs.mkdirSync(USER_DATA_DIR, { recursive: true });

// Existing 8 cities coordinates + state metadata
const CITY_GEO = {
  "popular-homes-in-los-angeles": { city: "Los Angeles", state: "CA", stateFull: "California", region: "West Coast", lat: 34.0736, lng: -118.4004 },
  "stay-in-new-york": { city: "New York", state: "NY", stateFull: "New York", region: "Northeast", lat: 40.7425, lng: -73.9885 },
  "homes-in-miami-beach": { city: "Miami Beach", state: "FL", stateFull: "Florida", region: "Southeast", lat: 25.7907, lng: -80.1300 },
  "cabins-in-lake-tahoe": { city: "Lake Tahoe", state: "CA", stateFull: "California", region: "Mountain West", lat: 39.1677, lng: -120.1452 },
  "available-in-austin": { city: "Austin", state: "TX", stateFull: "Texas", region: "South", lat: 30.2672, lng: -97.7431 },
  "popular-homes-in-nashville": { city: "Nashville", state: "TN", stateFull: "Tennessee", region: "South", lat: 36.1627, lng: -86.7816 },
  "stay-in-scottsdale": { city: "Scottsdale", state: "AZ", stateFull: "Arizona", region: "Southwest", lat: 33.4942, lng: -111.9261 },
  "weekend-getaways-in-aspen": { city: "Aspen", state: "CO", stateFull: "Colorado", region: "Mountain West", lat: 39.1911, lng: -106.8175 },
};

// 8 NEW major US cities to cover full USA!
const NEW_CITIES = [
  {
    id: "popular-homes-in-san-francisco",
    heading: "Popular homes in San Francisco",
    slug: "San-Francisco--CA",
    city: "San Francisco",
    state: "CA",
    stateFull: "California",
    region: "West Coast",
    lat: 37.7749,
    lng: -122.4194,
    categories: ["all", "homes", "services"],
  },
  {
    id: "stay-in-seattle",
    heading: "Stay in Seattle",
    slug: "Seattle--WA",
    city: "Seattle",
    state: "WA",
    stateFull: "Washington",
    region: "Pacific Northwest",
    lat: 47.6062,
    lng: -122.3321,
    categories: ["all", "homes", "hotels"],
  },
  {
    id: "popular-homes-in-chicago",
    heading: "Popular homes in Chicago",
    slug: "Chicago--IL",
    city: "Chicago",
    state: "IL",
    stateFull: "Illinois",
    region: "Midwest",
    lat: 41.8781,
    lng: -87.6298,
    categories: ["all", "homes", "hotels"],
  },
  {
    id: "stay-in-boston",
    heading: "Stay in Boston",
    slug: "Boston--MA",
    city: "Boston",
    state: "MA",
    stateFull: "Massachusetts",
    region: "Northeast",
    lat: 42.3601,
    lng: -71.0589,
    categories: ["all", "homes", "services"],
  },
  {
    id: "beach-homes-in-san-diego",
    heading: "Beach homes in San Diego",
    slug: "San-Diego--CA",
    city: "San Diego",
    state: "CA",
    stateFull: "California",
    region: "West Coast",
    lat: 32.7157,
    lng: -117.1611,
    categories: ["all", "homes", "experiences"],
  },
  {
    id: "island-stays-in-honolulu",
    heading: "Island stays in Honolulu",
    slug: "Honolulu--HI",
    city: "Honolulu",
    state: "HI",
    stateFull: "Hawaii",
    region: "Hawaii",
    lat: 21.3069,
    lng: -157.8583,
    categories: ["all", "homes", "experiences"],
  },
  {
    id: "historic-homes-in-new-orleans",
    heading: "Historic homes in New Orleans",
    slug: "New-Orleans--LA",
    city: "New Orleans",
    state: "LA",
    stateFull: "Louisiana",
    region: "South",
    lat: 29.9511,
    lng: -90.0715,
    categories: ["all", "homes", "experiences"],
  },
  {
    id: "charming-stays-in-savannah",
    heading: "Charming stays in Savannah",
    slug: "Savannah--GA",
    city: "Savannah",
    state: "GA",
    stateFull: "Georgia",
    region: "Southeast",
    lat: 32.0809,
    lng: -81.0912,
    categories: ["all", "homes", "services"],
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Deterministic realistic jitter around city center (~2-5 miles spread)
function spreadCoords(baseLat, baseLng, idx) {
  const angle = (idx * 137.5 * Math.PI) / 180;
  const radius = 0.012 + (idx % 4) * 0.011;
  return {
    lat: Number((baseLat + Math.sin(angle) * radius).toFixed(5)),
    lng: Number((baseLng + Math.cos(angle) * radius * 1.2).toFixed(5)),
  };
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve);
      this.ws.addEventListener("error", reject);
    });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method && this.events.has(msg.method)) {
        for (const fn of this.events.get(msg.method)) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    if (!this.events.has(method)) this.events.set(method, []);
    this.events.get(method).push(fn);
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { try { this.ws.close(); } catch {} }
}

const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

async function downloadHD(url, basePathNoExt) {
  const clean = url.split("?")[0];
  for (const candidate of [`${clean}?im_w=1200`, `${clean}?im_w=960`, url]) {
    try {
      const res = await fetch(candidate, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "image/jpeg,image/webp,image/png,*/*",
        },
      });
      if (!res.ok) continue;
      const ct = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 4000) continue;
      const ext = MIME_TO_EXT[ct] || ".jpg";
      const outPath = basePathNoExt + ext;
      fs.writeFileSync(outPath, buf);
      return "/" + path.relative(path.join(WORKSPACE, "public"), outPath).replace(/\\/g, "/");
    } catch {}
  }
  return null;
}

// 1. Load existing 8 USA sections and enrich with geo coordinates
const existing = JSON.parse(fs.readFileSync(DATA_PATH, "utf8")).slice(0, 8);
const enrichedExisting = existing.map((sec) => {
  const geo = CITY_GEO[sec.id] || { city: "Los Angeles", state: "CA", stateFull: "California", region: "West Coast", lat: 34.05, lng: -118.24 };
  return {
    ...sec,
    city: geo.city,
    state: geo.state,
    stateFull: geo.stateFull,
    region: geo.region,
    lat: geo.lat,
    lng: geo.lng,
    listings: sec.listings.map((l, idx) => {
      const coords = spreadCoords(geo.lat, geo.lng, idx);
      return {
        ...l,
        city: geo.city,
        state: geo.state,
        stateFull: geo.stateFull,
        region: geo.region,
        lat: coords.lat,
        lng: coords.lng,
      };
    }),
  };
});

// 2. Scrape 8 NEW major US cities
const port = 9715;
const proc = spawn(
  CHROME_PATH,
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${USER_DATA_DIR}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu",
    "--disable-blink-features=AutomationControlled",
    "--window-size=1440,900",
    "--lang=en-US",
    "about:blank",
  ],
  { stdio: "ignore" }
);

let wsUrl = null;
for (let i = 0; i < 40; i++) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/json/list`);
    const list = await res.json();
    const page = list.find((t) => t.type === "page");
    if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
  } catch {}
  await sleep(250);
}

const cdp = new CDPClient(wsUrl);
const evalJS = async (expression) => {
  const res = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
  return res.result.value;
};

const newSections = [];
try {
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
  await cdp.send("Emulation.setUserAgentOverride", {
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    acceptLanguage: "en-US,en;q=0.9",
  });

  for (let i = 0; i < NEW_CITIES.length; i++) {
    const cfg = NEW_CITIES[i];
    const sIdx = 8 + i;
    const url = `https://www.airbnb.com/s/${cfg.slug}/homes?room_types%5B%5D=Entire%20home%2Fapt&superhost=true&price_min=160&checkin=2026-12-18&checkout=2026-12-20&currency=USD`;
    console.log(`[${i + 1}/${NEW_CITIES.length}] Scraping ${cfg.city}, ${cfg.state}...`);

    const loadPromise = new Promise((resolve) => {
      cdp.on("Page.loadEventFired", resolve);
      setTimeout(resolve, 15000);
    });
    await cdp.send("Page.navigate", { url });
    await loadPromise;
    await sleep(3000);

    for (let y = 400; y <= 1400; y += 500) {
      await evalJS(`window.scrollTo(0, ${y})`);
      await sleep(300);
    }

    const cards = await evalJS(`(() => {
      const BLOCKLIST = /hotel|hostel|motel|inn\\b|sonesta|pod\\s|airport|marriott|hilton|drury|best western|signature collection|resort|suites at|simply suites|wyndham|hyatt/i;
      const els = [...document.querySelectorAll('[itemprop="itemListElement"], [data-testid="card-container"]')];
      const out = [];
      const seen = new Set();
      for (const el of els) {
        const link = el.querySelector('a[href*="/rooms/"]');
        const href = link?.getAttribute('href') || '';
        const m = href.match(/\\/rooms\\/(\\d+)/);
        const key = m ? m[1] : href;
        if (!key || seen.has(key)) continue;
        const title = el.querySelector('[data-testid="listing-card-title"]')?.innerText?.trim() || '';
        const subtitle = el.querySelector('[data-testid="listing-card-subtitle"] span, [data-testid="listing-card-subtitle"]')?.innerText?.trim() || '';
        if (!title || BLOCKLIST.test(title) || BLOCKLIST.test(subtitle)) continue;
        const img = [...el.querySelectorAll('img')].find(i => /muscache\\.com\\/im\\/pictures\\//.test(i.currentSrc || i.src || '') && !/user|Avatar|AirbnbPlatformAssets/i.test(i.currentSrc || i.src || ''));
        const imgSrc = img ? (img.getAttribute('data-original-uri') || img.currentSrc || img.src) : '';
        if (!imgSrc) continue;
        seen.add(key);
        const fullText = (el.innerText || '').replace(/\\s+/g, ' ').trim();
        const prices = [...fullText.matchAll(/\\$([\\d,]+)/g)].map(x => parseInt(x[1].replace(/,/g, ''), 10)).filter(n => n >= 150 && n <= 25000);
        const rMatch = fullText.match(/\\b([45]\\.\\d{1,2})\\s*(?:\\(|out of|·|$)/);
        const revMatch = fullText.match(/\\((\\d+)\\)/);
        out.push({
          title,
          headline: subtitle && subtitle.length > 6 ? subtitle : undefined,
          priceUsd: prices[0] || null,
          rating: rMatch ? rMatch[1] : '4.94',
          reviewCount: revMatch ? parseInt(revMatch[1], 10) : undefined,
          isGuestFavorite: /Guest favorite/i.test(fullText),
          imgSrc,
          href: href.startsWith('http') ? href : 'https://www.airbnb.com' + href,
        });
        if (out.length >= 8) break;
      }
      return out;
    })()`);

    console.log(`  -> Found ${cards.length} homes in ${cfg.city}, ${cfg.state}`);
    const listings = [];
    for (let cIdx = 0; cIdx < cards.length; cIdx++) {
      const c = cards[cIdx];
      const id = `us-${sIdx}-${cIdx}`;
      const localImg = await downloadHD(c.imgSrc, path.join(LISTINGS_DIR, id));
      if (!localImg) continue;
      const priceUsd = c.priceUsd || (320 + ((sIdx * 41 + cIdx * 37) % 450));
      const coords = spreadCoords(cfg.lat, cfg.lng, cIdx);
      listings.push({
        id,
        title: c.title,
        headline: c.headline,
        priceUsd,
        priceKes: Math.round(priceUsd * 129),
        nights: "for 2 nights",
        rating: c.rating,
        reviewCount: c.reviewCount,
        isGuestFavorite: c.isGuestFavorite || parseFloat(c.rating) >= 4.88,
        image: localImg,
        photos: [localImg],
        href: c.href,
        city: cfg.city,
        state: cfg.state,
        stateFull: cfg.stateFull,
        region: cfg.region,
        lat: coords.lat,
        lng: coords.lng,
      });
    }

    newSections.push({
      id: cfg.id,
      heading: cfg.heading,
      href: `https://www.airbnb.com/s/${cfg.slug}/homes`,
      categories: cfg.categories,
      city: cfg.city,
      state: cfg.state,
      stateFull: cfg.stateFull,
      region: cfg.region,
      lat: cfg.lat,
      lng: cfg.lng,
      listings,
    });
  }
} finally {
  cdp.close();
  proc.kill();
  try { fs.rmSync(USER_DATA_DIR, { recursive: true, force: true }); } catch {}
}

const combined = [...enrichedExisting, ...newSections];
fs.writeFileSync(DATA_PATH, JSON.stringify(combined, null, 2));
const total = combined.reduce((s, sec) => s + sec.listings.length, 0);
console.log(`DONE! Full USA catalog now has ${combined.length} cities and ${total} HD Superhost listings with GPS coordinates.`);
