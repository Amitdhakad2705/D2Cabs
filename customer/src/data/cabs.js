import { api } from '../services/api';

export const INDORE_COORDS = { lat: 22.7196, lon: 75.8577 };

export const FALLBACK_LOCATIONS = [
  { label: 'Indore Railway Station', lat: 22.7169, lon: 75.8681 },
  { label: 'Indore Airport (Devi Ahilyabai Holkar)', lat: 22.7218, lon: 75.8011 },
  { label: 'Vijay Nagar, Indore', lat: 22.6945, lon: 75.8545 },
  { label: 'Rajwada, Indore', lat: 22.7183, lon: 75.8553 },
  { label: 'Sarafa Bazaar, Indore', lat: 22.7185, lon: 75.8519 },
  { label: 'Palasia, Indore', lat: 22.7268, lon: 75.8799 },
  { label: 'Bhawarkuan, Indore', lat: 22.6912, lon: 75.8672 },
  { label: 'Rau, Indore', lat: 22.6333, lon: 75.8145 },
  { label: 'Mhow, Indore', lat: 22.548, lon: 75.7565 },
  { label: 'Bypass Road, Indore', lat: 22.7004, lon: 75.9265 },
  { label: 'AB Road, Indore', lat: 22.7092, lon: 75.8793 },
  { label: 'MG Road, Indore', lat: 22.7196, lon: 75.8577 },
  { label: 'Sudama Nagar, Indore', lat: 22.6946, lon: 75.8335 },
  { label: 'Annapurna Road, Indore', lat: 22.6816, lon: 75.8348 },
  { label: 'Khajrana, Indore', lat: 22.7329, lon: 75.9058 },
  { label: 'Bengali Square, Indore', lat: 22.7367, lon: 75.9118 },
  { label: 'LIG Colony, Indore', lat: 22.7326, lon: 75.8856 },
  { label: 'Nipania, Indore', lat: 22.7582, lon: 75.93 },
  { label: 'Super Corridor, Indore', lat: 22.7525, lon: 75.8127 },
  { label: 'Rajendra Nagar, Indore', lat: 22.6653, lon: 75.8236 },
  { label: 'Scheme 78, Indore', lat: 22.7775, lon: 75.895 },
  { label: 'Sapna Sangeeta Road, Indore', lat: 22.7027, lon: 75.8716 },
  { label: 'C21 Mall, Indore', lat: 22.7441, lon: 75.8938 },
  { label: 'Treasure Island Mall, Indore', lat: 22.7211, lon: 75.8786 },
  { label: 'IIT Indore, Simrol', lat: 22.5296, lon: 75.9125 },
  { label: 'Pithampur, Indore', lat: 22.602, lon: 75.6965 },
  { label: 'Ujjain (via Indore)', lat: 23.1782, lon: 75.783 },
  { label: 'Dewas (via Indore)', lat: 22.972, lon: 76.0482 },
  { label: 'Bhopal, Madhya Pradesh', lat: 23.2599, lon: 77.4126 },
  { label: 'Omkareshwar, Madhya Pradesh', lat: 22.2455, lon: 76.1511 },
];

export const POPULAR_ROUTES = [
  {
    id: 'indore-ujjain',
    label: 'Indore → Ujjain',
    serviceTab: 'outstation',
    approxKm: 58,
    approxTime: '~1 hr',
    estFrom: 1460,
    from: { label: 'Indore Railway Station', lat: 22.7169, lon: 75.8681 },
    to: { label: 'Ujjain (via Indore)', lat: 23.1782, lon: 75.783 },
  },
  {
    id: 'indore-bhopal',
    label: 'Indore → Bhopal',
    serviceTab: 'outstation',
    approxKm: 192,
    approxTime: '~3.5 hrs',
    estFrom: 2690,
    from: { label: 'Indore Railway Station', lat: 22.7169, lon: 75.8681 },
    to: { label: 'Bhopal, Madhya Pradesh', lat: 23.2599, lon: 77.4126 },
  },
  {
    id: 'indore-airport',
    label: 'Indore → Airport',
    serviceTab: 'airport',
    approxKm: 14,
    approxTime: '~30 mins',
    estFrom: 390,
    from: { label: 'Vijay Nagar, Indore', lat: 22.6945, lon: 75.8545 },
    to: { label: 'Indore Airport (Devi Ahilyabai Holkar)', lat: 22.7218, lon: 75.8011 },
  },
  {
    id: 'indore-omkareshwar',
    label: 'Indore → Omkareshwar',
    serviceTab: 'outstation',
    approxKm: 78,
    approxTime: '~2 hrs',
    estFrom: 1590,
    from: { label: 'Indore Railway Station', lat: 22.7169, lon: 75.8681 },
    to: { label: 'Omkareshwar, Madhya Pradesh', lat: 22.2455, lon: 76.1511 },
  },
];

