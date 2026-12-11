/* ==========================================================
   RecycleMap CG – dvojezičnost (crnogorski / engleski)
   ========================================================== */
(function () {
  const dict = {
    me: {
      menu: "Meni",
      f_all: "Sve",
      t_plastic: "Plastika", t_paper: "Papir", t_glass: "Staklo", t_ewaste: "E-otpad",
      k_container: "Kontejner", k_yard: "Reciklažno dvorište",
      st_ok: "U redu", st_full: "Prepun", st_damaged: "Oštećen", st_pending: "Čeka odobrenje",
      find_nearest: "Pronađi najbliži",
      nearest_title: "Najbliže lokacije",
      nearest_sub_gps: "Prema vašoj trenutnoj lokaciji",
      nearest_sub_center: "Lokacija nije dostupna – mjereno od centra mape",
      nearest_none: "Nema lokacija za izabrani filter.",
      locating: "Određujem vašu lokaciju…",
      you_are_here: "Vi ste ovdje",
      menu_add: "Dodaj lokaciju", menu_guide: "Vodič za reciklažu",
      legend: "Legenda", sources: "Izvori podataka",
      src_utility: "Komunalna preduzeća", src_osm: "OpenStreetMap", src_user: "Korisnici",
      src_line: "{u} komunalnih · {o} iz OSM-a · {c} korisničkih",
      sync_info: "OSM sinhronizovan: {d}", sync_never: "OSM još nije sinhronizovan",
      sync_now: "Sinhronizuj OSM sada", syncing: "Preuzimam podatke sa OpenStreetMap-a…",
      sync_ok: "OSM podaci ažurirani ({n} punktova)", sync_fail: "OSM trenutno nije dostupan – koriste se sačuvani podaci",
      waste_types: "Vrste otpada", status: "Status", source: "Izvor", updated: "Posljednja prijava",
      report_problem: "Prijavi problem", navigate: "Navigacija",
      pending_progress: "{n}/{t} prijava za „{s}”",
      report_title: "Prijavi problem",
      r_full: "Kontejner je prepun", r_damaged: "Kontejner je oštećen", r_emptied: "Ispražnjen / sve je u redu",
      comment: "Komentar (opciono)",
      report_hint: "Status se mijenja tek nakon više nezavisnih prijava.",
      cancel: "Otkaži", send: "Pošalji",
      report_ok: "Hvala! Prijava je zabilježena.",
      report_changed: "Hvala! Status lokacije je sada: {s}",
      add_title: "Dodaj novu lokaciju",
      add_name: "Naziv / opis mjesta", add_name_ph: "npr. Ugao ulica Njegoševa i Slobode",
      add_kind: "Vrsta punkta", add_types: "Vrste otpada", add_coords: "Koordinate",
      pick_map: "🗺️ Izaberi na mapi", use_my_loc: "📍 Moja lokacija",
      pick_hint: "Dodirnite mapu da izaberete lokaciju",
      add_hint: "Nove lokacije postaju javne nakon odobrenja administratora.",
      add_ok: "Lokacija je poslata administratoru na odobrenje.",
      need_coords: "Izaberite lokaciju na mapi.",
      err_invalid_name: "Unesite naziv (najmanje 3 znaka).",
      err_invalid_types: "Izaberite bar jednu vrstu otpada.",
      err_out_of_bounds: "Lokacija mora biti na teritoriji Crne Gore.",
      err_duplicate: "Već postoji lokacija „{name}” na {distance} m – duplikat nije dozvoljen.",
      err_rate_limited: "Previše prijava. Pokušajte ponovo za {retryMin} min.",
      err_cooldown: "Ovu lokaciju ste već prijavili. Ponovo možete za {retryMin} min.",
      err_too_many_locations: "Dostigli ste dnevni limit novih lokacija.",
      err_unauthorized: "Pogrešan PIN.",
      err_not_found: "Lokacija nije pronađena.",
      err_generic: "Došlo je do greške. Pokušajte ponovo.",
      geo_denied: "Pristup lokaciji nije dozvoljen.",
      guide_title: "Vodič za razvrstavanje",
      yes: "DA", no: "NE",
      admin_title: "Administracija", admin_pin: "Admin PIN", login: "Prijava",
      admin_pending: "Lokacije na čekanju", admin_reports: "Posljednje prijave",
      approve: "Odobri", reject: "Odbij", no_pending: "Nema lokacija na čekanju.",
      approved_ok: "Lokacija je odobrena i vidljiva na mapi.", rejected_ok: "Lokacija je odbijena.",
      reset_data: "Vrati demo podatke", reset_ok: "Demo podaci su vraćeni.",
      stat_locations: "Lokacija", stat_reports: "Prijava", stat_pending: "Na čekanju",
      type_full: "prepun", type_damaged: "oštećen", type_emptied: "ispražnjen",
      just_now: "upravo sada", min_ago: "prije {n} min", h_ago: "prije {n} h", d_ago: "prije {n} d"
    },
    en: {
      menu: "Menu",
      f_all: "All",
      t_plastic: "Plastic", t_paper: "Paper", t_glass: "Glass", t_ewaste: "E-waste",
      k_container: "Container", k_yard: "Recycling centre",
      st_ok: "OK", st_full: "Full", st_damaged: "Damaged", st_pending: "Awaiting approval",
      find_nearest: "Find nearest",
      nearest_title: "Nearest locations",
      nearest_sub_gps: "Based on your current location",
      nearest_sub_center: "Location unavailable – measured from map centre",
      nearest_none: "No locations for the selected filter.",
      locating: "Finding your location…",
      you_are_here: "You are here",
      menu_add: "Add location", menu_guide: "Recycling guide",
      legend: "Legend", sources: "Data sources",
      src_utility: "Utility companies", src_osm: "OpenStreetMap", src_user: "Users",
      src_line: "{u} utility · {o} from OSM · {c} user-added",
      sync_info: "OSM synced: {d}", sync_never: "OSM not synced yet",
      sync_now: "Sync OSM now", syncing: "Downloading OpenStreetMap data…",
      sync_ok: "OSM data updated ({n} points)", sync_fail: "OSM unavailable – using saved data",
      waste_types: "Waste types", status: "Status", source: "Source", updated: "Last report",
      report_problem: "Report a problem", navigate: "Directions",
      pending_progress: "{n}/{t} reports for “{s}”",
      report_title: "Report a problem",
      r_full: "Container is full", r_damaged: "Container is damaged", r_emptied: "Emptied / everything OK",
      comment: "Comment (optional)",
      report_hint: "Status changes only after several independent reports.",
      cancel: "Cancel", send: "Send",
      report_ok: "Thank you! Your report has been recorded.",
      report_changed: "Thank you! Location status is now: {s}",
      add_title: "Add a new location",
      add_name: "Name / description", add_name_ph: "e.g. Corner of Njegoševa and Slobode",
      add_kind: "Point type", add_types: "Waste types", add_coords: "Coordinates",
      pick_map: "🗺️ Pick on map", use_my_loc: "📍 My location",
      pick_hint: "Tap the map to choose the location",
      add_hint: "New locations become public after admin approval.",
      add_ok: "Location sent to the administrator for approval.",
      need_coords: "Choose a location on the map.",
      err_invalid_name: "Enter a name (at least 3 characters).",
      err_invalid_types: "Select at least one waste type.",
      err_out_of_bounds: "The location must be inside Montenegro.",
      err_duplicate: "Location “{name}” already exists {distance} m away – duplicates are not allowed.",
      err_rate_limited: "Too many reports. Try again in {retryMin} min.",
      err_cooldown: "You already reported this location. Try again in {retryMin} min.",
      err_too_many_locations: "You have reached the daily limit for new locations.",
      err_unauthorized: "Wrong PIN.",
      err_not_found: "Location not found.",
      err_generic: "Something went wrong. Please try again.",
      geo_denied: "Location access was denied.",
      guide_title: "Sorting guide",
      yes: "YES", no: "NO",
      admin_title: "Administration", admin_pin: "Admin PIN", login: "Log in",
      admin_pending: "Pending locations", admin_reports: "Latest reports",
      approve: "Approve", reject: "Reject", no_pending: "No pending locations.",
      approved_ok: "Location approved and visible on the map.", rejected_ok: "Location rejected.",
      reset_data: "Restore demo data", reset_ok: "Demo data restored.",
      stat_locations: "Locations", stat_reports: "Reports", stat_pending: "Pending",
      type_full: "full", type_damaged: "damaged", type_emptied: "emptied",
      just_now: "just now", min_ago: "{n} min ago", h_ago: "{n} h ago", d_ago: "{n} d ago"
    }
  };

  // Sadržaj vodiča za razvrstavanje
  const guide = {
    me: [
      { type: "plastic", color: "Žuti kontejner", yes: ["PET boce (sprazniti i zgnječiti)", "Plastične kese i folije", "Ambalaža od jogurta, šampona, deterdženta", "Limenke pića"], no: ["Plastika zaprljana hranom ili uljem", "Igračke i plastični namještaj", "Ambalaža od boja i hemikalija"] },
      { type: "paper", color: "Plavi kontejner", yes: ["Novine, časopisi, sveske", "Kartonske kutije (spljoštiti)", "Papirne kese", "Kancelarijski papir"], no: ["Masni papir (npr. kutije od pice)", "Papirne maramice i salvete", "Tetrapak – ako postoji poseban kontejner"] },
      { type: "glass", color: "Zeleni kontejner", yes: ["Staklene boce i tegle (bez poklopaca)", "Bočice od sokova i ulja"], no: ["Prozorsko staklo i ogledala", "Keramika i porcelan", "Sijalice"] },
      { type: "ewaste", color: "Reciklažno dvorište / kutije za baterije", yes: ["Mobilni telefoni, punjači, kablovi", "Mali kućni aparati", "Baterije i akumulatori", "Štedljive sijalice"], no: ["Nikada u obični kontejner za smeće!", "Ne rastavljati uređaje sa baterijama"] }
    ],
    en: [
      { type: "plastic", color: "Yellow container", yes: ["PET bottles (empty and crush)", "Plastic bags and film", "Yogurt, shampoo and detergent packaging", "Drink cans"], no: ["Plastic soiled with food or oil", "Toys and plastic furniture", "Paint and chemical containers"] },
      { type: "paper", color: "Blue container", yes: ["Newspapers, magazines, notebooks", "Cardboard boxes (flattened)", "Paper bags", "Office paper"], no: ["Greasy paper (e.g. pizza boxes)", "Tissues and napkins", "Beverage cartons – if a separate bin exists"] },
      { type: "glass", color: "Green container", yes: ["Glass bottles and jars (no lids)", "Juice and oil bottles"], no: ["Window glass and mirrors", "Ceramics and porcelain", "Light bulbs"] },
      { type: "ewaste", color: "Recycling centre / battery boxes", yes: ["Mobile phones, chargers, cables", "Small household appliances", "Batteries", "Energy-saving bulbs"], no: ["Never in a regular waste bin!", "Do not dismantle devices with batteries"] }
    ]
  };

  const tips = {
    me: ["Ambalažu isperite prije odlaganja.", "Kutije i boce spljoštite da zauzimaju manje mjesta.", "Ako je kontejner prepun, prijavite ga u aplikaciji umjesto da ostavljate otpad pored njega."],
    en: ["Rinse packaging before disposal.", "Flatten boxes and bottles to save space.", "If a container is full, report it in the app instead of leaving waste next to it."]
  };

  function detect() {
    const saved = localStorage.getItem("rm_lang");
    if (saved === "me" || saved === "en") return saved;
    const nav = (navigator.language || "").toLowerCase();
    return /^(sr|me|cnr|hr|bs|sh)/.test(nav) ? "me" : "en";
  }

  let lang = detect();

  function t(key, vars) {
    let s = (dict[lang] && dict[lang][key]) ?? dict.me[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll("{" + k + "}", v);
    return s;
  }

  function apply(root = document) {
    document.documentElement.lang = lang === "me" ? "sr-ME" : "en";
    root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    root.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  }

  function setLang(l) { lang = l; localStorage.setItem("rm_lang", l); apply(); }

  window.I18N = { t, apply, setLang, get lang() { return lang; }, guide: () => guide[lang], tips: () => tips[lang] };
})();
