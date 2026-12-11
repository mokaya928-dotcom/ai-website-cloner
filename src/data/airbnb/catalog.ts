import type {
  FooterColumn,
  InspirationTab,
  NavCategory,
  SuggestedDestination,
} from "@/types/airbnb";

export const COMPACT_SEARCH_ICON = "/sites/airbnb/icons/nav-icon-4.webp";
export const HOST_FIGURINE_ICON = "/sites/airbnb/icons/host-figurine.webp";

export const NAV_CATEGORIES: NavCategory[] = [
  {
    "id": "all",
    "label": "All",
    "icon": "/sites/airbnb/icons/nav-icon-1.webp"
  },
  {
    "id": "homes",
    "label": "Homes",
    "icon": "/sites/airbnb/icons/nav-icon-0.webp",
    "activeIcon": "/sites/airbnb/icons/nav-icon-4.webp"
  },
  {
    "id": "hotels",
    "label": "Hotels",
    "icon": "/sites/airbnb/icons/orthographic-icon.webp"
  },
  {
    "id": "experiences",
    "label": "Experiences",
    "icon": "/sites/airbnb/icons/nav-icon-3.webp"
  },
  {
    "id": "services",
    "label": "Services",
    "icon": "/sites/airbnb/icons/nav-icon-2.webp"
  }
];

export const SUGGESTED_DESTINATIONS: SuggestedDestination[] = [
  {
    "id": "nearby",
    "name": "Nearby",
    "subtitle": "Find what's around you",
    "icon": "/sites/airbnb/icons/dest-nearby.webp",
    "query": ""
  },
  {
    "id": "los-angeles",
    "name": "Los Angeles, California",
    "subtitle": "For iconic beaches & Hollywood",
    "icon": "/sites/airbnb/icons/dest-nairobi.webp",
    "query": "Los Angeles"
  },
  {
    "id": "new-york",
    "name": "New York, New York",
    "subtitle": "For sights like Central Park",
    "icon": "/sites/airbnb/icons/dest-dar.webp",
    "query": "New York"
  },
  {
    "id": "miami-beach",
    "name": "Miami Beach, Florida",
    "subtitle": "For its seaside allure",
    "icon": "/sites/airbnb/icons/dest-mombasa.webp",
    "query": "Miami Beach"
  },
  {
    "id": "lake-tahoe",
    "name": "Lake Tahoe, California",
    "subtitle": "Known for its alpine lakes",
    "icon": "/sites/airbnb/icons/dest-nakuru.webp",
    "query": "Lake Tahoe"
  },
  {
    "id": "austin",
    "name": "Austin, Texas",
    "subtitle": "For live music & food",
    "icon": "/sites/airbnb/icons/dest-capetown.webp",
    "query": "Austin"
  },
  {
    "id": "aspen",
    "name": "Aspen, Colorado",
    "subtitle": "For mountain getaways",
    "icon": "/sites/airbnb/icons/dest-palmbeach.webp",
    "query": "Aspen"
  }
];

