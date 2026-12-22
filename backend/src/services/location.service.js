const INDORE_COORDS = { lat: 22.7196, lon: 75.8577 };
const CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const locationCache = new Map();

function getCached(key) {
  const entry = locationCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    locationCache.delete(key);
    return null;
  }
  return entry.results;
}

function setCached(key, results) {
  if (locationCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = locationCache.keys().next().value;
    if (oldest !== undefined) locationCache.delete(oldest);
  }
  locationCache.set(key, { results, expiresAt: Date.now() + CACHE_TTL_MS });
}

function dedupeResults(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item?.label || !Number.isFinite(item.lat) || !Number.isFinite(item.lon)) continue;
    const key = item.label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= 6) break;
  }
  return out;
}

async function searchArcGis(query) {
  const url =
    `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates` +
    `?SingleLine=${encodeURIComponent(query)}&location=${INDORE_COORDS.lon},${INDORE_COORDS.lat}&countryCode=IND&maxLocations=6&f=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`ArcGIS failed: ${res.status}`);
  const data = await res.json();
  return dedupeResults(
    (data.candidates || []).map((c) => ({
      label: String(c.address || '').trim(),
      lat: Number(c.location?.y),
      lon: Number(c.location?.x),
    }))
  );
}

async function searchNominatim(query) {
  const url =
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}` +
    `&format=jsonv2&addressdetails=1&countrycodes=in&limit=6`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'D2Cabs/1.0', 'Accept-Language': 'en', Accept: 'application/json' },
    signal: AbortSignal.timeout(4500),
  });
  if (!res.ok) throw new Error(`Nominatim failed: ${res.status}`);
  const data = await res.json();
  return dedupeResults(
    (Array.isArray(data) ? data : []).map((item) => {
      const a = item.address || {};
      const primary =
        item.name ||
        a.suburb ||
        a.neighbourhood ||
        a.road ||
        a.city ||
        a.town ||
        a.village ||
        String(item.display_name || '').split(',')[0];
      const area = a.city || a.town || a.state_district || a.state || 'India';
      const label =
        primary && area && primary.toLowerCase() === area.toLowerCase()
          ? a.state && a.state.toLowerCase() !== primary.toLowerCase()
            ? `${primary}, ${a.state}`
            : primary
          : `${primary}, ${area}`;
      return { label, lat: Number(item.lat), lon: Number(item.lon) };
    })
  );
}

async function searchPhoton(query) {
  const url =
    `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}` +
    `&lat=${INDORE_COORDS.lat}&lon=${INDORE_COORDS.lon}&limit=6&lang=en`;
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(3500) });
  if (!res.ok) throw new Error(`Photon failed: ${res.status}`);
  const data = await res.json();
  const features = (data.features || []).filter((f) => {
    const p = f.properties || {};
    return !p.countrycode || p.countrycode === 'IN';
  });
  return dedupeResults(
    features.map((f) => {
      const p = f.properties || {};
      const coords = (f.geometry && f.geometry.coordinates) || [];
      const primary = p.name || p.street || p.district || 'Unknown';
      const area = p.city || p.district || p.state || 'India';
      const label = primary.toLowerCase() === area.toLowerCase() ? primary : `${primary}, ${area}`;
      return { label, lat: Number(coords[1]), lon: Number(coords[0]) };
    })
  );
}

async function runProvider(provider, query) {
  const results = await provider(query);
  if (!results.length) throw new Error('Empty geocode results');
  return results;
}

/**
 * Resolves place autocomplete queries by racing fast providers (ArcGIS & Photon)
 * before falling back to Nominatim.
 */
export async function searchLocations(rawQuery) {
  const query = String(rawQuery || '').trim();
  if (query.length < 2) return [];

  const cacheKey = query.toLowerCase();
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const fast = await Promise.any([runProvider(searchArcGis, query), runProvider(searchPhoton, query)]);
    setCached(cacheKey, fast);
    return fast;
  } catch {
    try {
      const fallback = await searchNominatim(query);
      if (fallback.length) {
        setCached(cacheKey, fallback);
        return fallback;
      }
    } catch {
      // Ignore fallback failures
    }
  }

  return [];
}