export function estimateRouteQuick(fromLoc, toLoc, isRound = false) {
  if (!Number.isFinite(fromLoc?.lat) || !Number.isFinite(fromLoc?.lon) || !Number.isFinite(toLoc?.lat) || !Number.isFinite(toLoc?.lon)) {
    return null;
  }
  const matched = POPULAR_ROUTES.find(
    (r) => r.from.label === fromLoc.label && r.to.label === toLoc.label
  );
  if (matched && !isRound) {
    return { km: matched.approxKm, timeText: matched.approxTime, estFrom: matched.estFrom };
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(toLoc.lat - fromLoc.lat);
  const dLon = toRad(toLoc.lon - fromLoc.lon);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(fromLoc.lat)) * Math.cos(toRad(toLoc.lat)) * Math.sin(dLon / 2) ** 2;
  const straightKm = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const roadKm = Math.max(5, Math.round(straightKm * 1.25));
  const estMins = Math.max(15, Math.round((roadKm / 48) * 60));
  const hrs = Math.floor(estMins / 60);
  const mins = estMins % 60;
  const timeText = hrs > 0 ? `~${hrs}h ${mins}m` : `~${mins} mins`;
  const mult = isRound ? 2 : 1;
  const estFrom = Math.max(390, Math.round((roadKm * 13 * mult + 200) / 10) * 10);
  return { km: roadKm * mult, timeText, estFrom };
}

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
    bestFor: 'City & Budget',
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
    bestFor: 'Most Booked Sedan',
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
    bestFor: 'Smooth Highway',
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
    bestFor: 'Comfort Sedan',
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
    bestFor: 'Family Trips',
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
    bestFor: 'Premium & Group',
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

/**
 * Merges live MongoDB Cab records (controlled from Admin Console) with local catalog defaults.
 * Admin changes to image, name, category, seats, luggage, fuel, transmission, ac, bestFor,
 * rating, sortOrder, active status, and pricing all reflect live on Customer pages.
 */
export function normalizeBackendCabs(dbCabs) {
  if (!Array.isArray(dbCabs) || !dbCabs.length) return [];
  const catalogByKey = Object.fromEntries(CAB_CATALOG.map((c) => [c.key, c]));
  return dbCabs.map((c) => {
    const cat = catalogByKey[c.key];
    const unifiedImg = c.image || cat?.confirmImg || cat?.homeImg || '/images/img_031.jpg';
    const minOut = Number(c.pricing?.outstation?.minimumFare) || cat?.defaultPrice || 1500;
    const perKm = Number(c.pricing?.local?.perKm ?? c.pricing?.outstation?.perKm) || cat?.startingPerKm || 14;
    const seatsNum = Number(c.seats);
    const seatsLabel = Number.isFinite(seatsNum) && seatsNum > 0 ? `${seatsNum} Seats` : cat?.seats || '4 Seats';
    return {
      ...(cat || {}),
      _id: c._id,
      key: c.key,
      shortName: cat?.shortName || c.name,
      name: c.name || cat?.name || c.key,
      homeName: c.name || cat?.homeName || c.key,
      category: c.category || cat?.category || 'Sedan',
      homeVariant: c.category || cat?.homeVariant || 'Sedan',
      bestFor: c.bestFor !== undefined && c.bestFor !== '' ? c.bestFor : cat?.bestFor || '',
      rating: c.rating || cat?.rating || '4.8',
      homeRating: c.rating || cat?.homeRating || '4.8',
      transmission: c.transmission || cat?.transmission || 'Manual',
      seats: seatsLabel,
      bags: c.luggage || cat?.bags || '2 Bags',
      fuel: c.fuel || cat?.fuel || 'Petrol',
      ac: c.ac !== false,
      circleImg: unifiedImg,
      listImg: unifiedImg,
      confirmImg: unifiedImg,
      homeImg: unifiedImg,
      startingPerKm: perKm,
      defaultPrice: minOut,
      defaultOrig: Math.round(minOut * 1.22),
      defaultDisc: cat?.defaultDisc || '18% OFF',
      defaultPricing: c.pricing || cat?.defaultPricing,
      sortOrder: Number.isFinite(Number(c.sortOrder)) ? Number(c.sortOrder) : 99,
    };
  });
}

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

export function matchFallbackLocations(query, limit = 6) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  return FALLBACK_LOCATIONS.filter((loc) => loc.label.toLowerCase().includes(q)).slice(0, limit);
}

export async function searchLocations(query) {
  const clean = String(query || '').trim();
  if (clean.length < 2) return [];
  const cacheKey = clean.toLowerCase();
  if (searchCache.has(cacheKey)) return searchCache.get(cacheKey);

  try {
    const data = await api.get(`/locations/search?q=${encodeURIComponent(clean)}`);
    const live = Array.isArray(data?.results)
      ? data.results.filter((r) => r?.label && Number.isFinite(r.lat) && Number.isFinite(r.lon))
      : [];
    if (live.length) {
      searchCache.set(cacheKey, live);
      return live;
    }
  } catch {
    // Fall back to curated local locations below.
  }

  return matchFallbackLocations(clean);
}

/**
 * Resolves a typed location string into { label, lat, lon } when the user submits
 * without clicking a dropdown suggestion.
 */
export async function resolveLocationText(query) {
  const clean = String(query || '').trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();
  const exact = FALLBACK_LOCATIONS.find((loc) => loc.label.toLowerCase() === lower);
  if (exact) return exact;

  const live = await searchLocations(clean);
  if (live.length) return live[0];

  const partial = matchFallbackLocations(clean, 1)[0];
  return partial || null;
}
