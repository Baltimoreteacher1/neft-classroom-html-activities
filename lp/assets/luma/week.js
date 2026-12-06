// Luma "Plan our week": the family picks the child's grade, how many minutes a day they have and a time of day, and
// Luma builds five days of short activities from the reviewed activity bank, rotating the goals (talk, listen, read,
// write, words, math) so the week feels varied. The plan is the same all week (it is built from the week number, not
// stored), can be printed for the fridge, and can go into the phone's calendar as five reminders (an .ics file made on
// this device). Nothing is sent.
// ctx: { lang, mode, stage, prefs, save(), say, open(action), onExit }
import { ACTIVITIES } from "./activities.js";
import { GRADES, pick } from "./contract.js";
import { iconSvg } from "./icons.js";
import { el, printStage, put, t } from "./ui.js";

export const WEEK_MINUTES = [3, 5, 10, 15];
export const WEEK_TIMES = ["07:30", "15:30", "17:00", "18:30", "19:30", "20:00"];
const GOAL_ORDER = ["talk", "read", "words", "listen", "write", "math"];
const DAYS = [
  { en: "Monday", es: "Lunes" },
  { en: "Tuesday", es: "Martes" },
  { en: "Wednesday", es: "Miércoles" },
  { en: "Thursday", es: "Jueves" },
  { en: "Friday", es: "Viernes" },
];

/** Week number since 2026-01-05 (a Monday): the plan rotates weekly and stays the same within a week. */
export const weekNumber = (d = new Date()) =>
  Math.max(
    0,
    Math.floor(
      (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 5)) / 604800000,
    ),
  );

/**
 * Five activities for the week: fit the grade and the minutes, prefer a different goal each day, never repeat an
 * activity. Fewer than five come back only when the bank has fewer that fit.
 */
export function planWeek({ grade = "", minutes = 10, week = 0 } = {}) {
  const forGrade = ACTIVITIES.filter((a) => !grade || a.grades.includes(grade));
  // Fit the time first; when too few fit, add the next shortest so the week is still full.
  const fits = forGrade.filter((a) => a.minutes <= minutes);
  const longer = forGrade.filter((a) => a.minutes > minutes).sort((a, b) => a.minutes - b.minutes);
  const pool = fits.length >= 5 ? fits : [...fits, ...longer.slice(0, 5 - fits.length)];
  const goals = GOAL_ORDER.map((_, i) => GOAL_ORDER[(i + week) % GOAL_ORDER.length]);
  const used = new Set();
  const out = [];
  for (let day = 0; out.length < 5 && day < 15; day++) {
    const goal = goals[day % goals.length];
    const options = pool.filter((a) => !used.has(a.id) && (day >= goals.length || a.goal === goal));
    if (!options.length) continue;
    const a = options[(week + day) % options.length];
    used.add(a.id);
    out.push(a);
  }
  return out;
}

