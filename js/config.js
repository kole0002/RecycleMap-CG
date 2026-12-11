/* ==========================================================
   RecycleMap CG – konfiguracija
   ========================================================== */
window.RM_CONFIG = {
  // Ako postoji pravi backend (REST API), upisati njegovu adresu,
  // npr. "https://api.recyclemap.me". Kad je null, aplikacija koristi
  // ugrađeni "mock" server koji čuva podatke u localStorage pregledača.
  apiBase: null,

  // Početni prikaz mape (centar Crne Gore)
  mapCenter: [42.65, 19.25],
  mapZoom: 8,

  // Overpass API (OpenStreetMap) – javni podaci se sinhronizuju jednom sedmično
  overpassUrl: "https://overpass-api.de/api/interpreter",
  osmSyncIntervalMs: 7 * 24 * 60 * 60 * 1000,

  // Obrada podataka
  duplicateRadiusM: 20,          // dvije lokacije bliže od 20 m = duplikat
  nearestCount: 5,               // koliko najbližih lokacija prikazujemo

  // Verifikacija prijava: koliko NEZAVISNIH prijava mijenja status
  thresholds: { full: 3, damaged: 2, emptied: 2 },
  reportWindowMs: 48 * 60 * 60 * 1000,   // uzimaju se prijave iz posljednjih 48 h

  // Zaštita od spama (na pravom serveru – po IP adresi)
  rateLimit: {
    maxReports: 5,                  // najviše 5 prijava…
    windowMs: 10 * 60 * 1000,       // …u 10 minuta
    sameLocationCooldownMs: 60 * 60 * 1000, // ista lokacija – jednom na sat
    maxNewLocationsPerDay: 5
  },

  // Demo PIN za administratorski panel (otvara se dodavanjem #admin na URL)
  adminPin: "1234"
};
