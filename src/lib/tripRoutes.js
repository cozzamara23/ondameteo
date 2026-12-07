export const PORTS = [
  { id: "milazzo", name: "Milazzo", group: "Sicilia" },
  { id: "messina", name: "Messina", group: "Sicilia" },
  { id: "palermo", name: "Palermo", group: "Sicilia" },
  { id: "trapani", name: "Trapani", group: "Sicilia" },
  { id: "porto-empedocle", name: "Porto Empedocle", group: "Sicilia" },
  { id: "reggio-calabria", name: "Reggio Calabria", group: "Calabria" },
  { id: "lipari", name: "Lipari", group: "Isole Eolie" },
  { id: "vulcano", name: "Vulcano", group: "Isole Eolie" },
  { id: "salina", name: "Santa Marina Salina", group: "Isole Eolie", aliases: ["Salina", "Rinella"] },
  { id: "panarea", name: "Panarea", group: "Isole Eolie" },
  { id: "stromboli", name: "Stromboli", group: "Isole Eolie", aliases: ["Ginostra"] },
  { id: "filicudi", name: "Filicudi", group: "Isole Eolie" },
  { id: "alicudi", name: "Alicudi", group: "Isole Eolie" },
  { id: "ustica", name: "Ustica", group: "Ustica" },
  { id: "favignana", name: "Favignana", group: "Isole Egadi" },
  { id: "levanzo", name: "Levanzo", group: "Isole Egadi" },
  { id: "marettimo", name: "Marettimo", group: "Isole Egadi" },
  { id: "pantelleria", name: "Pantelleria", group: "Pantelleria" },
  { id: "lampedusa", name: "Lampedusa", group: "Isole Pelagie" },
  { id: "linosa", name: "Linosa", group: "Isole Pelagie" },
];

export const LIBERTY = "Liberty Lines";
export const SIRMAR = "Siremar";

const ALI = "aliscafo";
const NAVE = "nave";

const ALWAYS = "Più corse al giorno";
const DAILY = "1–3 corse al giorno";
const FEW = "Alcuni giorni";
const SEASON = "Stagionale";

const r = (from, to, operator, means, minutes, frequency) => ({ from, to, operator, means, minutes, frequency });

