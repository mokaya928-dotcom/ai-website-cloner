import fs from "node:fs";
import path from "node:path";

const WORKSPACE = process.cwd();
const RESEARCH = path.join(WORKSPACE, "docs", "research", "airbnb");
const PUB = path.join(WORKSPACE, "public", "sites", "airbnb");

const FONTS_DIR = path.join(PUB, "fonts");
const ICONS_DIR = path.join(PUB, "icons");
const LISTINGS_DIR = path.join(PUB, "listings");

fs.mkdirSync(FONTS_DIR, { recursive: true });
fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.mkdirSync(LISTINGS_DIR, { recursive: true });

const deep = JSON.parse(fs.readFileSync(path.join(RESEARCH, "inspection-deep.json"), "utf8"));

const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "font/woff2": ".woff2",
  "application/font-woff2": ".woff2",
};

async function downloadFile(url, outBaseNoExt, accept = "image/png,image/jpeg,image/webp,*/*") {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Accept: accept,
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const ct = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 100) throw new Error(`Too small (${buf.length}b) for ${url}`);
  const ext = MIME_TO_EXT[ct] || path.extname(new URL(url).pathname) || ".bin";
  const fullPath = outBaseNoExt + ext;
  fs.writeFileSync(fullPath, buf);
  const relPublic = "/" + path.relative(path.join(WORKSPACE, "public"), fullPath).replace(/\\/g, "/");
  return { url, localPath: relPublic, contentType: ct, bytes: buf.length };
}

const assetMap = {
  font: null,
  icons: [],
  listings: {},
};

// 1. Download AirbnbCerealVF font
const fontUrl =
  "https://a0.muscache.com/airbnb/static/airbnb-dls-web/build/fonts/cereal-variable/AirbnbCerealVF_W_Wght.8816d9e5c3b6a860636193e36b6ac4e4.woff2";
assetMap.font = await downloadFile(fontUrl, path.join(FONTS_DIR, "AirbnbCerealVF"), "*/*");
console.log("Font:", assetMap.font.localPath, assetMap.font.bytes, "bytes");

// 2. Download UI icons
const iconUrls = [
  { name: "nav-icon-0", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-search-bar-icons/original/a32adab1-f9df-47e1-a411-bdff91b579c3.png?im_w=240" },
  { name: "nav-icon-1", url: "https://a0.muscache.com/im/pictures/AirbnbPlatformAssets/AirbnbPlatformAssets-search-bar-icons/original/a811de29-114f-43a0-b8c5-698d4564bd04.png?im_w=240" },
  { name: "nav-icon-2", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-search-bar-icons/original/3d67e9a9-520a-49ee-b439-7b3a75ea814d.png?im_w=240" },
  { name: "nav-icon-3", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-search-bar-icons/original/e47ab655-027b-4679-b2e6-df1c99a5c33d.png?im_w=240" },
  { name: "nav-icon-4", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-search-bar-icons/original/4aae4ed7-5939-4e76-b100-e69440ebeae4.png?im_w=240" },
  { name: "orthographic-icon", url: "https://a0.muscache.com/im/pictures/AirbnbPlatformAssets/AirbnbPlatformAssets-orthographic-images/original/0155f547-5eff-43f8-907e-85d5fc9fff82.png?im_w=240" },
  { name: "host-figurine", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-UserProfile/original/5347d650-16de-4f5a-a38e-79edc988befa.png?im_w=120" },
  { name: "dest-nearby", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-hawaii-autosuggest-destination-icons-2/original/ea5e5ee3-e9d8-48a1-b7e9-1003bf6fe850.png?im_w=120" },
  { name: "dest-nairobi", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-hawaii-autosuggest-destination-icons-2/original/9bb572b3-2857-4fd2-9200-cafc06918688.png?im_w=120" },
  { name: "dest-mombasa", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-hawaii-autosuggest-destination-icons-2/original/ab47aaeb-3db7-4d77-8e3d-a95c74eb81fa.png?im_w=120" },
  { name: "dest-dar", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-hawaii-autosuggest-destination-icons-1/original/6b10cdb5-aa29-499c-9a31-8c671f8ec585.png?im_w=120" },
  { name: "dest-capetown", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-hawaii-autosuggest-destination-icons-1/original/fa32e243-625d-486b-80d2-0a1bd74e214f.png?im_w=120" },
  { name: "dest-palmbeach", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-hawaii-autosuggest-destination-icons-2/original/b547ed77-1db6-40d9-bbff-656fdb66c67e.png?im_w=120" },
  { name: "dest-nakuru", url: "https://a0.muscache.com/im/pictures/airbnb-platform-assets/AirbnbPlatformAssets-hawaii-autosuggest-destination-icons-2/original/4f56182b-d556-45ec-95bb-067be0ba62fe.png?im_w=120" },
];

for (const item of iconUrls) {
  const res = await downloadFile(item.url, path.join(ICONS_DIR, item.name));
  assetMap.icons.push({ name: item.name, ...res });
  console.log("Icon:", item.name, "->", res.localPath, res.contentType, res.bytes);
}

// 3. Download all listing images across all 8 sections
const listingJobs = [];
deep.deep.sections.forEach((sec, sIdx) => {
  sec.cards.forEach((card, cIdx) => {
    if (!card.imgSrc) return;
    // Upgrade resolution from im_w=240/320 to im_w=720 for crisp rendering at all DPIs
    const hiResUrl = card.imgSrc.replace(/im_w=\d+/, "im_w=720");
    listingJobs.push({
      key: `s${sIdx}-c${cIdx}`,
      origUrl: card.imgSrc,
      hiResUrl,
    });
  });
});

console.log(`Downloading ${listingJobs.length} listing images...`);
const CONCURRENCY = 8;
let idx = 0;
async function worker() {
  while (idx < listingJobs.length) {
    const job = listingJobs[idx++];
    try {
      const res = await downloadFile(job.hiResUrl, path.join(LISTINGS_DIR, job.key));
      assetMap.listings[job.origUrl] = res;
    } catch {
      const res = await downloadFile(job.origUrl, path.join(LISTINGS_DIR, job.key));
      assetMap.listings[job.origUrl] = res;
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

fs.writeFileSync(path.join(RESEARCH, "asset-map.json"), JSON.stringify(assetMap, null, 2));
console.log(`Done! Downloaded ${Object.keys(assetMap.listings).length} listing images + ${assetMap.icons.length} icons + 1 font.`);
