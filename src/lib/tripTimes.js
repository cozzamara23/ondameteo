const LIBERTY_URL = "https://www.libertylines.it/orari-tariffe/";
const SIRMAR_URL = "https://www.carontetourist.it/it/isole-sicilia/orari";

const VALID_FROM = "1 novembre 2026";

const milazzoLipari = {
  from: "Milazzo",
  to: "Lipari",
  validFrom: VALID_FROM,
  operators: [
    {
      operator: "Liberty Lines",
      means: "Aliscafo",
      url: LIBERTY_URL,
      times: [
        "06:45",
        "07:30",
        "08:30",
        "10:30",
        "12:30",
        "13:30",
        "14:00",
        "14:30",
        "15:00",
        "15:30",
        "17:15",
        "18:30",
        "19:15",
      ],
    },
    {
      operator: "Siremar",
      means: "Nave",
      url: SIRMAR_URL,
      runs: [
        { time: "06:30", days: "Lun · Gio · Ven" },
        { time: "07:00", days: "Tutti i giorni tranne la domenica" },
        { time: "09:30", days: "Tutti i giorni" },
        { time: "12:30", days: "Lunedì" },
        { time: "21:00", days: "Da lunedì a venerdì" },
      ],
    },
  ],
};

const lipariMilazzo = {
  from: "Lipari",
  to: "Milazzo",
  validFrom: VALID_FROM,
  operators: [
    {
      operator: "Liberty Lines",
      means: "Aliscafo",
      url: LIBERTY_URL,
      times: [
        "06:50",
        "08:10",
        "08:35",
        "09:20",
        "11:05",
        "11:50",
        "12:55",
        "13:50",
        "15:10",
        "17:00",
        "17:40",
        "17:55",
        "18:40",
        "19:10",
      ],
    },
    {
      operator: "Siremar",
      means: "Nave",
      url: SIRMAR_URL,
      runs: [
        { time: "01:55", days: "Da lunedì a venerdì" },
        { time: "07:00", days: "Tutti i giorni tranne il mercoledì" },
        { time: "10:45", days: "Lunedì" },
        { time: "11:20", days: "Lunedì" },
        { time: "11:50", days: "Venerdì" },
        { time: "14:20", days: "Martedì · Giovedì" },
        { time: "14:30", days: "Lun · Mer · Ven · Sab · Dom" },
        { time: "16:20", days: "Giovedì" },
        { time: "16:30", days: "Giovedì" },
        { time: "16:45", days: "Tutti i giorni tranne la domenica" },
      ],
    },
  ],
};

const TIMETABLES = {
  "milazzo-lipari": milazzoLipari,
  "lipari-milazzo": lipariMilazzo,
};

export const getTripTimes = (fromId, toId) => TIMETABLES[`${fromId}-${toId}`] || null;