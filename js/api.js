/* ==========================================================
   RecycleMap CG – API sloj (REST)
   ----------------------------------------------------------
   Aplikacija komunicira isključivo preko REST poziva:
     GET    /locations            – sve odobrene lokacije (+ status)
     POST   /locations            – nova lokacija (čeka odobrenje)
     POST   /reports              – prijava prepunog/oštećenog kontejnera
     PUT    /locations/:id        – administrator odobrava lokaciju
     DELETE /locations/:id        – administrator odbija lokaciju
     GET    /admin/pending        – lokacije na čekanju
     GET    /admin/reports        – posljednje prijave
   Ako je RM_CONFIG.apiBase podešen, pozivi idu na pravi server
   (fetch). U suprotnom ih obrađuje ugrađeni mock server koji
   podatke čuva u localStorage – tako aplikacija radi i kao
   statička stranica (GitHub Pages, Netlify…).
   ========================================================== */
(function () {
  const DB_KEY = "rm_db_v1";
  const CLIENT_KEY = "rm_client_id";

  class ApiError extends Error {
    constructor(status, code, extra = {}) {
      super(code);
      this.status = status;
      this.code = code;
      this.extra = extra;
    }
  }

  // Anonimni identifikator uređaja (na pravom serveru ulogu igra IP adresa)
  function clientId() {
    let id = localStorage.getItem(CLIENT_KEY);
    if (!id) {
      id = "c-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem(CLIENT_KEY, id);
    }
    return id;
  }

  /* ---------------- "Baza podataka" (localStorage) ---------------- */
  function freshDb() {
    return {
      version: 1,
      utility: RM_SEED.utility.map((x) => ({ ...x, createdAt: Date.now() })),
      userLocations: RM_SEED.pending.map((x) => ({ ...x })),
      reports: RM_SEED.reports.map((x) => ({ ...x })),
      rateLog: {}
    };
  }
  function loadDb() {
    try {
      const db = JSON.parse(localStorage.getItem(DB_KEY));
      if (db && db.version === 1) return db;
    } catch { /* oštećen zapis – kreiramo novu bazu */ }
    const db = freshDb();
    saveDb(db);
    return db;
  }
  function saveDb(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }

  /* ---------------- Obrada podataka ---------------- */

  /**
   * Verifikacija prijava: status se mijenja tek kad dovoljno
   * NEZAVISNIH korisnika (različit clientId/IP) prijavi isto.
   */
  function computeStatus(locId, reports) {
    const th = RM_CONFIG.thresholds;
    const since = Date.now() - RM_CONFIG.reportWindowMs;
    const recent = reports
      .filter((r) => r.locId === locId && r.ts >= since)
      .sort((a, b) => a.ts - b.ts);

    let status = "ok";
    let changedAt = null;
    const sets = { full: new Set(), damaged: new Set(), emptied: new Set() };

    for (const r of recent) {
      sets[r.type].add(r.clientId);
      if (r.type === "full" && sets.full.size >= th.full && status !== "damaged") {
        status = "full"; changedAt = r.ts; sets.full.clear(); sets.emptied.clear();
      } else if (r.type === "damaged" && sets.damaged.size >= th.damaged) {
        status = "damaged"; changedAt = r.ts; sets.damaged.clear(); sets.emptied.clear();
      } else if (r.type === "emptied" && sets.emptied.size >= th.emptied) {
        status = "ok"; changedAt = r.ts; sets.full.clear(); sets.damaged.clear(); sets.emptied.clear();
      }
    }
    return {
      status,
      changedAt,
      lastReportAt: recent.length ? recent[recent.length - 1].ts : null,
      pending: { full: sets.full.size, damaged: sets.damaged.size, emptied: sets.emptied.size }
    };
  }

  /**
   * Spajanje izvora (komunalna preduzeća + OSM + korisnici) uz uklanjanje
   * duplikata: tačke bliže od 20 m spajaju se u jednu, a vrste otpada se uniraju.
   */
  function mergeSources(utility, osm, user) {
    const merged = utility.map((x) => ({ ...x, types: [...x.types] }));
    const add = (item) => {
      const dup = Geo.findDuplicate(item.lat, item.lng, merged, RM_CONFIG.duplicateRadiusM);
      if (dup) {
        dup.loc.types = [...new Set([...dup.loc.types, ...item.types])];
        dup.loc.sources = [...new Set([...(dup.loc.sources || [dup.loc.source]), item.source])];
        if (item.kind === "yard") dup.loc.kind = "yard";
      } else {
        merged.push({ ...item, types: [...item.types] });
      }
    };
    osm.forEach(add);
    user.forEach(add);
    return merged;
  }

  function allApproved(db) {
    const osm = (OSM.readCache() || {}).items || [];
    return mergeSources(db.utility, osm, db.userLocations.filter((l) => l.approved));
  }

  /* ---------------- Zaštita od spama ---------------- */
  function rateEntry(db, cid) {
    db.rateLog[cid] = db.rateLog[cid] || { reports: [], locReports: {}, newLocs: [] };
    return db.rateLog[cid];
  }
  function checkReportRate(db, cid, locId) {
    const rl = RM_CONFIG.rateLimit;
    const e = rateEntry(db, cid);
    const now = Date.now();
    e.reports = e.reports.filter((t) => now - t < rl.windowMs);
    if (e.reports.length >= rl.maxReports) {
      const retryMs = rl.windowMs - (now - e.reports[0]);
      throw new ApiError(429, "rate_limited", { retryMin: Math.ceil(retryMs / 60000) });
    }
    const last = e.locReports[locId];
    if (last && now - last < rl.sameLocationCooldownMs) {
      const retryMs = rl.sameLocationCooldownMs - (now - last);
      throw new ApiError(429, "cooldown", { retryMin: Math.ceil(retryMs / 60000) });
    }
    e.reports.push(now);
    e.locReports[locId] = now;
  }

  /* ---------------- Mock server: rute ---------------- */
  function requireAdmin(headers) {
    if (headers["X-Admin-Pin"] !== RM_CONFIG.adminPin) throw new ApiError(401, "unauthorized");
  }

  const routes = [
    ["GET", /^\/locations$/, (db, _m, _body, h) => {
      const cid = h["X-Client-Id"];
      const locations = allApproved(db).map((l) => ({ ...l, ...computeStatus(l.id, db.reports) }));
      // korisnik vidi i svoje lokacije koje još čekaju odobrenje
      const mine = db.userLocations
        .filter((l) => !l.approved && l.clientId === cid)
        .map((l) => ({ ...l, status: "pending", pending: {} }));
      const osm = OSM.readCache();
      return {
        locations: [...locations, ...mine],
        meta: {
          counts: {
            utility: db.utility.length,
            osm: osm ? osm.items.length : 0,
            user: db.userLocations.filter((l) => l.approved).length
          },
          osmSyncedAt: osm ? osm.syncedAt : null
        }
      };
    }],

    ["POST", /^\/locations$/, (db, _m, body, h) => {
      const cid = h["X-Client-Id"];
      const name = String(body.name || "").trim().slice(0, 80);
      const lat = Number(body.lat), lng = Number(body.lng);
      const types = (body.types || []).filter((t) => ["plastic", "paper", "glass", "ewaste"].includes(t));
      const kind = body.kind === "yard" ? "yard" : "container";

      // 1) validacija
      if (name.length < 3) throw new ApiError(400, "invalid_name");
      if (!types.length) throw new ApiError(400, "invalid_types");
      if (!Geo.isInMontenegro(lat, lng)) throw new ApiError(422, "out_of_bounds");

      // 2) duplikati u radijusu od 20 m (uključujući i one na čekanju)
      const existing = [...allApproved(db), ...db.userLocations.filter((l) => !l.approved)];
      const dup = Geo.findDuplicate(lat, lng, existing, RM_CONFIG.duplicateRadiusM);
      if (dup) throw new ApiError(409, "duplicate", { name: dup.loc.name, distance: Math.round(dup.distance) });

      // 3) ograničenje broja novih lokacija po korisniku
      const e = rateEntry(db, cid);
      const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
      e.newLocs = e.newLocs.filter((t) => t > dayAgo);
      if (e.newLocs.length >= RM_CONFIG.rateLimit.maxNewLocationsPerDay) throw new ApiError(429, "too_many_locations");
      e.newLocs.push(Date.now());

      const loc = {
        id: "p-" + Date.now().toString(36), name, city: "", lat, lng, kind, types,
        source: "user", approved: false, clientId: cid, createdAt: Date.now()
      };
      db.userLocations.push(loc);
      return { location: loc };
    }],

    ["POST", /^\/reports$/, (db, _m, body, h) => {
      const cid = h["X-Client-Id"];
      const type = body.type;
      if (!["full", "damaged", "emptied"].includes(type)) throw new ApiError(400, "invalid");
      const loc = allApproved(db).find((l) => l.id === body.locId);
      if (!loc) throw new ApiError(404, "not_found");
      checkReportRate(db, cid, loc.id);
      const report = {
        id: "r-" + Date.now().toString(36), locId: loc.id, type, clientId: cid,
        comment: String(body.comment || "").slice(0, 200), ts: Date.now()
      };
      db.reports.push(report);
      return { report, location: { ...loc, ...computeStatus(loc.id, db.reports) } };
    }],

    ["PUT", /^\/locations\/([\w-]+)$/, (db, m, body, h) => {
      requireAdmin(h);
      const loc = db.userLocations.find((l) => l.id === m[1]);
      if (!loc) throw new ApiError(404, "not_found");
      if (typeof body.approved === "boolean") loc.approved = body.approved;
      if (body.name) loc.name = String(body.name).slice(0, 80);
      loc.updatedAt = Date.now();
      return { location: loc };
    }],

    ["DELETE", /^\/locations\/([\w-]+)$/, (db, m, _b, h) => {
      requireAdmin(h);
      const before = db.userLocations.length;
      db.userLocations = db.userLocations.filter((l) => l.id !== m[1]);
      if (db.userLocations.length === before) throw new ApiError(404, "not_found");
      return { ok: true };
    }],

    ["GET", /^\/admin\/pending$/, (db, _m, _b, h) => {
      requireAdmin(h);
      return { locations: db.userLocations.filter((l) => !l.approved) };
    }],

    ["GET", /^\/admin\/reports$/, (db, _m, _b, h) => {
      requireAdmin(h);
      const all = allApproved(db);
      const byId = Object.fromEntries(all.map((l) => [l.id, l]));
      return {
        reports: [...db.reports].sort((a, b) => b.ts - a.ts).slice(0, 30)
          .map((r) => ({ ...r, locName: byId[r.locId] ? byId[r.locId].name : r.locId })),
        totals: { reports: db.reports.length, locations: all.length, pending: db.userLocations.filter((l) => !l.approved).length }
      };
    }],

    ["POST", /^\/admin\/reset$/, (_db, _m, _b, h) => {
      requireAdmin(h);
      const db = freshDb();
      return { __replaceDb: db, ok: true };
    }]
  ];

  async function mockRequest(method, path, body, headers) {
    await new Promise((r) => setTimeout(r, 120)); // simulacija mrežnog kašnjenja
    const db = loadDb();
    for (const [m, re, handler] of routes) {
      const match = method === m && path.match(re);
      if (match) {
        const result = handler(db, match, body || {}, headers);
        if (result && result.__replaceDb) { saveDb(result.__replaceDb); delete result.__replaceDb; }
        else if (method !== "GET") saveDb(db);
        return JSON.parse(JSON.stringify(result));
      }
    }
    throw new ApiError(404, "not_found");
  }

  /* ---------------- Javni interfejs ---------------- */
  let adminPin = null;

  async function request(method, path, body) {
    const headers = { "Content-Type": "application/json", "X-Client-Id": clientId() };
    if (adminPin) headers["X-Admin-Pin"] = adminPin;

    if (!RM_CONFIG.apiBase) return mockRequest(method, path, body, headers);

    // Pravi server: standardni fetch() sa GET/POST/PUT/DELETE
    const res = await fetch(RM_CONFIG.apiBase + path, {
      method, headers, body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, data.code || "server_error", data);
    return data;
  }

  window.API = {
    ApiError,
    clientId,
    computeStatus,
    setAdminPin: (pin) => { adminPin = pin; },
    getLocations: () => request("GET", "/locations"),
    addLocation: (data) => request("POST", "/locations", data),
    report: (locId, type, comment) => request("POST", "/reports", { locId, type, comment }),
    approveLocation: (id) => request("PUT", "/locations/" + encodeURIComponent(id), { approved: true }),
    rejectLocation: (id) => request("DELETE", "/locations/" + encodeURIComponent(id)),
    adminPending: () => request("GET", "/admin/pending"),
    adminReports: () => request("GET", "/admin/reports"),
    adminReset: () => request("POST", "/admin/reset")
  };
})();
