/* ==========================================================
   RecycleMap CG – glavna logika aplikacije
   ========================================================== */
(function () {
  const $ = (sel) => document.querySelector(sel);
  const t = (k, v) => I18N.t(k, v);

  const TYPE_COLORS = { plastic: "#f2c230", paper: "#2f6fd6", glass: "#2e9e5b", ewaste: "#8a4bd6" };
  const STATUS_ICON = { ok: "♻", full: "!", damaged: "✕", pending: "…" };

  const state = {
    locations: [],
    meta: null,
    filters: new Set(),          // prazno = sve vrste
    markers: new Map(),          // id -> Leaflet marker
    userPos: null,
    userMarker: null,
    reportLocId: null,
    addCoords: null,
    addMarker: null,
    picking: false
  };

  /* ---------------- Pomoćne funkcije ---------------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function timeAgo(ts) {
    if (!ts) return "—";
    const m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return t("just_now");
    if (m < 60) return t("min_ago", { n: m });
    const h = Math.round(m / 60);
    if (h < 48) return t("h_ago", { n: h });
    return t("d_ago", { n: Math.round(h / 24) });
  }

  let toastTimer;
  function toast(msg, kind = "") {
    const el = $("#toast");
    el.textContent = msg;
    el.className = "toast " + kind;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 4000);
  }

  function errorMessage(err) {
    if (err instanceof API.ApiError) {
      const key = "err_" + err.code;
      const msg = t(key, err.extra);
      return msg === key ? t("err_generic") : msg;
    }
    console.error(err);
    return t("err_generic");
  }

  function getPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error("no geolocation"));
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
        reject,
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    });
  }

  /* ---------------- Mapa ---------------- */
  const map = L.map("map", { zoomControl: false, preferCanvas: true })
    .setView(RM_CONFIG.mapCenter, RM_CONFIG.mapZoom);
  L.control.zoom({ position: "bottomright" }).addTo(map);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  // Klasterovanje markera radi preglednosti
  const cluster = L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 50,
    spiderfyOnMaxZoom: true,
    iconCreateFunction: (c) => {
      const n = c.getChildCount();
      const size = n < 10 ? 36 : n < 50 ? 42 : 50;
      return L.divIcon({ html: `<div><span>${n}</span></div>`, className: "rm-cluster", iconSize: [size, size] });
    }
  });
  map.addLayer(cluster);

  function makeIcon(loc) {
    const types = loc.types.length ? loc.types : ["other"];
    const step = 100 / types.length;
    const ring = types.map((ty, i) => `${TYPE_COLORS[ty] || "#9aa5ad"} ${i * step}% ${(i + 1) * step}%`).join(", ");
    const isYard = loc.kind === "yard";
    const status = loc.status || "ok";
    return L.divIcon({
      className: "rm-pin",
      html: `<div class="pin ${isYard ? "yard" : ""} st-${status}" style="background:conic-gradient(${ring})">
               <span>${STATUS_ICON[status]}</span></div>`,
      iconSize: isYard ? [38, 38] : [30, 30],
      iconAnchor: isYard ? [19, 19] : [15, 15],
      popupAnchor: [0, -14]
    });
  }

  function isVisible(loc) {
    if (!state.filters.size) return true;
    return loc.types.some((ty) => state.filters.has(ty));
  }

  function renderMarkers() {
    cluster.clearLayers();
    state.markers.clear();
    const layers = [];
    for (const loc of state.locations) {
      if (!isVisible(loc)) continue;
      const m = L.marker([loc.lat, loc.lng], { icon: makeIcon(loc), title: loc.name });
      m.bindPopup(() => popupContent(loc), { maxWidth: 280, minWidth: 230 });
      state.markers.set(loc.id, m);
      layers.push(m);
    }
    cluster.addLayers(layers);
  }

  function popupContent(loc) {
    const el = document.createElement("div");
    el.className = "popup";
    const status = loc.status || "ok";
    const statusLabel = t("st_" + status);
    const th = RM_CONFIG.thresholds;
    const progress = [];
    if (status !== "pending" && loc.pending) {
      for (const k of ["full", "damaged", "emptied"]) {
        if (loc.pending[k] > 0) progress.push(t("pending_progress", { n: loc.pending[k], t: th[k], s: t("type_" + k) }));
      }
    }
    const dist = state.userPos ? Geo.formatDistance(Geo.haversine(state.userPos.lat, state.userPos.lng, loc.lat, loc.lng)) : null;
    const sources = (loc.sources || [loc.source]).map((s) => t("src_" + s)).join(" + ");

    el.innerHTML = `
      <div class="popup-kind">${loc.kind === "yard" ? "♻ " + t("k_yard") : t("k_container")}${loc.city ? " · " + esc(loc.city) : ""}</div>
      <h3>${esc(loc.name)}</h3>
      <div class="popup-types">${loc.types.map((ty) => `<span class="tag"><span class="dot ${ty}"></span>${t("t_" + ty)}</span>`).join("")}</div>
      <div class="popup-row"><span>${t("status")}</span><span class="badge st-${status}">${statusLabel}</span></div>
      ${progress.map((p) => `<div class="popup-progress">${esc(p)}</div>`).join("")}
      ${dist ? `<div class="popup-row"><span>📍</span><span>${dist}</span></div>` : ""}
      <div class="popup-row"><span>${t("updated")}</span><span>${timeAgo(loc.lastReportAt)}</span></div>
      <div class="popup-row small"><span>${t("source")}</span><span>${esc(sources)}</span></div>
      <div class="popup-actions">
        ${status !== "pending" ? `<button class="btn small primary" data-act="report">⚠️ ${t("report_problem")}</button>` : ""}
        <a class="btn small ghost" target="_blank" rel="noopener"
           href="https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}">🧭 ${t("navigate")}</a>
      </div>`;
    const btn = el.querySelector('[data-act="report"]');
    if (btn) btn.addEventListener("click", () => openReport(loc));
    return el;
  }

  function focusLocation(id) {
    const m = state.markers.get(id);
    if (!m) return;
    cluster.zoomToShowLayer(m, () => m.openPopup());
  }

  /* ---------------- Učitavanje podataka ---------------- */
  async function refresh() {
    try {
      const data = await API.getLocations();
      state.locations = data.locations;
      state.meta = data.meta;
      renderMarkers();
      renderSourceInfo();
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  function renderSourceInfo() {
    if (!state.meta) return;
    const c = state.meta.counts;
    $("#sourceStats").textContent = t("src_line", { u: c.utility, o: c.osm, c: c.user });
    $("#syncInfo").textContent = state.meta.osmSyncedAt
      ? t("sync_info", { d: new Date(state.meta.osmSyncedAt).toLocaleString(I18N.lang === "me" ? "sr-Latn-ME" : "en-GB") })
      : t("sync_never");
  }

  function syncOsm(force) {
    if (force) toast(t("syncing"));
    OSM.load({
      force,
      onUpdate: (cache, err) => {
        if (err) { if (force) toast(t("sync_fail"), "error"); console.warn("OSM:", err); }
        else if (force) toast(t("sync_ok", { n: cache.items.length }), "success");
        refresh();
      }
    });
  }

  /* ---------------- Filteri ---------------- */
  $("#filters").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    const type = chip.dataset.type;
    if (type === "all") state.filters.clear();
    else if (state.filters.has(type)) state.filters.delete(type);
    else state.filters.add(type);
    document.querySelectorAll(".chip").forEach((c) => {
      const ty = c.dataset.type;
      c.classList.toggle("active", ty === "all" ? state.filters.size === 0 : state.filters.has(ty));
    });
    renderMarkers();
    if (!$("#nearestSheet").classList.contains("hidden")) showNearest(state.lastOrigin, state.lastOriginIsGps);
  });

  /* ---------------- Pronađi najbliži ---------------- */
  function setUserMarker(pos) {
    if (state.userMarker) state.userMarker.setLatLng([pos.lat, pos.lng]);
    else {
      state.userMarker = L.marker([pos.lat, pos.lng], {
        icon: L.divIcon({ className: "rm-user", html: "<div></div>", iconSize: [20, 20] }),
        zIndexOffset: 1000
      }).addTo(map).bindTooltip(t("you_are_here"));
    }
  }

  function showNearest(origin, isGps) {
    state.lastOrigin = origin;
    state.lastOriginIsGps = isGps;
    const candidates = state.locations.filter((l) => l.status !== "pending" && isVisible(l));
    const list = Geo.nearest(origin.lat, origin.lng, candidates, RM_CONFIG.nearestCount);
    const ol = $("#nearestList");
    ol.innerHTML = "";
    $("#nearestSub").textContent = isGps ? t("nearest_sub_gps") : t("nearest_sub_center");
    if (!list.length) ol.innerHTML = `<li class="empty">${t("nearest_none")}</li>`;
    list.forEach(({ loc, distance }) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <button class="nearest-item">
          <span class="ni-main">
            <span class="ni-name">${loc.kind === "yard" ? "♻ " : ""}${esc(loc.name)}</span>
            <span class="ni-types">${loc.types.map((ty) => `<span class="dot ${ty}" title="${t("t_" + ty)}"></span>`).join("")}
              <span class="badge st-${loc.status}">${t("st_" + loc.status)}</span></span>
          </span>
          <span class="ni-dist">${Geo.formatDistance(distance)}</span>
        </button>`;
      li.querySelector("button").addEventListener("click", () => focusLocation(loc.id));
      ol.appendChild(li);
    });
    const sheet = $("#nearestSheet");
    sheet.classList.remove("hidden");
    $("#nearestBtn").classList.add("raised");
    if (list.length) {
      // panel prekriva dio mape: na telefonu odozdo, na desktopu s lijeve strane
      const desktop = window.innerWidth >= 768;
      const b = L.latLngBounds([[origin.lat, origin.lng], [list[0].loc.lat, list[0].loc.lng]]);
      map.fitBounds(b, {
        paddingTopLeft: [desktop ? sheet.offsetWidth + 50 : 40, 50],
        paddingBottomRight: [40, desktop ? 50 : sheet.offsetHeight + 90],
        maxZoom: 16
      });
    }
  }

  $("#nearestBtn").addEventListener("click", async () => {
    toast(t("locating"));
    try {
      const pos = await getPosition();
      if (!Geo.isInMontenegro(pos.lat, pos.lng)) throw new Error("outside");
      state.userPos = pos;
      setUserMarker(pos);
      showNearest(pos, true);
      $("#toast").classList.add("hidden");
    } catch (err) {
      // Fallback: centar trenutnog prikaza mape (npr. turista van CG ili odbijena dozvola)
      const c = map.getCenter();
      showNearest({ lat: c.lat, lng: c.lng }, false);
      toast(t("nearest_sub_center"));
    }
  });

  /* ---------------- Modali, meni ---------------- */
  function openModal(id) { $("#" + id).classList.remove("hidden"); }
  function closeModal(id) {
    $("#" + id).classList.add("hidden");
    if (id === "nearestSheet") $("#nearestBtn").classList.remove("raised");
  }

  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-close]");
    if (c) closeModal(c.dataset.close);
    if (e.target.classList.contains("modal")) closeModal(e.target.id);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".modal:not(.hidden)").forEach((m) => closeModal(m.id));
    closeDrawer();
    if (state.picking) stopPicking(true);
  });

  function openDrawer() { $("#drawer").classList.add("open"); $("#backdrop").classList.remove("hidden"); $("#drawer").setAttribute("aria-hidden", "false"); }
  function closeDrawer() { $("#drawer").classList.remove("open"); $("#backdrop").classList.add("hidden"); $("#drawer").setAttribute("aria-hidden", "true"); }
  $("#menuBtn").addEventListener("click", openDrawer);
  $("#backdrop").addEventListener("click", closeDrawer);
  $("#syncBtn").addEventListener("click", () => syncOsm(true));

  /* ---------------- Prijava problema ---------------- */
  function openReport(loc) {
    state.reportLocId = loc.id;
    $("#reportLocName").textContent = loc.name;
    $("#reportForm").reset();
    map.closePopup();
    openModal("reportModal");
  }

  $("#reportForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const btn = e.target.querySelector('[type="submit"]');
    btn.disabled = true;
    try {
      const before = state.locations.find((l) => l.id === state.reportLocId);
      const res = await API.report(state.reportLocId, fd.get("rtype"), fd.get("comment"));
      closeModal("reportModal");
      const changed = before && before.status !== res.location.status;
      toast(changed ? t("report_changed", { s: t("st_" + res.location.status) }) : t("report_ok"), "success");
      await refresh();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------------- Dodavanje lokacije ---------------- */
  function setAddCoords(lat, lng) {
    state.addCoords = { lat, lng };
    $("#addCoords").textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    if (state.addMarker) state.addMarker.setLatLng([lat, lng]);
    else state.addMarker = L.marker([lat, lng], {
      icon: L.divIcon({ className: "rm-new", html: "<div>＋</div>", iconSize: [30, 30] })
    }).addTo(map);
  }

  function openAdd(coords) {
    closeDrawer();
    $("#addError").classList.add("hidden");
    if (coords) setAddCoords(coords.lat, coords.lng);
    openModal("addModal");
  }

  function resetAdd() {
    $("#addForm").reset();
    state.addCoords = null;
    $("#addCoords").textContent = "—";
    if (state.addMarker) { map.removeLayer(state.addMarker); state.addMarker = null; }
  }

  function startPicking() {
    state.picking = true;
    closeModal("addModal");
    $("#pickBanner").classList.remove("hidden");
    document.body.classList.add("picking");
  }
  function stopPicking(cancelled) {
    state.picking = false;
    $("#pickBanner").classList.add("hidden");
    document.body.classList.remove("picking");
    openModal("addModal");
  }

  map.on("click", (e) => {
    if (!state.picking) return;
    setAddCoords(e.latlng.lat, e.latlng.lng);
    stopPicking(false);
  });
  // Desni klik / dugi pritisak na mapu = brzo dodavanje lokacije
  map.on("contextmenu", (e) => { resetAdd(); openAdd({ lat: e.latlng.lat, lng: e.latlng.lng }); });

  $("#openAdd").addEventListener("click", () => openAdd());
  $("#pickOnMap").addEventListener("click", startPicking);
  $("#pickCancel").addEventListener("click", () => stopPicking(true));
  $("#useMyLoc").addEventListener("click", async () => {
    try {
      const pos = await getPosition();
      setAddCoords(pos.lat, pos.lng);
      map.setView([pos.lat, pos.lng], 17);
    } catch {
      toast(t("geo_denied"), "error");
    }
  });

  $("#addForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const errEl = $("#addError");
    errEl.classList.add("hidden");
    const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove("hidden"); };
    if (!state.addCoords) return showErr(t("need_coords"));
    const btn = e.target.querySelector('[type="submit"]');
    btn.disabled = true;
    try {
      await API.addLocation({
        name: fd.get("name"),
        kind: fd.get("kind"),
        types: fd.getAll("types"),
        lat: state.addCoords.lat,
        lng: state.addCoords.lng
      });
      closeModal("addModal");
      resetAdd();
      toast(t("add_ok"), "success");
      await refresh();
    } catch (err) {
      showErr(errorMessage(err));
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------------- Vodič ---------------- */
  function renderGuide() {
    const cards = I18N.guide().map((g) => `
      <article class="guide-card ${g.type}">
        <header><span class="dot ${g.type}"></span><h3>${t("t_" + g.type)}</h3><span class="guide-bin">${g.color}</span></header>
        <div class="guide-cols">
          <div><h4 class="yes">✔ ${t("yes")}</h4><ul>${g.yes.map((x) => `<li>${x}</li>`).join("")}</ul></div>
          <div><h4 class="no">✘ ${t("no")}</h4><ul>${g.no.map((x) => `<li>${x}</li>`).join("")}</ul></div>
        </div>
      </article>`).join("");
    const tips = `<ul class="tips">${I18N.tips().map((x) => `<li>💡 ${x}</li>`).join("")}</ul>`;
    $("#guideBody").innerHTML = cards + tips;
  }
  $("#openGuide").addEventListener("click", () => { closeDrawer(); renderGuide(); openModal("guideModal"); });

  /* ---------------- Administracija (#admin) ---------------- */
  async function renderAdmin() {
    try {
      const [p, r] = await Promise.all([API.adminPending(), API.adminReports()]);
      $("#adminLogin").classList.add("hidden");
      $("#adminPanel").classList.remove("hidden");
      $("#adminStats").innerHTML = `
        <div><b>${r.totals.locations}</b><span>${t("stat_locations")}</span></div>
        <div><b>${r.totals.reports}</b><span>${t("stat_reports")}</span></div>
        <div><b>${r.totals.pending}</b><span>${t("stat_pending")}</span></div>`;

      const list = $("#adminList");
      list.innerHTML = p.locations.length ? "" : `<li class="empty">${t("no_pending")}</li>`;
      p.locations.forEach((loc) => {
        const li = document.createElement("li");
        li.innerHTML = `
          <div class="al-main"><b>${esc(loc.name)}</b>
            <small>${loc.types.map((ty) => t("t_" + ty)).join(", ")} · ${t("k_" + loc.kind)} · ${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)} · ${timeAgo(loc.createdAt)}</small></div>
          <div class="al-actions">
            <button class="btn small ghost" data-a="show">🗺️</button>
            <button class="btn small primary" data-a="ok">${t("approve")}</button>
            <button class="btn small ghost danger" data-a="no">${t("reject")}</button>
          </div>`;
        li.querySelector('[data-a="show"]').onclick = () => { closeModal("adminModal"); map.setView([loc.lat, loc.lng], 17); };
        li.querySelector('[data-a="ok"]').onclick = async () => {
          try { await API.approveLocation(loc.id); toast(t("approved_ok"), "success"); await refresh(); renderAdmin(); }
          catch (err) { toast(errorMessage(err), "error"); }
        };
        li.querySelector('[data-a="no"]').onclick = async () => {
          try { await API.rejectLocation(loc.id); toast(t("rejected_ok")); await refresh(); renderAdmin(); }
          catch (err) { toast(errorMessage(err), "error"); }
        };
        list.appendChild(li);
      });

      $("#adminReports").innerHTML = r.reports.map((x) => `
        <li><div class="al-main"><b>${esc(x.locName)}</b>
          <small>${t("type_" + x.type)} · ${timeAgo(x.ts)}${x.comment ? " · „" + esc(x.comment) + "”" : ""}</small></div></li>`).join("");
    } catch (err) {
      $("#adminLogin").classList.remove("hidden");
      $("#adminPanel").classList.add("hidden");
      toast(errorMessage(err), "error");
    }
  }

  $("#adminLogin").addEventListener("submit", (e) => {
    e.preventDefault();
    API.setAdminPin(new FormData(e.target).get("pin"));
    renderAdmin();
  });
  $("#resetData").addEventListener("click", async () => {
    if (!confirm(t("reset_data") + "?")) return;
    await API.adminReset();
    toast(t("reset_ok"), "success");
    await refresh();
    renderAdmin();
  });

  // Direktni linkovi: #admin, #vodic (vodič), #dodaj (nova lokacija)
  function checkHash() {
    if (location.hash === "#admin") openModal("adminModal");
    if (location.hash === "#vodic") { renderGuide(); openModal("guideModal"); }
    if (location.hash === "#dodaj") openAdd();
  }
  window.addEventListener("hashchange", checkHash);

  /* ---------------- Jezik ---------------- */
  function updateLangButton() { $("#langBtn").textContent = I18N.lang === "me" ? "EN" : "CG"; }
  $("#langBtn").addEventListener("click", () => {
    I18N.setLang(I18N.lang === "me" ? "en" : "me");
    updateLangButton();
    renderSourceInfo();
    renderMarkers();
    if (!$("#guideModal").classList.contains("hidden")) renderGuide();
    if (!$("#nearestSheet").classList.contains("hidden")) showNearest(state.lastOrigin, state.lastOriginIsGps);
    if (state.userMarker) state.userMarker.setTooltipContent(t("you_are_here"));
  });

  // Pristup iz konzole (testiranje, snimci ekrana za dokumentaciju)
  window.RM = { map, state, focusLocation, refresh, openReport, renderGuide };

  /* ---------------- Start ---------------- */
  I18N.apply();
  updateLangButton();
  refresh();              // odmah prikazujemo podatke iz keša / baze (brzo učitavanje)
  syncOsm(false);         // OSM se osvježava u pozadini ako je keš stariji od 7 dana
  checkHash();
})();
