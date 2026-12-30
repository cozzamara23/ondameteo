// Report PDF disegnato direttamente con jsPDF (testo vero, non screenshot):
// impaginazione pulita, a tutta larghezza, che va a capo da sola tra le pagine.
// I testi seguono la lingua scelta nell'app.
import {
  beaufortFull,
  dateLabel,
  dayFullLabel,
  dayLabel,
  dirLabel,
  douglas,
  douglasLabel,
  fmt,
  hourLabel,
  kmh,
  seaRating,
  weatherInfo,
} from "@/lib/seaFormat";
import { addDays, departuresForDay, isEolieArea, markBest } from "@/lib/travelAdvice";
import { getLang, localeOf, meansLabel, stampLabel, tr } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";
import { TABLE_SLOTS, loadSpotTable, waveTone, windTone } from "@/lib/spotTable";

const A4_W = 595.28;
const A4_H = 841.89;
const M = 34;
const HEADER_H = 60;
const FOOTER_H = 34;
const W = A4_W - M * 2;
const TOP = M + HEADER_H;
const BOTTOM = A4_H - M - FOOTER_H;

const C = {
  bg: [244, 241, 234],
  card: [251, 250, 246],
  fg: [22, 32, 44],
  muted: [108, 114, 120],
  faint: [150, 150, 150],
  border: [221, 215, 204],
  primary: [56, 119, 122],
  accent: [15, 94, 130],
  wave: [15, 94, 130],
  waveFill: [214, 229, 236],
  swell: [122, 170, 160],
  todayRow: [232, 240, 243],
  best: [221, 238, 228],
};

const TONE = {
  emerald: { fg: [46, 125, 91], bg: [221, 238, 228] },
  emeraldStrong: { fg: [255, 255, 255], bg: [46, 125, 91] },
  cyan: { fg: [15, 94, 130], bg: [220, 235, 242] },
  amber: { fg: [160, 105, 25], bg: [246, 232, 201] },
  rose: { fg: [180, 50, 40], bg: [247, 221, 214] },
  slate: { fg: [96, 100, 106], bg: [232, 228, 219] },
  outline: { fg: [120, 120, 120], bg: [255, 255, 255] },
};

// Logo dell'onda (lo stesso della barra in alto del sito).
const LOGO_URL = `${import.meta.env.BASE_URL}images/logo.svg`;
let logoCache = null;

// Scarica il logo SVG e lo converte in PNG: jsPDF riceve così un'immagine
// nel formato dichiarato e può inserirla correttamente in ogni pagina.
async function loadLogo() {
  if (logoCache) return logoCache;
  try {
    const res = await fetch(LOGO_URL, { mode: "cors" });
    if (!res.ok) return null;
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    try {
      logoCache = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            canvas.width = 512;
            canvas.height = 512;
            const context = canvas.getContext("2d");
            if (!context) return reject(new Error("Canvas non disponibile"));
            context.drawImage(img, 0, 0, 512, 512);
            resolve(canvas.toDataURL("image/png"));
          } catch (error) {
            reject(error);
          }
        };
        img.onerror = reject;
        img.src = objectUrl;
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
    return logoCache;
  } catch (e) {
    return null;
  }
}

const STATUS_TONE = { sospeso: "rose", confermato: "emerald", incerto: "amber", info: "slate" };
// Nel PDF bastano le ultime comunicazioni: quelle più vecchie allungano solo il documento.
const MAX_NOTICES = 3;

// Tabella vento e onde ogni 3 ore: le due località del riquadro.
const TABLE_SPOTS = ["lipari", "milazzo"];
const TYPES = ["aliscafo", "nave", "misto", "generale"];

// Messaggi promozionali o di eventi: non servono a chi viaggia, li tolgo dal PDF.
const PROMO = /satispay|promo ?code|promocode|codice sconto|bonus|mercatino|scarica l'app|iscriviti|offerta/i;
const isPromo = (post) =>
  (!post.status || post.status === "info") && PROMO.test(`${post.headline || ""} ${post.text || ""}`);

