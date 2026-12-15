export const INDORE_COORDS = { lat: 22.7196, lon: 75.8577 };

export const FALLBACK_LOCATIONS = [
  'Indore Railway Station',
  'Indore Airport (Devi Ahilyabai Holkar)',
  'Vijay Nagar, Indore',
  'Rajwada, Indore',
  'Sarafa Bazaar, Indore',
  'Palasia, Indore',
  'Bhawarkuan, Indore',
  'Rau, Indore',
  'Mhow, Indore',
  'Bypass Road, Indore',
  'AB Road, Indore',
  'MG Road, Indore',
  'Sudama Nagar, Indore',
  'Annapurna Road, Indore',
  'Khajrana, Indore',
  'Bengali Square, Indore',
  'LIG Colony, Indore',
  'Nipania, Indore',
  'Super Corridor, Indore',
  'Rajendra Nagar, Indore',
  'Scheme 78, Indore',
  'Sapna Sangeeta Road, Indore',
  'C21 Mall, Indore',
  'Treasure Island Mall, Indore',
  'IIT Indore, Simrol',
  'Pithampur, Indore',
  'Ujjain (via Indore)',
  'Dewas (via Indore)',
];

const DZIRE_CLASS_PRICING = {
  local: { baseFare: 180, perKm: 14 },
  outstation: { minimumFare: 1400, perKm: 14, driverAllowance: 220 },
  airport: { baseFare: 220, perKm: 15 },
};

export const CAB_CATALOG = [
  {
    key: 'wagonr',
    shortName: 'WagonR',
    name: 'WagonR',
    homeName: 'WagonR',
    category: 'Hatchback',
    homeVariant: 'Hatchback',
    rating: '4.6',
    homeRating: '4.8',
    transmission: 'Manual',
    seats: '4 Seats',
    bags: '2 Bags',
    fuel: 'CNG',
    circleImg: '/images/img_023.webp',
    listImg: '/images/img_030.webp',
    confirmImg: '/images/img_029.jpg',
    homeImg: '/images/img_042.jpg',
    startingPerKm: 13,
    defaultOrig: 2199,
    defaultPrice: 1799,
    defaultDisc: '18% OFF',
    defaultPricing: {
      local: { baseFare: 150, perKm: 13 },
      outstation: { minimumFare: 1200, perKm: 13, driverAllowance: 200 },
      airport: { baseFare: 200, perKm: 14 },
    },
  },
  {
    key: 'dzire',
    shortName: 'Dzire',
    name: 'Swift Dzire',
    homeName: 'Dzire',
    category: 'Sedan',
    homeVariant: 'Sedan',
    rating: '4.7',
    homeRating: '4.9',
    transmission: 'Manual',
    seats: '4 Seats',
    bags: '2 Bags',
    fuel: 'Petrol',
    circleImg: '/images/img_024.webp',
    listImg: '/images/img_032.webp',
    confirmImg: '/images/img_031.jpg',
    homeImg: '/images/img_044.jpg',
    startingPerKm: 14,
    defaultOrig: 2799,
    defaultPrice: 2299,
    defaultDisc: '18% OFF',
    defaultPricing: DZIRE_CLASS_PRICING,
  },
  {
    key: 'amaze',
    shortName: 'Amaze',
    name: 'Honda Amaze',
    homeName: 'Amaze',
    category: 'Sedan',
    homeVariant: 'Sedan',
    rating: '4.8',
    homeRating: '4.9',
    transmission: 'Manual',
    seats: '4 Seats',
    bags: '2 Bags',
    fuel: 'Petrol',
    circleImg: '/images/img_025.webp',
    listImg: '/images/img_034.webp',
    confirmImg: '/images/img_033.jpg',
    homeImg: '/images/img_041.jpg',
    startingPerKm: 14,
    defaultOrig: 2999,
    defaultPrice: 2499,
    defaultDisc: '17% OFF',
    defaultPricing: DZIRE_CLASS_PRICING,
  },
  {
    key: 'aura',
    shortName: 'Aura',
    name: 'Hyundai Aura',
    homeName: 'Aura',
    category: 'Sedan',
    homeVariant: 'Sedan',
    rating: '4.6',
    homeRating: '4.9',
    transmission: 'Manual',
    seats: '4 Seats',
    bags: '2 Bags',
    fuel: 'CNG',
    circleImg: '/images/img_026.webp',
    listImg: '/images/img_036.webp',
    confirmImg: '/images/img_035.jpg',
    homeImg: '/images/img_043.jpg',
    startingPerKm: 14,
    defaultOrig: 2899,
    defaultPrice: 2399,
    defaultDisc: '17% OFF',
    defaultPricing: DZIRE_CLASS_PRICING,
  },
  {
    key: 'ertiga',
    shortName: 'Ertiga',
    name: 'Maruti Ertiga',
    homeName: 'Ertiga',
    category: 'MPV',
    homeVariant: 'SUV',
    rating: '4.7',
    homeRating: '4.9',
    transmission: 'Manual',
    seats: '7 Seats',
    bags: '4 Bags',
    fuel: 'CNG',
    circleImg: '/images/img_027.webp',
    listImg: '/images/img_038.webp',
    confirmImg: '/images/img_037.jpg',
    homeImg: '/images/img_046.jpg',
    startingPerKm: 18,
    defaultOrig: 3599,
    defaultPrice: 2999,
    defaultDisc: '17% OFF',
    defaultPricing: {
      local: { baseFare: 250, perKm: 18 },
      outstation: { minimumFare: 1600, perKm: 18, driverAllowance: 250 },
      airport: { baseFare: 300, perKm: 19 },
    },
  },
  {
    key: 'crysta',
    shortName: 'Crysta',
    name: 'Innova Crysta',
    homeName: 'Innova',
    category: 'SUV',
    homeVariant: 'SUV',
    rating: '4.9',
    homeRating: '4.9',
    transmission: 'Automatic',
    seats: '7 Seats',
    bags: '4 Bags',
    fuel: 'Diesel',
    circleImg: '/images/img_028.webp',
    listImg: '/images/img_040.webp',
    confirmImg: '/images/img_039.jpg',
    homeImg: '/images/img_045.jpg',
    startingPerKm: 22,
    defaultOrig: 4599,
    defaultPrice: 3799,
    defaultDisc: '17% OFF',
    defaultPricing: {
      local: { baseFare: 350, perKm: 22 },
      outstation: { minimumFare: 2200, perKm: 22, driverAllowance: 300 },
      airport: { baseFare: 450, perKm: 23 },
    },
  },
];

