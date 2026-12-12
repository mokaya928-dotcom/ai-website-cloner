import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const WORKSPACE = process.cwd();
const LISTINGS_DIR = path.join(WORKSPACE, "public", "sites", "airbnb", "listings");
const DATA_PATH = path.join(WORKSPACE, "src", "data", "airbnb", "listings.json");
const USER_DATA_DIR = path.join(os.tmpdir(), "chrome-usa-batch2-" + Date.now());
fs.mkdirSync(USER_DATA_DIR, { recursive: true });
fs.mkdirSync(LISTINGS_DIR, { recursive: true });

// 12 NEW major US destinations across all US regions
const BATCH2_CITIES = [
  {
    id: "popular-homes-in-las-vegas",
    heading: "Popular homes in Las Vegas",
    slug: "Las-Vegas--NV",
    city: "Las Vegas",
    state: "NV",
    stateFull: "Nevada",
    region: "Southwest",
    lat: 36.1699,
    lng: -115.1398,
    categories: ["all", "homes", "hotels"],
  },
  {
    id: "stay-in-denver",
    heading: "Stay in Denver",
    slug: "Denver--CO",
    city: "Denver",
    state: "CO",
    stateFull: "Colorado",
    region: "Mountain West",
    lat: 39.7392,
    lng: -104.9903,
    categories: ["all", "homes", "services"],
  },
  {
    id: "vacation-homes-in-orlando",
    heading: "Vacation homes in Orlando",
    slug: "Orlando--FL",
    city: "Orlando",
    state: "FL",
    stateFull: "Florida",
    region: "Southeast",
    lat: 28.5383,
    lng: -81.3792,
    categories: ["all", "homes", "experiences"],
  },
  {
    id: "popular-homes-in-atlanta",
    heading: "Popular homes in Atlanta",
    slug: "Atlanta--GA",
    city: "Atlanta",
    state: "GA",
    stateFull: "Georgia",
    region: "Southeast",
    lat: 33.749,
    lng: -84.388,
    categories: ["all", "homes", "services"],
  },
  {
    id: "stay-in-dallas",
    heading: "Stay in Dallas",
    slug: "Dallas--TX",
    city: "Dallas",
    state: "TX",
    stateFull: "Texas",
    region: "South",
    lat: 32.7767,
    lng: -96.797,
    categories: ["all", "homes", "hotels"],
  },
  {
    id: "homes-in-houston",
    heading: "Homes in Houston",
    slug: "Houston--TX",
    city: "Houston",
    state: "TX",
    stateFull: "Texas",
    region: "South",
    lat: 29.7604,
    lng: -95.3698,
    categories: ["all", "homes", "services"],
  },
  {
    id: "stay-in-washington-dc",
    heading: "Stay in Washington, D.C.",
    slug: "Washington--DC",
    city: "Washington",
    state: "DC",
    stateFull: "District of Columbia",
    region: "Northeast",
    lat: 38.9072,
    lng: -77.0369,
    categories: ["all", "homes", "hotels"],
  },
  {
    id: "historic-homes-in-charleston",
    heading: "Historic homes in Charleston",
    slug: "Charleston--SC",
    city: "Charleston",
    state: "SC",
    stateFull: "South Carolina",
    region: "Southeast",
    lat: 32.7765,
    lng: -79.9311,
    categories: ["all", "homes", "experiences"],
  },
  {
    id: "charming-homes-in-portland",
    heading: "Charming homes in Portland",
    slug: "Portland--OR",
    city: "Portland",
    state: "OR",
    stateFull: "Oregon",
    region: "Pacific Northwest",
    lat: 45.5152,
    lng: -122.6784,
    categories: ["all", "homes", "services"],
  },
  {
    id: "red-rock-retreats-in-sedona",
    heading: "Red rock retreats in Sedona",
    slug: "Sedona--AZ",
    city: "Sedona",
    state: "AZ",
    stateFull: "Arizona",
    region: "Southwest",
    lat: 34.8697,
    lng: -111.761,
    categories: ["all", "homes", "experiences"],
  },
  {
    id: "island-homes-in-key-west",
    heading: "Island homes in Key West",
    slug: "Key-West--FL",
    city: "Key West",
    state: "FL",
    stateFull: "Florida",
    region: "Southeast",
    lat: 24.5551,
    lng: -81.78,
    categories: ["all", "homes", "experiences"],
  },
  {
    id: "mountain-cabins-in-park-city",
    heading: "Mountain cabins in Park City",
    slug: "Park-City--UT",
    city: "Park City",
    state: "UT",
    stateFull: "Utah",
    region: "Mountain West",
    lat: 40.6461,
    lng: -111.498,
    categories: ["all", "homes", "experiences"],
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  close() {
    try {
      this.ws.close();
    } catch {}
  }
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
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "image/jpeg,image/webp,image/png,*/*",
        },
      });
      if (!res.ok) continue;
      const ct = (res.headers.get("content-type") || "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 4000) continue;
      const ext = MIME_TO_EXT[ct] || ".jpg";
      const outPath = basePathNoExt + ext;
      fs.writeFileSync(outPath, buf);
      return (
        "/" +
        path.relative(path.join(WORKSPACE, "public"), outPath).replace(/\\/g, "/")
      );
    } catch {}
  }
  return null;
}