export const INSPIRATION_TABS: InspirationTab[] = [
  {
    "id": "popular",
    "label": "Popular",
    "items": [
      {
        "title": "Kauai",
        "subtitle": "Cottage rentals",
        "href": "https://www.airbnb.com/kauai-hi/stays/cottages"
      },
      {
        "title": "Whistler",
        "subtitle": "Monthly Rentals",
        "href": "https://www.airbnb.com/whistler-canada/stays/monthly"
      },
      {
        "title": "Charlotte",
        "subtitle": "Villa rentals",
        "href": "https://www.airbnb.com/charlotte-nc/stays/villas"
      },
      {
        "title": "Dallas",
        "subtitle": "Villa rentals",
        "href": "https://www.airbnb.com/dallas-tx/stays/villas"
      },
      {
        "title": "Galveston",
        "subtitle": "Monthly Rentals",
        "href": "https://www.airbnb.com/galveston-tx/stays/monthly"
      },
      {
        "title": "Daytona Beach",
        "subtitle": "Apartment rentals",
        "href": "https://www.airbnb.com/daytona-beach-fl/stays/apartments"
      },
      {
        "title": "Sacramento",
        "subtitle": "Monthly Rentals",
        "href": "https://www.airbnb.com/sacramento-ca/stays/monthly"
      },
      {
        "title": "Jersey City",
        "subtitle": "Condo rentals",
        "href": "https://www.airbnb.com/jersey-city-nj/stays/condos"
      },
      {
        "title": "Oahu",
        "subtitle": "Apartment rentals",
        "href": "https://www.airbnb.com/oahu-hi/stays/apartments"
      },
      {
        "title": "Washington",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/washington-dc/stays/houses"
      },
      {
        "title": "Athens",
        "subtitle": "Condo rentals",
        "href": "https://www.airbnb.com/athens-greece/stays/condos"
      },
      {
        "title": "Honolulu",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/honolulu-hi/stays/houses"
      },
      {
        "title": "Dubai",
        "subtitle": "Villa rentals",
        "href": "https://www.airbnb.com/dubai-united-arab-emirates/stays/villas"
      },
      {
        "title": "San Jose",
        "subtitle": "Condo rentals",
        "href": "https://www.airbnb.com/san-jose-ca/stays/condos"
      },
      {
        "title": "Savannah",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/savannah-ga/stays/houses"
      },
      {
        "title": "Manhattan",
        "subtitle": "Apartment rentals",
        "href": "https://www.airbnb.com/manhattan-new-york-ny/stays/apartments"
      },
      {
        "title": "Kansas City",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/kansas-city-mo/stays"
      },
      {
        "title": "San Diego",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/san-diego-ca/stays/houses"
      },
      {
        "title": "Richmond",
        "subtitle": "Apartment rentals",
        "href": "https://www.airbnb.com/richmond-va/stays/apartments"
      },
      {
        "title": "Memphis",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/memphis-tn/stays/houses"
      },
      {
        "title": "Wilmington",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/wilmington-nc/stays"
      },
      {
        "title": "Key West",
        "subtitle": "Condo rentals",
        "href": "https://www.airbnb.com/key-west-fl/stays/condos"
      },
      {
        "title": "Kyoto",
        "subtitle": "Condo rentals",
        "href": "https://www.airbnb.com/kyoto-japan/stays/condos"
      },
      {
        "title": "Charleston",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/charleston-sc/stays/houses"
      },
      {
        "title": "Destin",
        "subtitle": "Cottage rentals",
        "href": "https://www.airbnb.com/destin-fl/stays/cottages"
      },
      {
        "title": "Pittsburgh",
        "subtitle": "Monthly Rentals",
        "href": "https://www.airbnb.com/pittsburgh-pa/stays/monthly"
      },
      {
        "title": "St. Petersburg",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/st-petersburg-fl/stays/houses"
      },
      {
        "title": "Tokyo",
        "subtitle": "Apartment rentals",
        "href": "https://www.airbnb.com/tokyo-japan/stays/apartments"
      },
      {
        "title": "Cleveland",
        "subtitle": "Condo rentals",
        "href": "https://www.airbnb.com/cleveland-oh/stays/condos"
      },
      {
        "title": "Cincinnati",
        "subtitle": "Apartment rentals",
        "href": "https://www.airbnb.com/cincinnati-oh/stays/apartments"
      }
    ]
  },
  {
    "id": "arts-culture",
    "label": "Arts & culture",
    "items": [
      {
        "title": "Phoenix",
        "subtitle": "Villa rentals",
        "href": "https://www.airbnb.com/phoenix-az/stays/villas"
      },
      {
        "title": "Hot Springs",
        "subtitle": "Lakehouse rentals",
        "href": "https://www.airbnb.com/hot-springs-ar/stays/lake-houses"
      },
      {
        "title": "Los Angeles",
        "subtitle": "Beachfront rentals",
        "href": "https://www.airbnb.com/los-angeles-ca/stays/beachfront"
      },
      {
        "title": "San Diego",
        "subtitle": "Monthly Rentals",
        "href": "https://www.airbnb.com/san-diego-ca/stays/monthly"
      },
      {
        "title": "San Francisco",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/san-francisco-ca/stays"
      },
      {
        "title": "Barcelona",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/barcelona-spain/stays"
      },
      {
        "title": "Prague",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/prague-czech-republic/stays"
      },
      {
        "title": "Washington",
        "subtitle": "Pet-friendly rentals",
        "href": "https://www.airbnb.com/washington-dc/stays/pet-friendly"
      },
      {
        "title": "Keswick",
        "subtitle": "Cottage rentals",
        "href": "https://www.airbnb.com/keswick-united-kingdom/stays/cottages"
      },
      {
        "title": "London",
        "subtitle": "Villa rentals",
        "href": "https://www.airbnb.com/london-united-kingdom/stays/villas"
      },
      {
        "title": "Scarborough",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/scarborough-united-kingdom/stays"
      },
      {
        "title": "Sherwood Forest",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/sherwood-forest-united-kingdom/stays/cabins"
      },
      {
        "title": "York",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/york-united-kingdom/stays/houses"
      },
      {
        "title": "Paris",
        "subtitle": "Apartment rentals",
        "href": "https://www.airbnb.com/paris-france/stays/apartments"
      },
      {
        "title": "Rhodes",
        "subtitle": "Cottage rentals",
        "href": "https://www.airbnb.com/rhodes-greece/stays/cottages"
      },
      {
        "title": "Nashville",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/nashville-tn/stays"
      },
      {
        "title": "Dublin",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/dublin-ireland/stays/houses"
      },
      {
        "title": "Florence",
        "subtitle": "Apartment rentals",
        "href": "https://www.airbnb.com/florence-italy/stays/apartments"
      },
      {
        "title": "Venice",
        "subtitle": "Apartment rentals",
        "href": "https://www.airbnb.com/venice-italy/stays/apartments"
      },
      {
        "title": "Lisbon",
        "subtitle": "Condo rentals",
        "href": "https://www.airbnb.com/lisbon-portugal/stays/condos"
      }
    ]
  },
  {
    "id": "beach",
    "label": "Beach",
    "items": [
      {
        "title": "Dauphin Island",
        "subtitle": "Beach house rentals",
        "href": "https://www.airbnb.com/dauphin-island-al/stays/beach-houses"
      },
      {
        "title": "Fort Morgan",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/fort-morgan-al/stays"
      },
      {
        "title": "Gulf Shores",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/gulf-shores-al/stays"
      },
      {
        "title": "Bruny Island",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/bruny-island-australia/stays"
      },
      {
        "title": "Crescent Head",
        "subtitle": "Beach house rentals",
        "href": "https://www.airbnb.com/crescent-head-australia/stays/beach-houses"
      },
      {
        "title": "Gerringong",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/gerringong-australia/stays"
      },
      {
        "title": "Hamilton Island",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/hamilton-island-australia/stays/houses"
      },
      {
        "title": "Lancelin",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/lancelin-australia/stays"
      },
      {
        "title": "Melbourne Beach",
        "subtitle": "Beachfront rentals",
        "href": "https://www.airbnb.com/melbourne-beach-fl/stays/beachfront"
      },
      {
        "title": "Moonta Bay",
        "subtitle": "Beachfront rentals",
        "href": "https://www.airbnb.com/moonta-bay-australia/stays/beachfront"
      },
      {
        "title": "Ocean Grove",
        "subtitle": "Pet-friendly rentals",
        "href": "https://www.airbnb.com/ocean-grove-australia/stays/pet-friendly"
      },
      {
        "title": "Majorca",
        "subtitle": "Bungalow rentals",
        "href": "https://www.airbnb.com/majorca-spain/stays/bungalows"
      },
      {
        "title": "Big Sur",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/big-sur-ca/stays/cabins"
      },
      {
        "title": "Bodega Bay",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/bodega-bay-ca/stays"
      },
      {
        "title": "Cambria",
        "subtitle": "Beachfront rentals",
        "href": "https://www.airbnb.com/cambria-ca/stays/beachfront"
      },
      {
        "title": "Cayucos",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/cayucos-ca/stays"
      },
      {
        "title": "Huntington Beach",
        "subtitle": "Condo rentals",
        "href": "https://www.airbnb.com/huntington-beach-ca/stays/condos"
      },
      {
        "title": "La Jolla Shores",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/la-jolla-ca/stays"
      }
    ]
  },
  {
    "id": "mountains",
    "label": "Mountains",
    "items": [
      {
        "title": "Mentone",
        "subtitle": "Cottage rentals",
        "href": "https://www.airbnb.com/mentone-al/stays/cottages"
      },
      {
        "title": "Sedona",
        "subtitle": "Villa rentals",
        "href": "https://www.airbnb.com/sedona-az/stays/villas"
      },
      {
        "title": "Helen",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/helen-ga/stays/cabins"
      },
      {
        "title": "Pine Mountain",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/pine-mountain-ga/stays"
      },
      {
        "title": "Stone Mountain",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/stone-mountain-ga/stays/cabins"
      },
      {
        "title": "Island Park",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/island-park-id/stays/houses"
      },
      {
        "title": "Blue Mountains",
        "subtitle": "Chalet rentals",
        "href": "https://www.airbnb.com/blue-mountains-australia/stays/chalets"
      },
      {
        "title": "Asheville",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/asheville-nc/stays/cabins"
      },
      {
        "title": "Blowing Rock",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/blowing-rock-nc/stays/cabins"
      },
      {
        "title": "Boone",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/boone-nc/stays"
      },
      {
        "title": "Hochatown",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/hochatown-ok/stays"
      },
      {
        "title": "Pigeon Forge",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/pigeon-forge-tn/stays"
      },
      {
        "title": "Townsend",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/townsend-tn/stays"
      },
      {
        "title": "Wears Valley",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/wears-valley-tn/stays"
      },
      {
        "title": "Cabins",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/stays/cabins"
      },
      {
        "title": "Aspen",
        "subtitle": "Chalet rentals",
        "href": "https://www.airbnb.com/aspen-co/stays/chalets"
      },
      {
        "title": "Breckenridge",
        "subtitle": "Ski-in/ski-out",
        "href": "https://www.airbnb.com/breckenridge-co/stays"
      },
      {
        "title": "Lake Tahoe",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/lake-tahoe-ca/stays/cabins"
      }
    ]
  },
  {
    "id": "outdoors",
    "label": "Outdoors",
    "items": [
      {
        "title": "Lake Martin",
        "subtitle": "Pet-friendly rentals",
        "href": "https://www.airbnb.com/lake-martin-al/stays/pet-friendly"
      },
      {
        "title": "Banff",
        "subtitle": "Chalet rentals",
        "href": "https://www.airbnb.com/banff-canada/stays/chalets"
      },
      {
        "title": "Nerja",
        "subtitle": "House rentals",
        "href": "https://www.airbnb.com/nerja-spain/stays/houses"
      },
      {
        "title": "Greer",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/greer-az/stays/cabins"
      },
      {
        "title": "Lake Havasu City",
        "subtitle": "Condo rentals",
        "href": "https://www.airbnb.com/lake-havasu-city-az/stays/condos"
      },
      {
        "title": "Lake Powell",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/lake-powell-ut/stays"
      },
      {
        "title": "North Rim",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/north-rim-az/stays"
      },
      {
        "title": "Payson",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/payson-az/stays"
      },
      {
        "title": "Pinetop-Lakeside",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/pinetop-lakeside-az/stays/cabins"
      },
      {
        "title": "Red Rock",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/red-rock-az/stays/cabins"
      },
      {
        "title": "Dinner Plain",
        "subtitle": "Pet-friendly rentals",
        "href": "https://www.airbnb.com/dinner-plain-australia/stays/pet-friendly"
      },
      {
        "title": "Streaky Bay",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/streaky-bay-australia/stays"
      },
      {
        "title": "Emerald Lake",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/emerald-lake-canada/stays/cabins"
      },
      {
        "title": "Vancouver Island",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/vancouver-island-canada/stays/cabins"
      },
      {
        "title": "Victoria",
        "subtitle": "Beachfront rentals",
        "href": "https://www.airbnb.com/victoria-canada/stays/beachfront"
      },
      {
        "title": "Idyllwild-Pine Cove",
        "subtitle": "Cabin rentals",
        "href": "https://www.airbnb.com/idyllwild-pine-cove-ca/stays/cabins"
      },
      {
        "title": "Mammoth Lakes",
        "subtitle": "Vacation rentals",
        "href": "https://www.airbnb.com/mammoth-lakes-ca/stays"
      },
      {
        "title": "Palm Desert",
        "subtitle": "Villa rentals",
        "href": "https://www.airbnb.com/palm-desert-ca/stays/villas"
      }
    ]
  },
  {
    "id": "things-to-do",
    "label": "Things to do",
    "items": [
      {
        "title": "London",
        "subtitle": "England",
        "href": "https://www.airbnb.com/s/London--United-Kingdom/experiences"
      },
      {
        "title": "Paris",
        "subtitle": "Île-de-France",
        "href": "https://www.airbnb.com/s/Paris--France/experiences"
      },
      {
        "title": "New York",
        "subtitle": "New York",
        "href": "https://www.airbnb.com/s/New-York--NY/experiences"
      },
      {
        "title": "Barcelona",
        "subtitle": "Catalonia",
        "href": "https://www.airbnb.com/s/Barcelona--Spain/experiences"
      },
      {
        "title": "Istanbul",
        "subtitle": "Istanbul",
        "href": "https://www.airbnb.com/s/Istanbul--Turkey/experiences"
      },
      {
        "title": "Bali",
        "subtitle": "Indonesia",
        "href": "https://www.airbnb.com/s/Bali--Indonesia/experiences"
      },
      {
        "title": "Amsterdam",
        "subtitle": "North Holland",
        "href": "https://www.airbnb.com/s/Amsterdam--Netherlands/experiences"
      },
      {
        "title": "Miami",
        "subtitle": "Florida",
        "href": "https://www.airbnb.com/s/Miami--FL/experiences"
      },
      {
        "title": "Madrid",
        "subtitle": "Community of Madrid",
        "href": "https://www.airbnb.com/s/Madrid--Spain/experiences"
      },
      {
        "title": "Los Angeles",
        "subtitle": "California",
        "href": "https://www.airbnb.com/s/Los-Angeles--CA/experiences"
      },
      {
        "title": "Rome",
        "subtitle": "Lazio",
        "href": "https://www.airbnb.com/s/Rome--Italy/experiences"
      },
      {
        "title": "Lisbon",
        "subtitle": "Lisbon",
        "href": "https://www.airbnb.com/s/Lisbon--Portugal/experiences"
      },
      {
        "title": "Tokyo",
        "subtitle": "Tokyo",
        "href": "https://www.airbnb.com/s/Tokyo--Japan/experiences"
      },
      {
        "title": "Vienna",
        "subtitle": "Vienna",
        "href": "https://www.airbnb.com/s/Vienna--Austria/experiences"
      },
      {
        "title": "Athens",
        "subtitle": "Greece",
        "href": "https://www.airbnb.com/s/Athens--Greece/experiences"
      },
      {
        "title": "Prague",
        "subtitle": "Czechia",
        "href": "https://www.airbnb.com/s/Prague--Czechia/experiences"
      },
      {
        "title": "Orlando",
        "subtitle": "Florida",
        "href": "https://www.airbnb.com/s/Orlando--FL/experiences"
      },
      {
        "title": "Cancún",
        "subtitle": "Quintana Roo",
        "href": "https://www.airbnb.com/s/Cancun--Mexico/experiences"
      }
    ]
  },
  {
    "id": "travel-tips",
    "label": "Travel tips & inspiration",
    "items": [
      {
        "title": "Family travel hub",
        "subtitle": "Tips and inspiration",
        "href": "https://www.airbnb.com/e/family-travel"
      },
      {
        "title": "Family budget travel",
        "subtitle": "Get there for less",
        "href": "https://www.airbnb.com/e/family-budget-travel"
      },
      {
        "title": "Vacation ideas for any budget",
        "subtitle": "Make it special without making it spendy",
        "href": "https://www.airbnb.com/e/vacation-ideas"
      },
      {
        "title": "Travel Europe on a budget",
        "subtitle": "How to take the kids to Europe for less",
        "href": "https://www.airbnb.com/e/europe-budget"
      },
      {
        "title": "Outdoor adventure",
        "subtitle": "Explore nature with the family",
        "href": "https://www.airbnb.com/e/outdoor-adventure"
      },
      {
        "title": "Bucket list national parks",
        "subtitle": "Must-see parks for family travel",
        "href": "https://www.airbnb.com/e/national-parks"
      },
      {
        "title": "Kid-friendly state parks",
        "subtitle": "Check out these family-friendly hikes",
        "href": "https://www.airbnb.com/e/state-parks"
      }
    ]
  },
  {
    "id": "airbnb-friendly",
    "label": "Airbnb-friendly apartments",
    "items": [
      {
        "title": "Atlanta Metro",
        "subtitle": "Georgia",
        "href": "https://www.airbnb.com/airbnb-friendly/atlanta"
      },
      {
        "title": "Augusta",
        "subtitle": "Georgia",
        "href": "https://www.airbnb.com/airbnb-friendly/augusta"
      },
      {
        "title": "Austin Metro",
        "subtitle": "Texas",
        "href": "https://www.airbnb.com/airbnb-friendly/austin"
      },
      {
        "title": "Baton Rouge",
        "subtitle": "Louisiana",
        "href": "https://www.airbnb.com/airbnb-friendly/baton-rouge"
      },
      {
        "title": "Birmingham",
        "subtitle": "Alabama",
        "href": "https://www.airbnb.com/airbnb-friendly/birmingham"
      },
      {
        "title": "Boise",
        "subtitle": "Idaho",
        "href": "https://www.airbnb.com/airbnb-friendly/boise"
      },
      {
        "title": "Boston Metro",
        "subtitle": "Massachusetts",
        "href": "https://www.airbnb.com/airbnb-friendly/boston"
      },
      {
        "title": "Boulder",
        "subtitle": "Colorado",
        "href": "https://www.airbnb.com/airbnb-friendly/boulder"
      },
      {
        "title": "Charlotte",
        "subtitle": "North Carolina",
        "href": "https://www.airbnb.com/airbnb-friendly/charlotte"
      },
      {
        "title": "Chicago Metro",
        "subtitle": "Illinois",
        "href": "https://www.airbnb.com/airbnb-friendly/chicago"
      },
      {
        "title": "Cincinnati",
        "subtitle": "Ohio",
        "href": "https://www.airbnb.com/airbnb-friendly/cincinnati"
      },
      {
        "title": "Columbus",
        "subtitle": "Ohio",
        "href": "https://www.airbnb.com/airbnb-friendly/columbus"
      },
      {
        "title": "Dallas",
        "subtitle": "Texas",
        "href": "https://www.airbnb.com/airbnb-friendly/dallas"
      },
      {
        "title": "Denver",
        "subtitle": "Colorado",
        "href": "https://www.airbnb.com/airbnb-friendly/denver"
      },
      {
        "title": "Gainesville",
        "subtitle": "Florida",
        "href": "https://www.airbnb.com/airbnb-friendly/gainesville"
      },
      {
        "title": "Houston Metro",
        "subtitle": "Texas",
        "href": "https://www.airbnb.com/airbnb-friendly/houston"
      },
      {
        "title": "Indianapolis",
        "subtitle": "Indiana",
        "href": "https://www.airbnb.com/airbnb-friendly/indianapolis"
      },
      {
        "title": "Jacksonville",
        "subtitle": "Florida",
        "href": "https://www.airbnb.com/airbnb-friendly/jacksonville"
      }
    ]
  }
];

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    "heading": "Support",
    "links": [
      {
        "label": "Help Center",
        "href": "https://www.airbnb.com/help/home?from=footer"
      },
      {
        "label": "Get help with a safety issue",
        "href": "https://www.airbnb.com/help/contact-us?entry=DESKTOP_FOOTER_SAFETY"
      },
      {
        "label": "AirCover",
        "href": "https://www.airbnb.com/help/article/3218"
      },
      {
        "label": "Travel insurance",
        "href": "https://www.airbnb.com/travelinsurance"
      },
      {
        "label": "Anti-discrimination",
        "href": "https://www.airbnb.com/against-discrimination"
      },
      {
        "label": "Disability support",
        "href": "https://www.airbnb.com/accessibility"
      },
      {
        "label": "Cancellation options",
        "href": "https://www.airbnb.com/help/article/2701/extenuating-circumstances-policy-and-the-coronavirus-covid19"
      },
      {
        "label": "Report neighborhood concern",
        "href": "https://www.airbnb.com/neighbors"
      }
    ]
  },
  {
    "heading": "Hosting",
    "links": [
      {
        "label": "Airbnb your home",
        "href": "https://www.airbnb.com/host/homes?from_footer=1"
      },
      {
        "label": "Airbnb your hotel",
        "href": "https://www.airbnb.com/e/host-hotels"
      },
      {
        "label": "Airbnb your experience",
        "href": "https://www.airbnb.com/host/experiences"
      },
      {
        "label": "Airbnb your service",
        "href": "https://www.airbnb.com/host/services"
      },
      {
        "label": "AirCover for Hosts",
        "href": "https://www.airbnb.com/aircover-for-hosts"
      },
      {
        "label": "Earnings Protection",
        "href": "https://www.airbnb.com/earnings-protection-insurance"
      },
      {
        "label": "Hosting resources",
        "href": "https://www.airbnb.com/resources"
      },
      {
        "label": "Community Center",
        "href": "https://community.withairbnb.com/t5/Community-Center/ct-p/community-center"
      },
      {
        "label": "Hosting responsibly",
        "href": "https://www.airbnb.com/help/responsible-hosting"
      },
      {
        "label": "Airbnb-friendly apartments",
        "href": "https://www.airbnb.com/airbnb-friendly"
      },
      {
        "label": "Join a free hosting class",
        "href": "https://www.airbnb.com/e/intro-to-hosting"
      },
      {
        "label": "Find a co‑host",
        "href": "https://www.airbnb.com/host/co-hosts"
      },
      {
        "label": "Refer a host",
        "href": "https://www.airbnb.com/refer"
      }
    ]
  },
  {
    "heading": "Airbnb",
    "links": [
      {
        "label": "2026 Summer Release",
        "href": "https://www.airbnb.com/release"
      },
      {
        "label": "Newsroom",
        "href": "https://www.airbnb.com/press/news"
      },
      {
        "label": "Careers",
        "href": "https://www.airbnb.com/careers"
      },
      {
        "label": "Investors",
        "href": "https://investors.airbnb.com"
      },
      {
        "label": "Gift cards",
        "href": "https://www.airbnb.com/giftcards"
      },
      {
        "label": "Refer a friend to try experiences",
        "href": "https://www.airbnb.com/invite/experiences"
      },
      {
        "label": "Refer a friend to try services",
        "href": "https://www.airbnb.com/invite/services"
      },
      {
        "label": "Airbnb.org emergency stays",
        "href": "https://www.airbnb.org?locale=en"
      }
    ]
  }
];