// Homepage fleet cards preserve original visual card display order
export const HOME_FLEET_ORDER = ['amaze', 'wagonr', 'aura', 'dzire', 'crysta', 'ertiga'];

export const ADDONS = [
  {
    key: 'roof',
    title: 'Roof Carrier',
    price: 200,
    desc: 'Extra luggage space fitted on top of the cab',
  },
  {
    key: 'language',
    title: 'Driver Language',
    price: 150,
    desc: 'Get a driver who speaks your preferred language',
  },
  {
    key: 'vehicle',
    title: 'New Vehicle',
    price: 500,
    desc: 'Request a newer model for a smoother ride',
  },
];

export const ADDON_PRICES = Object.fromEntries(ADDONS.map((a) => [a.key, a.price]));

const searchCache = new Map();

export async function searchLocations(query) {
  if (searchCache.has(query)) return searchCache.get(query);
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lat=${INDORE_COORDS.lat}&lon=${INDORE_COORDS.lon}&limit=6&lang=en`;
  const res = await fetch(url, { method: 'GET', mode: 'cors', headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`search failed: ${res.status}`);
  const data = await res.json();
  const features = (data.features || []).filter((f) => {
    const p = f.properties || {};
    return !p.countrycode || p.countrycode === 'IN';
  });
  const results = features.map((f) => {
    const p = f.properties || {};
    const coords = (f.geometry && f.geometry.coordinates) || [];
    const primary = p.name || p.street || p.district || 'Unknown';
    const area = p.city || p.district || p.state || 'India';
    const label = primary.toLowerCase() === area.toLowerCase() ? primary : `${primary}, ${area}`;
    return { label, lat: coords[1], lon: coords[0] };
  });
  searchCache.set(query, results);
  return results;
}