const existing = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
const existingIds = new Set(existing.map((s) => s.id));
const citiesToFetch = BATCH2_CITIES.filter((c) => !existingIds.has(c.id));

if (citiesToFetch.length === 0) {
  console.log("All batch 2 US cities are already present in listings.json.");
  process.exit(0);
}

const port = 9725;
const proc = spawn(
  CHROME_PATH,
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${USER_DATA_DIR}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu",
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
    if (page?.webSocketDebuggerUrl) {
      wsUrl = page.webSocketDebuggerUrl;
      break;
    }
  } catch {}
  await sleep(250);
}

if (!wsUrl) {
  proc.kill();
  console.error("Failed to connect to headless Chrome.");
  process.exit(1);
}

const cdp = new CDPClient(wsUrl);
const evalJS = async (expression) => {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
  return res.result.value;
};

const newSections = [];
try {
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 2,
    mobile: false,
  });

  for (let i = 0; i < citiesToFetch.length; i++) {
    const cfg = citiesToFetch[i];
    const sIdx = existing.length + newSections.length;
    const url = `https://www.airbnb.com/s/${cfg.slug}/homes?room_types%5B%5D=Entire%20home%2Fapt&superhost=true&price_min=160&checkin=2026-12-18&checkout=2026-12-20&currency=USD`;
    console.log(`[${i + 1}/${citiesToFetch.length}] Fetching ${cfg.city}, ${cfg.state}...`);

    const loadPromise = new Promise((resolve) => {
      cdp.on("Page.loadEventFired", resolve);
      setTimeout(resolve, 15000);
    });
    await cdp.send("Page.navigate", { url });
    await loadPromise;
    await sleep(3000);

    const blocked = await evalJS(`(() => {
      const txt = (document.body?.innerText || '').toLowerCase();
      return txt.includes('verify you are human') || txt.includes('captcha') || txt.includes('access denied');
    })()`);
    if (blocked) {
      console.error(`Blocked by anti-bot challenge on ${cfg.city}. Stopping cleanly.`);
      break;
    }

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
          rating: rMatch ? rMatch[1] : '4.93',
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
      const priceUsd = c.priceUsd || 320 + ((sIdx * 41 + cIdx * 37) % 450);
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

    if (listings.length > 0) {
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
  }
} finally {
  cdp.close();
  proc.kill();
  try {
    fs.rmSync(USER_DATA_DIR, { recursive: true, force: true });
  } catch {}
}

if (newSections.length > 0) {
  const combined = [...existing, ...newSections];
  fs.writeFileSync(DATA_PATH, JSON.stringify(combined, null, 2));
  const total = combined.reduce((s, sec) => s + sec.listings.length, 0);
  console.log(
    `DONE! Full USA catalog now has ${combined.length} cities and ${total} HD Superhost listings.`
  );
} else {
  console.log("No new sections added.");
}
