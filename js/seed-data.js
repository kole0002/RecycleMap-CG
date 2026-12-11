/* ==========================================================
   RecycleMap CG – početni podaci komunalnih preduzeća
   NAPOMENA: ovo su DEMO podaci sa približnim koordinatama.
   Prije puštanja u rad zamijeniti ih zvaničnim spiskovima
   lokalnih komunalnih preduzeća (JSON/GeoJSON uvoz).
   ========================================================== */
(function () {
  // kind: "container" (kontejner) | "yard" (reciklažno dvorište)
  // types: plastic | paper | glass | ewaste
  const U = (id, name, city, lat, lng, kind, types) => ({
    id: "u-" + id, name, city, lat, lng, kind, types,
    source: "utility", approved: true
  });

  const utility = [
    // Podgorica
    U(1,  "Trg Republike",                      "Podgorica", 42.44110, 19.26270, "container", ["plastic", "paper"]),
    U(2,  "Bulevar Svetog Petra Cetinjskog",    "Podgorica", 42.44450, 19.25100, "container", ["glass", "plastic"]),
    U(3,  "Blok 5 – Bulevar Džordža Vašingtona","Podgorica", 42.43700, 19.24400, "container", ["plastic", "paper"]),
    U(4,  "Zabjelo – kod škole",                "Podgorica", 42.43000, 19.27800, "container", ["plastic"]),
    U(5,  "Stari Aerodrom – tržni centar",      "Podgorica", 42.43300, 19.28500, "container", ["paper", "glass"]),
    U(6,  "Konik – centar",                     "Podgorica", 42.44000, 19.29500, "container", ["plastic", "glass"]),
    U(7,  "Univerzitet – kutija za baterije",   "Podgorica", 42.43850, 19.24000, "container", ["ewaste"]),
    U(8,  "Reciklažno dvorište Podgorica",      "Podgorica", 42.42350, 19.28450, "yard",      ["plastic", "paper", "glass", "ewaste"]),
    U(9,  "Preko Morače – Ulica Vasa Raičkovića","Podgorica", 42.45200, 19.24800, "container", ["paper"]),
    // Nikšić
    U(10, "Trg Slobode",                        "Nikšić",    42.77310, 18.94450, "container", ["plastic", "paper"]),
    U(11, "Reciklažno dvorište Nikšić",         "Nikšić",    42.78000, 18.96000, "yard",      ["plastic", "paper", "glass", "ewaste"]),
    // Primorje
    U(12, "Budva – Mediteranska ulica",         "Budva",     42.28640, 18.84000, "container", ["plastic", "glass"]),
    U(13, "Budva – Rozino",                     "Budva",     42.29000, 18.84500, "container", ["paper"]),
    U(14, "Bar – centar",                       "Bar",       42.09370, 19.09840, "container", ["plastic", "glass", "paper"]),
    U(15, "Reciklažno dvorište Bar",            "Bar",       42.10000, 19.10800, "yard",      ["plastic", "paper", "glass", "ewaste"]),
    U(16, "Herceg Novi – Trg Nikole Đurkovića", "Herceg Novi",42.45310, 18.53750, "container", ["plastic", "glass"]),
    U(17, "Kotor – Škaljari",                   "Kotor",     42.42400, 18.77300, "container", ["plastic", "paper"]),
    U(18, "Tivat – centar",                     "Tivat",     42.43630, 18.69620, "container", ["glass", "plastic"]),
    U(19, "Ulcinj – Bulevar Skenderbega",       "Ulcinj",    41.92940, 19.22440, "container", ["plastic"]),
    // Centralni i sjeverni dio
    U(20, "Cetinje – Dvorski trg",              "Cetinje",   42.39060, 18.91420, "container", ["paper", "plastic", "glass"]),
    U(21, "Danilovgrad – centar",               "Danilovgrad",42.55390, 19.10610, "container", ["paper", "plastic"]),
    U(22, "Bijelo Polje – centar",              "Bijelo Polje",43.03830, 19.74760, "container", ["plastic", "paper"]),
    U(23, "Pljevlja – centar",                  "Pljevlja",  43.35670, 19.35840, "container", ["plastic", "glass"]),
    U(24, "Berane – centar",                    "Berane",    42.84250, 19.87220, "container", ["plastic"]),
    U(25, "Kolašin – centar",                   "Kolašin",   42.82300, 19.52200, "container", ["plastic", "paper"])
  ];

  // Nekoliko postojećih prijava drugih korisnika (da bi se verifikacija vidjela u demou)
  const now = Date.now();
  const H = 60 * 60 * 1000;
  const reports = [
    { id: "r-s1", locId: "u-1",  type: "full",    clientId: "demo-a", ts: now - 3 * H },
    { id: "r-s2", locId: "u-1",  type: "full",    clientId: "demo-b", ts: now - 1 * H },
    { id: "r-s3", locId: "u-12", type: "full",    clientId: "demo-a", ts: now - 5 * H },
    { id: "r-s4", locId: "u-12", type: "full",    clientId: "demo-b", ts: now - 4 * H },
    { id: "r-s5", locId: "u-12", type: "full",    clientId: "demo-c", ts: now - 2 * H },
    { id: "r-s6", locId: "u-6",  type: "damaged", clientId: "demo-c", ts: now - 6 * H },
    { id: "r-s7", locId: "u-6",  type: "damaged", clientId: "demo-d", ts: now - 2 * H },
    { id: "r-s8", locId: "u-14", type: "damaged", clientId: "demo-e", ts: now - 7 * H }
  ];

  // Jedna korisnička lokacija koja čeka odobrenje administratora
  const pending = [
    {
      id: "p-demo1", name: "Ugao Njegoševe i Slobode", city: "Podgorica",
      lat: 42.44190, lng: 19.26080, kind: "container", types: ["glass"],
      source: "user", approved: false, clientId: "demo-f", createdAt: now - 20 * H
    }
  ];

  window.RM_SEED = { utility, reports, pending };
})();
