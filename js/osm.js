/* ==========================================================
   RecycleMap CG – OpenStreetMap (Overpass API)
   Javni podaci o reciklažnim punktovima u Crnoj Gori.
   Sinhronizacija jednom sedmično, keš u localStorage.
   ========================================================== */
(function () {
  const CACHE_KEY = "rm_osm_cache_v1";

  // Overpass QL upit: svi amenity=recycling objekti unutar granice Crne Gore
  const QUERY = `
[out:json][timeout:90];
area["ISO3166-1"="ME"][admin_level=2]->.me;
(
  node["amenity"="recycling"](area.me);
  way["amenity"="recycling"](area.me);
);
out center tags;`;

  // Mapiranje OSM tagova -> naše kategorije otpada
  const TAG_MAP = {
    plastic: ["plastic", "plastic_bottles", "plastic_packaging", "pet", "PET", "cans", "beverage_cartons"],
    paper: ["paper", "cardboard", "paper_packaging", "newspaper", "magazines"],
    glass: ["glass", "glass_bottles"],
    ewaste: ["electrical_appliances", "small_appliances", "electrical_items", "batteries",
             "mobile_phones", "computers", "printer_cartridges", "low_energy_bulbs", "fluorescent_tubes"]
  };

  function typesFromTags(tags) {
    const out = [];
    for (const [type, keys] of Object.entries(TAG_MAP)) {
      if (keys.some((k) => tags["recycling:" + k] === "yes")) out.push(type);
    }
    return out;
  }

  /** Čišćenje i normalizacija sirovih OSM elemenata */
  function normalize(elements) {
    const result = [];
    for (const el of elements) {
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (!Geo.isInMontenegro(lat, lng)) continue; // validacija granica
      const tags = el.tags || {};
      const kind = tags.recycling_type === "centre" ? "yard" : "container";
      let types = typesFromTags(tags);
      if (!types.length && kind === "yard") types = ["plastic", "paper", "glass", "ewaste"];
      result.push({
        id: "osm-" + el.type[0] + el.id,
        name: tags.name || tags.operator || (kind === "yard" ? "Reciklažno dvorište" : "Reciklažni kontejner"),
        city: tags["addr:city"] || "",
        lat, lng, kind, types,
        source: "osm", approved: true
      });
    }
    return result;
  }

  /**
   * Keš iz localStorage; ako ga nema, koristi se ugrađeni snimak
   * (js/osm-snapshot.js) da bi mapa odmah imala OSM podatke.
   */
  function readCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY));
      if (c && Array.isArray(c.items)) return c;
    } catch { /* ignorisati */ }
    const snap = window.RM_OSM_SNAPSHOT;
    if (snap && snap.data) {
      const c = { syncedAt: snap.syncedAt, items: normalize(snap.data.elements || []), snapshot: true };
      localStorage.setItem(CACHE_KEY, JSON.stringify(c));
      return c;
    }
    return null;
  }

  /** Zahtjev (fetch) prema Overpass API-ju; Overpass preporučuje POST za upite */
  async function fetchFromOverpass() {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 100000);
    try {
      const res = await fetch(RM_CONFIG.overpassUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "data=" + encodeURIComponent(QUERY),
        signal: ctrl.signal
      });
      if (!res.ok) throw new Error("Overpass HTTP " + res.status);
      const json = await res.json();
      if (json.remark && !(json.elements || []).length) throw new Error("Overpass: " + json.remark);
      const items = normalize(json.elements || []);
      const cache = { syncedAt: Date.now(), items };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      return cache;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Vraća keširane OSM podatke odmah (brzo učitavanje),
   * a ako su stariji od 7 dana (ili force=true) – osvježava ih u pozadini.
   */
  function load({ force = false, onUpdate } = {}) {
    const cache = readCache();
    const stale = !cache || Date.now() - cache.syncedAt > RM_CONFIG.osmSyncIntervalMs;
    if (stale || force) {
      fetchFromOverpass()
        .then((fresh) => onUpdate && onUpdate(fresh, null))
        .catch((err) => onUpdate && onUpdate(cache, err));
    }
    return cache;
  }

  window.OSM = { load, readCache, normalize };
})();
