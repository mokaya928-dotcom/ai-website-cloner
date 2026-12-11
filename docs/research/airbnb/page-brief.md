# Airbnb Homepage Clone — Page Brief

## Source & Route Map
| Source URL | Local Route | Status |
| --- | --- | --- |
| `https://www.airbnb.com/` | `/` ([src/app/page.tsx](file:///C:/Users/MY%20PC/Documents/ai-website-cloner/src/app/page.tsx)) | Cloned (in-scope) |
| Out-of-scope links (`/rooms/*`, `/s/*`, `/help/*`, `/host/*`, `/terms`, `/privacy`, social links) | Point directly to `https://www.airbnb.com/...` (external) | Disclosed outbound |

## Visual & Layout Specifications
- **Font Family**: `"Airbnb Cereal VF"`, variable woff2 downloaded directly from Airbnb CDN (`public/sites/airbnb/fonts/AirbnbCerealVF.woff2`, weights `100..900`).
- **Colors**:
  - Brand coral/pink: `#FF385C` (hover `#E00B41` / `#D90B38`)
  - Primary text: `#222222`
  - Secondary text: `#6A6A6A` / `#6C6C6C`
  - Muted dot separator: `#C1C1C1`
  - Header background (top): `linear-gradient(180deg, #FFFFFF 39.9%, #F8F8F8 100%)` with `1px solid #EBEBEB` bottom border
  - Footer background: `#F7F7F7`
  - Hairline borders: `#EBEBEB`, `#DDDDDD`
- **Breakpoints & Grid Rules**:
  - Wide (`1920px`): fluid full-width container with `48px` horizontal padding, **7 cards** visible per carousel row (`12px` gap).
  - Desktop (`1440px`): `48px` horizontal padding, **7 cards** visible (`180px × 171px` image, `20/19` aspect ratio, `12px` gap).
  - Tablet (`1024px`): `32px` horizontal padding, nav tabs stack vertically (icon above label), `"Become a host"` hidden, **5 cards** visible per row.
  - Mobile (`390px`): dismissible `"Get the app"` top banner, sticky `"Start your search"` pill, horizontal tactile 3D category pill bar, **2.15 cards** horizontal scroll per row, fixed bottom navigation (`Explore`, `Wishlists`, `Log in`).
- **Scroll Behavior**:
  - Desktop/Tablet header (`200px` expanded) collapses on scroll (`scrollY > 24`) into a compact sticky `80px` single-row bar with centered compact search pill (`Anywhere | Anytime | Add guests`).
- **Sections (8 carousels + Footer)**:
  1. Places to stay in Thika (8 listings + See all)
  2. Homes in Palm Beach (8 listings + See all)
  3. Check out homes in Malindi (8 listings + See all)
  4. Popular homes in Nairobi (8 listings + See all)
  5. Stay in Dar es Salaam (8 listings + See all)
  6. Popular homes in Johannesburg (8 listings + See all)
  7. Stay in Sandton (7 listings + See all)
  8. Weekend getaways near you (8 listings + See all)
  9. Footer: Inspiration for future getaways (8 tabs, 6-col grid + Show more), Support / Hosting / Airbnb 3-col links, legal + language/currency + social bar.

## Assets
All assets downloaded and verified locally under `public/sites/airbnb/`:
- `fonts/AirbnbCerealVF.woff2` (67.8 KB)
- `icons/*.webp` (14 official Airbnb 3D nav icons, host figurine, and destination autosuggest icons)
- `listings/s*-c*.jpg` / `.webp` (62 crisp `im_w=720` listing photos)
- Inline extracted SVGs in `src/components/sites/airbnb/icons.tsx`