const BASE = [
  // Liberty Lines — aliscafi
  r("milazzo", "vulcano", LIBERTY, ALI, 45, ALWAYS),
  r("milazzo", "lipari", LIBERTY, ALI, 55, ALWAYS),
  r("milazzo", "salina", LIBERTY, ALI, 70, ALWAYS),
  r("milazzo", "panarea", LIBERTY, ALI, 100, DAILY),
  r("milazzo", "stromboli", LIBERTY, ALI, 125, DAILY),
  r("milazzo", "filicudi", LIBERTY, ALI, 150, DAILY),
  r("milazzo", "alicudi", LIBERTY, ALI, 170, DAILY),

  r("messina", "reggio-calabria", LIBERTY, ALI, 30, ALWAYS),
  r("messina", "vulcano", LIBERTY, ALI, 70, DAILY),
  r("messina", "lipari", LIBERTY, ALI, 90, DAILY),
  r("messina", "salina", LIBERTY, ALI, 105, DAILY),
  r("messina", "panarea", LIBERTY, ALI, 135, DAILY),
  r("messina", "stromboli", LIBERTY, ALI, 165, FEW),
  r("messina", "filicudi", LIBERTY, ALI, 190, FEW),
  r("messina", "alicudi", LIBERTY, ALI, 210, FEW),

  r("reggio-calabria", "vulcano", LIBERTY, ALI, 95, DAILY),
  r("reggio-calabria", "lipari", LIBERTY, ALI, 105, DAILY),
  r("reggio-calabria", "salina", LIBERTY, ALI, 120, DAILY),
  r("reggio-calabria", "panarea", LIBERTY, ALI, 150, FEW),
  r("reggio-calabria", "stromboli", LIBERTY, ALI, 180, FEW),

  r("vulcano", "lipari", LIBERTY, ALI, 15, ALWAYS),
  r("lipari", "salina", LIBERTY, ALI, 25, ALWAYS),
  r("salina", "panarea", LIBERTY, ALI, 40, ALWAYS),
  r("panarea", "stromboli", LIBERTY, ALI, 25, ALWAYS),
  r("salina", "filicudi", LIBERTY, ALI, 40, DAILY),
  r("filicudi", "alicudi", LIBERTY, ALI, 25, DAILY),
  r("lipari", "panarea", LIBERTY, ALI, 60, ALWAYS),
  r("lipari", "stromboli", LIBERTY, ALI, 90, DAILY),
  r("lipari", "filicudi", LIBERTY, ALI, 70, DAILY),
  r("lipari", "alicudi", LIBERTY, ALI, 95, DAILY),
  r("vulcano", "salina", LIBERTY, ALI, 45, DAILY),
  r("vulcano", "panarea", LIBERTY, ALI, 90, DAILY),
  r("salina", "stromboli", LIBERTY, ALI, 65, DAILY),

  r("trapani", "favignana", LIBERTY, ALI, 25, ALWAYS),
  r("trapani", "levanzo", LIBERTY, ALI, 20, ALWAYS),
  r("trapani", "marettimo", LIBERTY, ALI, 70, DAILY),
  r("favignana", "levanzo", LIBERTY, ALI, 15, DAILY),
  r("favignana", "marettimo", LIBERTY, ALI, 50, DAILY),
  r("levanzo", "marettimo", LIBERTY, ALI, 60, DAILY),

  r("palermo", "ustica", LIBERTY, ALI, 80, SEASON),
  r("trapani", "pantelleria", LIBERTY, ALI, 150, SEASON),
  r("porto-empedocle", "lampedusa", LIBERTY, ALI, 210, SEASON),
  r("porto-empedocle", "linosa", LIBERTY, ALI, 165, SEASON),
  r("lampedusa", "linosa", LIBERTY, ALI, 60, SEASON),

  // Siremar (Caronte & Tourist) — navi e traghetti
  r("milazzo", "vulcano", SIRMAR, NAVE, 75, DAILY),
  r("milazzo", "lipari", SIRMAR, NAVE, 120, DAILY),
  r("milazzo", "salina", SIRMAR, NAVE, 140, DAILY),
  r("milazzo", "panarea", SIRMAR, NAVE, 180, DAILY),
  r("milazzo", "stromboli", SIRMAR, NAVE, 225, DAILY),
  r("milazzo", "filicudi", SIRMAR, NAVE, 270, FEW),
  r("milazzo", "alicudi", SIRMAR, NAVE, 300, FEW),

  r("vulcano", "lipari", SIRMAR, NAVE, 45, DAILY),
  r("lipari", "salina", SIRMAR, NAVE, 40, DAILY),
  r("salina", "panarea", SIRMAR, NAVE, 60, DAILY),
  r("panarea", "stromboli", SIRMAR, NAVE, 45, DAILY),
  r("salina", "filicudi", SIRMAR, NAVE, 60, FEW),
  r("filicudi", "alicudi", SIRMAR, NAVE, 45, FEW),
  r("lipari", "panarea", SIRMAR, NAVE, 100, DAILY),
  r("lipari", "stromboli", SIRMAR, NAVE, 150, DAILY),

  r("trapani", "favignana", SIRMAR, NAVE, 60, DAILY),
  r("trapani", "levanzo", SIRMAR, NAVE, 80, DAILY),
  r("trapani", "marettimo", SIRMAR, NAVE, 120, DAILY),
  r("trapani", "pantelleria", SIRMAR, NAVE, 420, FEW),

  r("porto-empedocle", "lampedusa", SIRMAR, NAVE, 480, DAILY),
  r("porto-empedocle", "linosa", SIRMAR, NAVE, 360, DAILY),
  r("lampedusa", "linosa", SIRMAR, NAVE, 180, DAILY),

  r("palermo", "ustica", SIRMAR, NAVE, 150, DAILY),
];

const withReverse = (list) => {
  const seen = new Set();
  return list.flatMap((route) => {
    const pairs = [
      [route.from, route.to],
      [route.to, route.from],
    ];
    return pairs
      .filter(([from, to]) => {
        const key = `${from}|${to}|${route.operator}|${route.means}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map(([from, to]) => ({ ...route, from, to }));
  });
};

export const ROUTES = withReverse(BASE);

export const PORT_GROUPS = ["Sicilia", "Calabria", "Isole Eolie", "Isole Egadi", "Ustica", "Pantelleria", "Isole Pelagie"];