const pad = (n) => String(n).padStart(2, "0");
const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const icsText = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
/** The Monday of the week to plan: this week, or next week from Saturday on. */
export function planMonday(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dow = d.getDay(); // 0 Sunday
  const back = dow === 0 ? -1 : dow === 6 ? -2 : dow - 1;
  d.setDate(d.getDate() - back);
  return d;
}
/** Five timed reminders (floating local time, 15 minutes long; RFC 5545), built on this device. */
export function weekIcs(plan, { time = "18:30", lang = "en", now = new Date() } = {}) {
  const [hh, mm] = time.split(":").map(Number);
  const mon = planMonday(now);
  const dt = (d, h, m) => `${stamp(d)}T${pad(h)}${pad(m)}00`;
  const made = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const events = plan.flatMap((a, i) => {
    const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    const end = new Date(
      d.getFullYear(),
      d.getMonth(),
      d.getDate(),
      hh,
      mm + Math.max(15, a.minutes),
    );
    return [
      "BEGIN:VEVENT",
      `UID:${stamp(d)}-${a.id}@thelanguagepage.com`,
      `DTSTAMP:${made}`,
      `DTSTART:${dt(d, hh, mm)}`,
      `DTEND:${dt(end, end.getHours(), end.getMinutes())}`,
      `SUMMARY:${icsText(`Luma: ${pick(a.title, lang)} (${a.minutes} min)`.slice(0, 120))}`,
      `DESCRIPTION:${icsText(pick(a.why, lang).slice(0, 300))}`,
      "END:VEVENT",
    ];
  });
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Language Page//Luma//EN",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

const W = {
  title: { en: "Plan our week", es: "Planear nuestra semana" },
  intro: {
    en: "Tell me your child's grade and how much time you have. I'll make a week of short activities you can print or put in your phone's calendar.",
    es: "Dígame el grado de su hijo o hija y cuánto tiempo tiene. Yo hago una semana de actividades cortas que puede imprimir o poner en el calendario de su teléfono.",
  },
  grade: { en: "Grade", es: "Grado" },
  any: { en: "Any grade", es: "Cualquier grado" },
  minutes: { en: "Minutes a day", es: "Minutos al día" },
  time: { en: "Reminder time", es: "Hora del recordatorio" },
  make: { en: "Make our week", es: "Hacer nuestra semana" },
  week: { en: "Our week", es: "Nuestra semana" },
  start: { en: "Start", es: "Empezar" },
  print: { en: "Print for the fridge", es: "Imprimir para el refrigerador" },
  cal: { en: "Add to my calendar", es: "Agregar a mi calendario" },
  calNote: {
    en: "The calendar file is made on this phone or computer. Open it to add five reminders.",
    es: "El archivo del calendario se hace en este teléfono o computadora. Ábralo para agregar cinco recordatorios.",
  },
  min: { en: "{n} min", es: "{n} min" },
  change: { en: "Change", es: "Cambiar" },
  sheet: { en: "Our English week with Luma", es: "Nuestra semana de inglés con Luma" },
};
const w = (k, l, v = {}) => pick(W[k], l).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
const ico = (n) => el("span.luma-ico", { svg: iconSvg(n), "aria-hidden": "true" });

export function openWeek(ctx, st = {}) {
  const { stage, lang, mode, prefs } = ctx;
  const l = mode === "english" ? "en" : lang;
  const choice = { grade: prefs?.grade || "", minutes: 10, time: "18:30", ...st };

  const field = (id, label, opts, key, fmt = (v) => v) => {
    const s = el(
      "select.luma-select",
      {
        id: `luma-week-${id}`,
        on: { change: () => (choice[key] = key === "minutes" ? Number(s.value) : s.value) },
      },
      opts.map((v) =>
        el(
          "option",
          { value: String(v), selected: String(v) === String(choice[key]) ? true : null },
          fmt(v),
        ),
      ),
    );
    return el("div.luma-field", {}, el("label", { for: s.id, text: label }), s);
  };

  function form() {
    const heading = el("h3", { tabindex: "-1" }, ico("calendar"), w("title", l));
    put(
      stage,
      heading,
      el("p.luma-muted", { text: w("intro", l) }),
      el(
        "div.luma-rep-grid",
        {},
        field("grade", w("grade", l), ["", ...GRADES], "grade", (v) => v || w("any", l)),
        field("min", w("minutes", l), WEEK_MINUTES, "minutes", (v) => w("min", l, { n: v })),
        field("time", w("time", l), WEEK_TIMES, "time"),
      ),
      el(
        "div.luma-row",
        {},
        el(
          "button.luma-btn.luma-primary",
          { type: "button", on: { click: show } },
          ico("spark"),
          w("make", l),
        ),
        el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
      ),
    );
    heading.focus();
  }

  function show() {
    if (choice.grade && prefs && prefs.grade !== choice.grade) {
      prefs.grade = choice.grade; // the grade is already a saved preference; nothing else about the plan is kept
      ctx.save?.();
    }
    const plan = planWeek({ grade: choice.grade, minutes: choice.minutes, week: weekNumber() });
    const calBtn = el("button.luma-btn", { type: "button" }, ico("calendar"), w("cal", l));
    calBtn.addEventListener("click", () => {
      const url = URL.createObjectURL(
        new Blob([weekIcs(plan, { time: choice.time, lang: l })], { type: "text/calendar" }),
      );
      const a = el("a", { href: url, download: "luma-family-week.ics", hidden: true });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    });
    const heading = el("h3", { tabindex: "-1" }, ico("calendar"), w("week", l));
    put(
      stage,
      el("p.luma-print-only.luma-week-sheet-title", { text: w("sheet", l) }),
      heading,
      el(
        "ol.luma-week",
        {},
        plan.map((a, i) =>
          el(
            "li.luma-week-day",
            { "data-activity": a.id },
            el("span.luma-week-name", { text: pick(DAYS[i], l) }),
            el(
              "span.luma-week-text",
              {},
              el("strong", { text: pick(a.title, l) }),
              el("span.luma-chip", { text: w("min", l, { n: a.minutes }) }),
              el("span", { text: pick(a.why, l) }),
            ),
            el(
              "button.luma-btn.luma-week-go",
              {
                type: "button",
                on: { click: () => ctx.open?.({ type: "together", activity: a.id }) },
              },
              w("start", l),
            ),
          ),
        ),
      ),
      el(
        "div.luma-row",
        {},
        el(
          "button.luma-btn.luma-primary",
          { type: "button", on: { click: printStage } },
          ico("print"),
          w("print", l),
        ),
        calBtn,
        el("button.luma-btn", { type: "button", on: { click: form } }, w("change", l)),
      ),
      el("p.luma-muted", { text: w("calNote", l) }),
    );
    heading.focus();
  }

  form();
  ctx.say?.(W.intro, "explaining");
  return null;
}
