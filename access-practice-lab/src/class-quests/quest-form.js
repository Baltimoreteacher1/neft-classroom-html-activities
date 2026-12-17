// Class Quest form in the teacher's class panel: kind, number, week, an optional name, and the big-screen link.
// The panel shows the class total only. The server takes each student's counts out of the roster.
import { isQuest } from "../../../shared/class-platform/contract.js";
import { el, errorText } from "../class/dom.js";
import { BASE } from "../util.js";
import { weekStart } from "../word-goal.js";
import { KINDS, questOver, weekText } from "./text.js";

const SUGGESTED = { activities: 60, spoken: 40, texts: 40, words: 200 };

export function mountQuestForm(box, { S, api, code, live, reload }) {
  let drawn = "";
  function update(roster) {
    const goal = isQuest(roster.goal) ? roster.goal : null;
    const other = roster.goal && !goal;
    const sig = JSON.stringify([goal, other]);
    if (sig === drawn || box.contains(document.activeElement)) return; // never redraw under the teacher's hands
    drawn = sig;
    const monday = (days) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      return weekStart(d);
    };
    const weeks = [...new Set([...(goal ? [goal.week] : []), monday(0), monday(7)])].sort();
    const dates = (w) => weekText(w, S("en", "es")).join(" – ");
    const kind = el("select", { id: "cqKind" }, Object.entries(KINDS).map(([k, t]) => el("option", { value: k }, S(...t.pick))));
    kind.value = goal?.metric || "activities";
    const target = el("input", { id: "cqTarget", type: "number", min: "1", max: "100000", step: "1", required: true, value: String(goal?.target || SUGGESTED.activities) });
    const week = el("select", { id: "cqWeek" }, weeks.map((w) => el("option", { value: w }, `${dates(w)}${w === monday(0) ? ` (${S("this week", "esta semana")})` : ""}`)));
    week.value = goal && !questOver(goal.week) ? goal.week : monday(0);
    const label = el("input", { id: "cqLabel", maxlength: "60", autocomplete: "off", value: goal?.label || "" });
    let touched = Boolean(goal);
    target.oninput = () => (touched = true);
    kind.onchange = () => {
      if (!touched) target.value = String(SUGGESTED[kind.value]);
    };
    const save = async (next, text) => {
      const res = await api.settings({ goal: next });
      live.textContent = res.ok ? text : errorText(S, res.error);
      status.textContent = live.textContent;
      if (!res.ok) return;
      document.activeElement?.blur?.();
      drawn = "";
      await reload();
      box.querySelector("#cqStatus").textContent = text;
    };
    const status = el("p", { id: "cqStatus", role: "status" });
    box.replaceChildren(
      el("section", { class: "cls-card" },
        el("h4", {}, S("Class quest", "Misión de la clase")),
        el("p", {}, S("One goal for the whole class and one week. Students see the class total and a harbor that fills in. They never see who added what.", "Una meta para toda la clase y una semana. Los estudiantes ven el total de la clase y un puerto que se va llenando. Nunca ven quién sumó qué.")),
        goal
          ? el("p", { "data-cq-now": true }, el("strong", {}, S(`${goal.value} of ${goal.target} ${KINDS[goal.metric].count[0]}`, `${goal.value} de ${goal.target} ${KINDS[goal.metric].count[1]}`)), ` · ${dates(goal.week)}${questOver(goal.week) ? ` · ${S("ended", "terminó")}` : ""}`)
          : other ? el("p", {}, S("A quest replaces the class goal you have now.", "Una misión reemplaza la meta de clase que tienes ahora.")) : null,
        el("form", { onsubmit: (e) => {
          e.preventDefault();
          const n = Number(target.value);
          if (!Number.isInteger(n) || n < 1) return void (status.textContent = S("Type a whole number, 1 or more.", "Escribe un número entero, 1 o más."));
          void save({ metric: kind.value, target: n, label: label.value.trim(), week: week.value }, S("Quest saved.", "Misión guardada."));
        } },
          el("div", { class: "cls-prompt-fields" },
          el("label", { for: "cqKind" }, S("What to count", "Qué contar"), kind),
          el("label", { for: "cqTarget" }, S("Class total to reach", "Total de la clase por alcanzar"), target),
          el("label", { for: "cqWeek" }, S("Week", "Semana"), week),
          el("label", { for: "cqLabel" }, S("Name (optional)", "Nombre (opcional)"), label)),
          el("div", { class: "row-actions" },
            el("button", { type: "submit", class: "btn btn-primary" }, goal ? S("Update the quest", "Actualizar la misión") : S("Start the quest", "Empezar la misión")),
            goal ? el("a", { class: "btn", href: `${BASE}/class/quest?code=${code}`, target: "_blank", rel: "noopener" }, S("Show on the big screen", "Mostrar en pantalla grande")) : null,
            goal ? el("button", { type: "button", class: "btn ghost", onclick: () => save(null, S("Quest ended.", "Misión terminada.")) }, S("End the quest", "Terminar la misión")) : null,
          ),
        ),
        status,
        el("p", { class: "fine" }, S("In a very small class, a change in the total can show who practiced. Each student can add up to 200 in a week.", "En una clase muy pequeña, un cambio en el total puede mostrar quién practicó. Cada estudiante puede sumar hasta 200 por semana.")),
      ),
    );
  }
  return { update };
}