// I font standard del PDF non hanno emoji e simboli speciali: li converto o li tolgo.
export function clean(value) {
  return String(value ?? "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/[–—−]/g, "-")
    .replace(/[‘’‛]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/…/g, "...")
    .replace(/€/g, "EUR")
    .replace(/→/g, "-")
    .replace(/•/g, "·")
    .replace(/œ/g, "oe")
    .replace(/[^\n\x20-\x7e\xa0-\xff]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const romeDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Rome",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Il giudizio sulle corse arriva con l'etichetta italiana: lo riporto alla lingua scelta.
function outlookText(outlook) {
  for (let i = 0; i <= 4; i++) if (tr(`outlook.${i}`, null, "it") === outlook?.label) return tr(`outlook.${i}`);
  return outlook?.label || "";
}

// Separa titolo e testo di un messaggio Telegram senza ripetere le stesse righe.
function splitPost(post) {
  const lines = clean(post.text)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const hl = clean(post.headline).replace(/\s+/g, " ").trim();
  if (!lines.length) return { title: hl, body: "" };

  let acc = "";
  let i = 0;
  while (i < lines.length && acc.length < hl.length) {
    acc = `${acc} ${lines[i]}`.replace(/\s+/g, " ").trim();
    i += 1;
  }
  if (hl && acc.startsWith(hl)) return { title: acc, body: lines.slice(i).join("\n") };
  return { title: lines[0], body: lines.slice(1).join("\n") };
}

export async function buildReportPdf({ report, narrative, eoltravel, place, selected = [] }) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const logo = await loadLogo();
  const lang = getLang();
  const t = (key, vars) => tr(key, vars, lang);
  const sel = new Set(selected);
  const current = report?.current || {};
  const stamp = new Intl.DateTimeFormat(localeOf(lang), {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Rome",
  }).format(new Date());
  const kmhText = (kn) => `${fmt(kmh(kn), 0)} km/h`;

  const titles = [];
  let started = false;
  let curTitle = "";
  let y = TOP;

  // ---------- strumenti di base ----------
  const font = (size, style = "normal", color = C.fg) => {
    pdf.setFont("helvetica", style);
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
  };

  const newPage = (title) => {
    if (started) pdf.addPage("a4", "portrait");
    started = true;
    pdf.setFillColor(...C.bg);
    pdf.rect(0, 0, A4_W, A4_H, "F");
    titles.push(title);
    y = TOP;
  };

  const startGroup = (title) => {
    curTitle = title;
    if (!started || y > TOP + 1) newPage(title);
    else titles[titles.length - 1] = title;
  };

  const ensure = (h) => {
    if (y + h > BOTTOM) newPage(curTitle);
  };

  const line = (x1, y1, x2, y2, color = C.border, width = 0.5) => {
    pdf.setDrawColor(...color);
    pdf.setLineWidth(width);
    pdf.line(x1, y1, x2, y2);
  };

  const chip = (label, x, baseline, tone, { size = 7, align = "left" } = {}) => {
    const tn = TONE[tone] || TONE.slate;
    const text = clean(label);
    font(size, "bold", tn.fg);
    const w = pdf.getTextWidth(text) + 10;
    const h = size + 6;
    const x0 = align === "right" ? x - w : x;
    pdf.setFillColor(...tn.bg);
    if (tone === "outline") {
      pdf.setDrawColor(...C.border);
      pdf.setLineWidth(0.6);
      pdf.roundedRect(x0, baseline - size - 1.5, w, h, h / 2, h / 2, "FD");
    } else {
      pdf.roundedRect(x0, baseline - size - 1.5, w, h, h / 2, h / 2, "F");
    }
    font(size, "bold", tn.fg);
    pdf.text(text, x0 + 5, baseline);
    return w;
  };

  // Testo su una riga che non deve superare la larghezza della colonna.
  const fit = (text, maxW) => {
    let s = clean(text);
    if (pdf.getTextWidth(s) <= maxW) return s;
    while (s.length > 1 && pdf.getTextWidth(`${s}...`) > maxW) s = s.slice(0, -1);
    return `${s.trim()}...`;
  };

  const paragraph = (str, { size = 9.5, style = "normal", color = C.fg, lh = 1.4, gap = 6, maxLines, indent = 0 } = {}) => {
    const text = clean(str);
    if (!text) return;
    font(size, style, color);
    let lines = pdf.splitTextToSize(text, W - indent);
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = `${lines[maxLines - 1].replace(/\s*\S*$/, "")} ...`;
    }
    const lineH = size * lh;
    lines.forEach((ln) => {
      ensure(lineH);
      font(size, style, color);
      pdf.text(ln, M + indent, y + size);
      y += lineH;
    });
    y += gap;
  };

  const sectionTitle = (title, sub) => {
    ensure(54);
    if (y > TOP + 1) y += 10;
    font(14, "bold", C.fg);
    pdf.text(clean(title), M, y + 12);
    const tw = pdf.getTextWidth(clean(title));
    if (sub) {
      font(8, "normal", C.muted);
      pdf.text(fit(sub, W - tw - 16), M + W, y + 12, { align: "right" });
    }
    y += 18;
    line(M, y, M + W, y, C.border, 0.6);
    y += 8;
  };

  // ---------- 1. altezza onda ----------
  const hero = () => {
    const r = seaRating({ waveHeight: current.waveHeight, windSpeed: current.windSpeed });
    font(9.5, "italic", C.fg);
    const advice = pdf.splitTextToSize(clean(r.advice), W - 32);
    const h = 104 + advice.length * 12.5 + 10;
    ensure(h);

    pdf.setFillColor(...C.card);
    pdf.setDrawColor(...C.border);
    pdf.setLineWidth(0.6);
    pdf.roundedRect(M, y, W, h, 12, 12, "FD");

    const x = M + 16;
    font(7.5, "bold", C.muted);
    pdf.text(clean(t("wave.height")).toUpperCase(), x, y + 20);
    const big = fmt(current.waveHeight, 1);
    font(46, "bold", C.fg);
    pdf.text(big, x, y + 64);
    const bw = pdf.getTextWidth(big);
    font(15, "normal", C.muted);
    pdf.text("m", x + bw + 5, y + 64);

    // Forza del mare (scala Douglas), accanto all'altezza dell'onda.
    const force = douglas(current.waveHeight);
    if (force != null) {
      const fx = Math.max(x + 104, x + bw + 24);
      font(7.5, "bold", C.muted);
      pdf.text(clean(tx("sea.forceTitle", null, lang)).toUpperCase(), fx, y + 20);
      font(46, "bold", C.fg);
      pdf.text(String(force), fx, y + 64);
      const nx = fx + pdf.getTextWidth(String(force)) + 5;
      const nameW = M + 206 - nx;
      const name = clean(douglasLabel(current.waveHeight));
      let size = 10;
      font(size, "bold", C.fg);
      while (size > 6 && Math.max(...name.split(" ").map((w) => pdf.getTextWidth(w))) > nameW) {
        size -= 0.5;
        font(size, "bold", C.fg);
      }
      const nameLines = pdf.splitTextToSize(name, nameW);
      nameLines.forEach((ln, i) => pdf.text(ln, nx, y + 64 - (nameLines.length - 1 - i) * (size + 1.5)));
    }

    chip(t("fc.travel", { label: r.label }), x, y + 86, r.tone, { size: 8 });

    const bft = beaufortFull(current.windSpeed);
    const stats = [
      [t("dial.caption"), dirLabel(current.waveDirection)],
      [t("stat.period"), `${fmt(current.wavePeriod, 1)} s`],
      [
        t("chart.swell"),
        `${fmt(current.swellHeight, 1)} m · ${t("om.swellHint", { p: fmt(current.swellPeriod, 1), d: dirLabel(current.swellDirection) })}`,
      ],
      [t("stat.wind"), `${kmhText(current.windSpeed)} ${dirLabel(current.windDirection)}${bft ? ` · ${bft}` : ""}`],
      [t("stat.water"), `${fmt(current.waterTemp, 1)} °C`],
      [t("stat.air"), `${fmt(current.airTemp, 0)} °C · ${weatherInfo(current.weatherCode).label}`],
    ];
    const sx = M + 210;
    const colW = (W - 210 - 16) / 2;
    stats.forEach(([k, v], i) => {
      const cx = sx + (i % 2) * colW;
      const cy = y + 20 + Math.floor(i / 2) * 27;
      font(7, "bold", C.muted);
      pdf.text(clean(k).toUpperCase(), cx, cy);
      font(10.5, "bold", C.fg);
      pdf.text(fit(v, colW - 8), cx, cy + 12.5);
    });

    line(x, y + 99, M + W - 16, y + 99);
    font(9.5, "italic", C.fg);
    advice.forEach((ln, i) => pdf.text(ln, x, y + 114 + i * 12.5));
    y += h;
  };

  // ---------- 2. grafico ----------
  const chart = () => {
    const hourly = report?.hourly || [];
    const key = String(report?.updatedAt || "").slice(0, 13);
    const start = Math.max(0, hourly.findIndex((h) => String(h.time).slice(0, 13) === key));
    const data = hourly.slice(start, start + 25);
    if (!data.some((d) => d.waveHeight != null)) return;

    sectionTitle(t("chart.next24"), t("chart.metres"));
    const H = 104;
    ensure(H + 32);
    const x0 = M + 34;
    const x1 = M + W - 4;
    const y0 = y + 4;
    const y1 = y + H;
    const values = data.flatMap((d) => [d.waveHeight, d.swellHeight]).filter((v) => v != null);
    // Scala con passi "tondi" (0,25 / 0,5 / 1 m).
    const maxV = Math.max(...values);
    const step = maxV <= 1 ? 0.25 : maxV <= 2 ? 0.5 : 1;
    const top = Math.max(step * 2, Math.ceil(maxV / step) * step);
    const ticks = Math.round(top / step);
    const X = (i) => x0 + ((x1 - x0) * i) / Math.max(1, data.length - 1);
    const Y = (v) => y1 - ((y1 - y0) * v) / top;
    const tick = (v) => fmt(v, Number.isInteger(v) ? 0 : Number.isInteger(v * 2) ? 1 : 2);

    for (let k = 0; k <= ticks; k++) {
      const v = step * k;
      line(x0, Y(v), x1, Y(v), C.border, 0.4);
      font(7.5, "normal", C.muted);
      pdf.text(`${tick(v)} m`, x0 - 6, Y(v) + 2.5, { align: "right" });
    }

    const pts = data.map((d, i) => (d.waveHeight == null ? null : [X(i), Y(d.waveHeight)])).filter(Boolean);
    if (pts.length > 1) {
      const poly = [[pts[0][0], y1], ...pts, [pts[pts.length - 1][0], y1]];
      const deltas = poly.slice(1).map((p, i) => [p[0] - poly[i][0], p[1] - poly[i][1]]);
      pdf.setFillColor(...C.waveFill);
      pdf.lines(deltas, poly[0][0], poly[0][1], [1, 1], "F", true);
      pdf.setDrawColor(...C.wave);
      pdf.setLineWidth(2);
      for (let i = 1; i < pts.length; i++) pdf.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    }

    const swell = data.map((d, i) => (d.swellHeight == null ? null : [X(i), Y(d.swellHeight)])).filter(Boolean);
    if (swell.length > 1) {
      pdf.setDrawColor(...C.swell);
      pdf.setLineWidth(1.3);
      pdf.setLineDashPattern([4, 3], 0);
      for (let i = 1; i < swell.length; i++) pdf.line(swell[i - 1][0], swell[i - 1][1], swell[i][0], swell[i][1]);
      pdf.setLineDashPattern([], 0);
    }

    data.forEach((d, i) => {
      if (i % 3 !== 0) return;
      line(X(i), y1, X(i), y1 + 3, C.border, 0.5);
      font(7.5, "normal", C.muted);
      pdf.text(hourLabel(d.time), X(i), y1 + 12, { align: "center" });
    });

    const ly = y1 + 24;
    pdf.setDrawColor(...C.wave);
    pdf.setLineWidth(2);
    pdf.line(x0, ly - 3, x0 + 18, ly - 3);
    font(8, "normal", C.fg);
    const totalLabel = clean(t("chart.total"));
    pdf.text(totalLabel, x0 + 24, ly);
    const sx = x0 + 24 + pdf.getTextWidth(totalLabel) + 18;
    pdf.setDrawColor(...C.swell);
    pdf.setLineWidth(1.3);
    pdf.setLineDashPattern([4, 3], 0);
    pdf.line(sx, ly - 3, sx + 18, ly - 3);
    pdf.setLineDashPattern([], 0);
    pdf.text(clean(t("chart.swell")), sx + 24, ly);
    y = ly + 4;
  };

  // ---------- 3. previsioni ----------
  const forecast = () => {
    const upd = report?.updatedAt ? t("fc.updated", { t: String(report.updatedAt).slice(11, 16) }) : "";
    sectionTitle(t("fc.title"), [upd, place].filter(Boolean).join(" · "));
    String(narrative || "")
      .split(/\n\n+/)
      .forEach((p) => paragraph(p, { size: 9.5, lh: 1.36, gap: 5 }));
  };

  // ---------- 4. prossimi 7 giorni ----------
  const week = () => {
    const daily = (report?.daily || []).slice(0, 7);
    if (!daily.length) return;
    sectionTitle(t("wk.title"), t("wk.sub"));
    // Se lo spazio rimasto basta quasi, stringo le righe invece di mandare la tabella a pagina nuova.
    let rowH = 20;
    const room = BOTTOM - y - 16;
    if (room < rowH * daily.length && room >= 15 * daily.length) rowH = Math.floor(room / daily.length);
    ensure(16 + rowH * daily.length);

    const cols = [
      [t("wk.day"), 70],
      [t("wk.weather"), 88],
      [t("wk.maxWave"), 56],
      [t("stat.period"), 48],
      [t("stat.wind"), 74],
      [t("stat.air"), 56],
      [t("stat.water"), 42],
      [t("wk.forTravel"), W - 434],
    ];
    font(7, "bold", C.muted);
    let cx = M;
    cols.forEach(([label, w]) => {
      pdf.text(fit(clean(label).toUpperCase(), w - 6), cx + 4, y + 9);
      cx += w;
    });
    y += 14;
    line(M, y, M + W, y, C.border, 0.6);

    const base = Math.round(rowH / 2 + 3.5);
    daily.forEach((d, i) => {
      ensure(rowH);
      if (i === 0) {
        pdf.setFillColor(...C.todayRow);
        pdf.rect(M, y, W, rowH, "F");
      }
      const r = seaRating({ waveHeight: d.waveHeightMax, windSpeed: d.windMax });
      const cells = [
        [`${dayLabel(d.date)} ${dateLabel(d.date)}`, "bold"],
        [weatherInfo(d.weatherCode).label, "normal"],
        [`${fmt(d.waveHeightMax, 1)} m`, "bold"],
        [`${fmt(d.wavePeriodMax, 1)} s`, "normal"],
        [`${kmhText(d.windMax)} ${d.windDirection != null ? dirLabel(d.windDirection) : ""}`, "normal"],
        [`${fmt(d.airMin, 0)}° / ${fmt(d.airMax, 0)}°`, "normal"],
        [`${fmt(d.waterMax, 0)}°`, "normal"],
      ];
      let x = M;
      cells.forEach(([text, style], c) => {
        font(9, style, C.fg);
        pdf.text(fit(text, cols[c][1] - 6), x + 4, y + base);
        x += cols[c][1];
      });
      if (r.level != null) chip(r.label, x + 4, y + base, r.tone, { size: 7.5 });
      y += rowH;
      line(M, y, M + W, y, C.border, 0.4);
    });
    y += 4;
  };

  // ---------- 5. quando partire ----------
  const canTravel = isEolieArea(report?.place) && current.waveHeight != null;

  const departures = () => {
    const hourly = report?.hourly || [];
    const nowKey = String(report?.updatedAt || "");
    const today = nowKey.slice(0, 10);
    const nowTime = nowKey.slice(11, 16);
    if (!today) return;

    sectionTitle(t("tp.title"), t("pdf.depSub"));
    paragraph(t("pdf.depIntro"), { size: 9, color: C.muted, gap: 2 });

    const colW = (W - 18) / 2;
    [today, addDays(today, 1)].forEach((date, di) => {
      const legs = departuresForDay(hourly, date).map((leg) => {
        const list = di === 0 && nowTime ? leg.departures.filter((d) => d.time >= nowTime) : leg.departures;
        return { ...leg, departures: markBest(list) };
      });
      const rows = Math.max(0, ...legs.map((l) => l.departures.length));

      ensure(56);
      y += 10;
      font(11.5, "bold", C.fg);
      pdf.text(clean(`${di === 0 ? t("pdf.today") : t("pdf.tomorrow")}, ${dayFullLabel(date)} ${dateLabel(date)}`), M, y + 11);
      y += 20;

      const head = () => {
        legs.forEach((leg, li) => {
          const cx = M + li * (colW + 18);
          font(9, "bold", C.accent);
          pdf.text(clean(t("tp.legFromTo", { from: leg.from, to: leg.to })), cx, y + 9);
          line(cx, y + 13, cx + colW, y + 13, C.border, 0.5);
        });
        y += 18;
      };
      head();

      if (!rows) {
        paragraph(di === 0 ? t("tp.noneTodayShort") : t("tp.none"), { size: 9, color: C.muted });
        return;
      }

      for (let r = 0; r < rows; r++) {
        const rowH = 16;
        if (y + rowH > BOTTOM) {
          newPage(curTitle);
          head();
        }
        legs.forEach((leg, li) => {
          const cx = M + li * (colW + 18);
          const d = leg.departures[r];
          if (!d) {
            if (r === 0) {
              font(9, "normal", C.muted);
              pdf.text(clean(t("tp.noneShort")), cx, y + 11);
            }
            return;
          }
          if (d.best) {
            pdf.setFillColor(...C.best);
            pdf.roundedRect(cx - 4, y + 0.5, colW + 8, rowH - 1, 4, 4, "F");
          }
          font(9.5, "bold", C.fg);
          pdf.text(d.time, cx, y + 11.5);
          font(8.5, "normal", C.fg);
          pdf.text(fit(meansLabel(d.means, {}, lang), 62), cx + 32, y + 11.5);
          font(8, "normal", C.muted);
          pdf.text(
            d.waveHeight != null ? `${fmt(d.waveHeight, 1)} m · ${kmhText(d.windSpeed)}` : clean(t("tp.na")),
            cx + 98,
            y + 11.5,
          );
          if (d.best) chip(t("tp.recommended"), cx + colW, y + 11.5, "emeraldStrong", { size: 6.5, align: "right" });
          else if (d.outlook) chip(outlookText(d.outlook), cx + colW, y + 11.5, d.outlook.tone, { size: 6.5, align: "right" });
        });
        y += rowH;
      }
    });

    y += 8;
    paragraph(`${t("tp.foot")}${t("tp.subjectToChange")}`, { size: 8, color: C.muted, gap: 2 });
  };

  // ---------- 6. condizioni attuali ----------
  const extras = () => {
    const sunset = report?.daily?.[0]?.sunset;
    sectionTitle(t("blk.dati"));
    const items = [
      [t("om.waterTemp"), `${fmt(current.waterTemp, 1)} °C`],
      [t("om.airTemp"), `${fmt(current.airTemp, 1)} °C`],
      [t("om.humidityLabel"), current.humidity != null ? `${fmt(current.humidity, 0)} %` : "-"],
      [t("stat.wind"), `${kmhText(current.windSpeed)} ${dirLabel(current.windDirection)}`],
      [t("om.gustsLabel"), current.windGusts != null ? kmhText(current.windGusts) : "-"],
      [t("om.swell"), `${fmt(current.swellHeight, 1)} m · ${fmt(current.swellPeriod, 1)} s`],
      [t("om.pressure"), `${fmt(current.pressure, 0)} hPa`],
      [t("om.cloud"), `${fmt(current.cloudCover, 0)} %`],
      [t("om.sunset"), sunset || "-"],
    ];
    const gap = 10;
    const bw = (W - gap * 2) / 3;
    const bh = 40;
    for (let i = 0; i < items.length; i += 3) {
      ensure(bh + gap);
      items.slice(i, i + 3).forEach(([k, v], j) => {
        const bx = M + j * (bw + gap);
        pdf.setFillColor(...C.card);
        pdf.setDrawColor(...C.border);
        pdf.setLineWidth(0.5);
        pdf.roundedRect(bx, y, bw, bh, 8, 8, "FD");
        font(7, "bold", C.muted);
        pdf.text(clean(k).toUpperCase(), bx + 10, y + 14);
        font(12, "bold", C.fg);
        pdf.text(clean(v), bx + 10, y + 31);
      });
      y += bh + gap;
    }
  };

  // ---------- 7. avvisi Telegram ----------
  const localStamp = (iso, fallback) => (lang === "it" ? fallback : stampLabel(iso, fallback, lang));

  const feed = (title, data) => {
    const items = (data?.items || [])
      .filter((post) => !isPromo(post))
      .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")))
      .slice(0, MAX_NOTICES);
    const updated = localStamp(data?.updatedAt || data?.items?.[0]?.publishedAt, data?.updatedLabel);
    sectionTitle(title, data?.updatedLabel ? t("tg.lastMsg", { t: updated }) : t("tg.channel"));
    if (!items.length) {
      paragraph(t("tg.noFeed"), { size: 9.5, color: C.muted });
      return;
    }
    const todayKey = romeDay.format(new Date());
    items.forEach((post) => {
      const d = post.publishedAt ? new Date(post.publishedAt) : null;
      const old = d && !Number.isNaN(d.getTime()) && romeDay.format(d) !== todayKey;
      const { title: postTitle, body } = splitPost(post);
      font(9, "normal", C.muted);
      const bodyLines = body ? Math.min(8, pdf.splitTextToSize(body, W).length) : 0;
      ensure(Math.min(36 + bodyLines * 12, 140));

      const statusId = STATUS_TONE[post.status] ? post.status : "info";
      const typeId = TYPES.includes(post.type) ? post.type : "generale";
      let cx = M;
      cx += chip(t(`status.${statusId}`), cx, y + 10, old ? "slate" : STATUS_TONE[statusId], { size: 7 }) + 4;
      cx += chip(t(`type.${typeId}`), cx, y + 10, "slate", { size: 7 }) + 4;
      if (old) chip(t("tg.old"), cx, y + 10, "outline", { size: 7 });
      font(8.5, "normal", C.muted);
      pdf.text(clean(localStamp(post.publishedAt, post.timeLabel || "")), M + W, y + 10, { align: "right" });
      y += 16;

      paragraph(postTitle, { size: 10.5, style: "bold", color: old ? C.muted : C.fg, gap: 2, lh: 1.3 });
      if (body) paragraph(body, { size: 9, color: old ? C.faint : C.muted, gap: 3, lh: 1.33, maxLines: 8 });
      line(M, y + 2, M + W, y + 2, C.border, 0.4);
      y += 10;
    });
  };

  // ---------- 8. vento e onde ogni 3 ore ----------
  // Freccia che punta verso dove vanno vento e onde, come nelle tabelle dei bollettini.
  const arrow = (cx, cy, from, color) => {
    if (from == null || Number.isNaN(Number(from))) return;
    const a = ((Number(from) + 180) * Math.PI) / 180;
    const at = (along, side) => [
      cx + Math.sin(a) * along + Math.cos(a) * side,
      cy - Math.cos(a) * along + Math.sin(a) * side,
    ];
    pdf.setFillColor(...color);
    pdf.triangle(...at(5, 0), ...at(-4, 3.2), ...at(-4, -3.2), "F");
  };

  const spotTable = ({ name, slots, source }) => {
    const labelW = 95;
    const rowH = 15;
    const colW = (W - labelW) / TABLE_SLOTS;
    ensure(40 + rowH * 11);
    sectionTitle(name, source);
    if (!slots.length) {
      paragraph(tx("tab.none", null, lang), { size: 9.5, color: C.muted });
      return;
    }
    const x0 = M + labelW;
    const top = y;

    // Giorni: il nome sta sopra le sue colonne, se c'è spazio.
    const days = [];
    slots.forEach((s, i) => {
      const date = String(s.time).slice(0, 10);
      if (days.at(-1)?.date === date) days.at(-1).n += 1;
      else days.push({ date, i, n: 1 });
    });
    days.forEach(({ date, i, n }) => {
      const room = n * colW - 4;
      const long = clean(`${dayFullLabel(date)} ${dateLabel(date)}`);
      const short = clean(`${dayLabel(date)} ${dateLabel(date)}`);
      font(8.5, "bold", C.fg);
      const label = [long, short].find((l) => pdf.getTextWidth(l) <= room);
      if (label) pdf.text(label, x0 + i * colW + 3, y + 10.5);
    });
    y += rowH;

    const number = (v, digits) => (v == null || Number.isNaN(Number(v)) ? "-" : clean(fmt(v, digits)));
    const rows = [
      { label: tx("tab.hour", null, lang), text: (s) => String(s.time).slice(11, 13), style: "bold" },
      { label: tx("tab.windDir", null, lang), arrow: (s) => s.windDirection, color: C.fg },
      { label: `${t("stat.wind")} (km/h)`, text: (s) => number(kmh(s.windSpeed), 0), tone: (s) => s.windSpeed != null && windTone(s.windSpeed) },
      { label: `${t("om.gustsLabel")} (km/h)`, text: (s) => number(kmh(s.windGusts), 0), tone: (s) => s.windGusts != null && windTone(s.windGusts) },
      { label: tx("tab.waveDir", null, lang), arrow: (s) => s.waveDirection, color: C.wave },
      { label: `${tx("tab.wave", null, lang)} (m)`, text: (s) => number(s.waveHeight, 1), tone: (s) => s.waveHeight != null && waveTone(s.waveHeight), style: "bold" },
      { label: `${t("stat.period")} (s)`, text: (s) => number(s.wavePeriod, 0) },
      { label: `${tx("om.rain", null, lang)} (mm)`, text: (s) => (s.rain > 0 ? number(s.rain, 1) : s.rain == null ? "-" : "0") },
      { label: `${t("stat.air")} (°C)`, text: (s) => number(s.airTemp, 0) },
    ].filter((row) => row.arrow || slots.some((s) => row.text(s) !== "-"));

    rows.forEach((row) => {
      font(8, "normal", C.muted);
      pdf.text(fit(row.label, labelW - 6), M, y + 10.5);
      slots.forEach((s, i) => {
        const cx = x0 + i * colW + colW / 2;
        if (row.arrow) {
          arrow(cx, y + rowH / 2, row.arrow(s), row.color);
          return;
        }
        const tone = row.tone && TONE[row.tone(s)];
        if (tone) {
          pdf.setFillColor(...tone.bg);
          pdf.rect(x0 + i * colW + 0.4, y + 1, colW - 0.8, rowH - 2, "F");
        }
        font(7.5, row.style || "normal", tone ? tone.fg : C.fg);
        pdf.text(row.text(s), cx, y + 10.2, { align: "center" });
      });
      y += rowH;
      line(M, y, M + W, y, C.border, 0.3);
    });
    days.slice(1).forEach(({ i }) => line(x0 + i * colW, top, x0 + i * colW, y, C.muted, 0.6));
    y += 10;
  };

  const windTables = (tables) => {
    tables.forEach(spotTable);
    if (tables.some((table) => table.slots.length)) paragraph(tx("tab.legend", null, lang), { size: 8, color: C.muted, gap: 0 });
  };

  // ---------- composizione ----------
  const g1 = ["onde", "grafico", "previsione", "giorni"].filter((id) => sel.has(id));
  if (g1.length) {
    startGroup(t("fc.title"));
    if (sel.has("onde")) hero();
    if (sel.has("grafico")) chart();
    if (sel.has("previsione")) forecast();
    if (sel.has("giorni")) week();
  }

  const travel = sel.has("partenze") && canTravel;
  if (travel || sel.has("dati")) {
    startGroup(travel ? t("tp.title") : t("blk.dati"));
    if (travel) departures();
    if (sel.has("dati")) extras();
  }

  if (sel.has("tabella")) {
    const tables = await Promise.all(TABLE_SPOTS.map(loadSpotTable));
    startGroup(tx("tab.title", null, lang));
    windTables(tables);
  }

  if (sel.has("aliscafi")) {
    startGroup(t("pdf.notices"));
    paragraph(t("pdf.noticesIntro"), { size: 8.5, color: C.muted, gap: 0 });
    if (sel.has("aliscafi")) feed("Eoltravel", eoltravel);
  }

  if (!started) throw new Error("Nessuna sezione");

  // Intestazione e piè di pagina su tutte le pagine.
  font(6.6, "normal", C.muted);
  const disclaimer = pdf.splitTextToSize(clean(t("pdf.disclaimer")), W - 44);
  const total = pdf.getNumberOfPages();
  // Misure del logo, mantenendo le proporzioni dell'immagine.
  let logoW = 0;
  const logoH = 34;
  if (logo) {
    try {
      const p = pdf.getImageProperties(logo);
      logoW = Math.min(52, (logoH * p.width) / p.height);
    } catch (e) {
      logoW = 0;
    }
  }
  const textX = logoW ? M + logoW + 8 : M;
  for (let i = 1; i <= total; i++) {
    pdf.setPage(i);
    const titleY = M + 22;
    if (logoW) {
      try {
        pdf.addImage(logo, "PNG", M, titleY - 22, logoW, logoH, "ondameteo-logo", "FAST");
      } catch (e) {
        /* senza logo */
      }
    }
    font(22, "bold", C.fg);
    pdf.text("OndaMeteo", textX, titleY);
    const tw = pdf.getTextWidth("OndaMeteo");
    pdf.setFillColor(...C.primary);
    pdf.circle(textX + tw + 6, titleY - 7, 2.3, "F");
    font(9, "normal", C.muted);
    pdf.text(clean(t("tagline")), textX, titleY + 14);

    font(12, "bold", C.fg);
    pdf.text(clean(titles[i - 1] || ""), M + W, titleY - 2, { align: "right" });
    font(9, "normal", C.muted);
    pdf.text(clean([place, stamp].filter(Boolean).join(" · ")), M + W, titleY + 14, { align: "right" });
    line(M, M + HEADER_H - 12, M + W, M + HEADER_H - 12, C.border, 0.7);

    const base = A4_H - M + 6;
    line(M, base - 24, M + W, base - 24, C.border, 0.5);
    font(6.6, "normal", C.muted);
    pdf.text(disclaimer, M, base - 14, { lineHeightFactor: 1.3 });
    font(8, "bold", C.muted);
    pdf.text(`${i} / ${total}`, M + W, base - 14, { align: "right" });
  }

  pdf.setProperties({ title: `OndaMeteo - ${clean(place) || clean(t("pdf.report"))}`, author: "Nicola Celi" });
  return pdf;
}
