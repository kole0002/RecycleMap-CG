/* ==========================================================
   RecycleMap CG – geoprostorne funkcije
   - Haversine udaljenost
   - provjera da li je tačka unutar Crne Gore
   - detekcija duplikata (radijus 20 m)
   ========================================================== */
(function () {
  const R = 6371000; // poluprečnik Zemlje u metrima
  const toRad = (d) => (d * Math.PI) / 180;

  /** Haversine formula – udaljenost između dvije tačke u metrima */
  function haversine(lat1, lng1, lat2, lng2) {
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  // Grubi okvir (bounding box) Crne Gore – brza prva provjera
  const BBOX = { minLat: 41.82, maxLat: 43.60, minLng: 18.38, maxLng: 20.42 };

  // Pojednostavljeni poligon granice Crne Gore [lat, lng] (sa malom tolerancijom)
  const MNE_POLYGON = [
    [41.82, 19.42], [41.85, 19.05], [42.02, 18.88], [42.20, 18.70], [42.36, 18.42],
    [42.50, 18.38], [42.68, 18.48], [42.80, 18.50], [42.98, 18.45], [43.20, 18.58],
    [43.40, 18.75], [43.56, 18.95], [43.60, 19.25], [43.48, 19.50], [43.30, 19.58],
    [43.18, 19.82], [43.05, 20.02], [42.96, 20.28], [42.88, 20.40], [42.75, 20.40],
    [42.65, 20.12], [42.52, 19.92], [42.47, 19.80], [42.62, 19.62], [42.45, 19.48],
    [42.33, 19.48], [42.15, 19.38], [41.95, 19.45]
  ];

  /** Ray-casting algoritam: da li je tačka unutar poligona */
  function pointInPolygon(lat, lng, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [yi, xi] = poly[i];
      const [yj, xj] = poly[j];
      const intersect =
        yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  /** Validacija koordinata: brojevi, u opsegu i unutar Crne Gore */
  function isInMontenegro(lat, lng) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
    if (lat < BBOX.minLat || lat > BBOX.maxLat || lng < BBOX.minLng || lng > BBOX.maxLng) return false;
    return pointInPolygon(lat, lng, MNE_POLYGON);
  }

  /** Vraća najbližu postojeću lokaciju unutar radijusa (ili null) */
  function findDuplicate(lat, lng, locations, radiusM) {
    let best = null;
    for (const loc of locations) {
      const d = haversine(lat, lng, loc.lat, loc.lng);
      if (d <= radiusM && (!best || d < best.distance)) best = { loc, distance: d };
    }
    return best;
  }

  /** Sortira lokacije po udaljenosti od korisnika i vraća prvih n */
  function nearest(lat, lng, locations, n) {
    return locations
      .map((loc) => ({ loc, distance: haversine(lat, lng, loc.lat, loc.lng) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, n);
  }

  function formatDistance(m) {
    if (m < 1000) return Math.round(m) + " m";
    return (m / 1000).toFixed(m < 10000 ? 1 : 0).replace(".", ",") + " km";
  }

  window.Geo = { haversine, isInMontenegro, findDuplicate, nearest, formatDistance, MNE_POLYGON };
})();
