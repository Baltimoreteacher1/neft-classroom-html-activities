// Turns an activity id into what the server may store and link to. A browser never supplies an address.
import { cleanLine } from "./access.js";
import { LAB_ITEM } from "./evidence.js";
import table from "./registry.generated.js";

const LAB = "/access-practice-lab";
const DOMAIN = {
  Listening: "listening",
  Speaking: "speaking",
  Reading: "reading",
  Writing: "writing",
  "Model-Test": "mixed",
};

export const domainOfSet = (id) =>
  Object.hasOwn(table, id) && !id.startsWith("place:") ? table[id][3] : "";

/** `title` is used only for a Practice Lab activity, whose title is not kept on the server. */
export function resolveActivity(id, title = "") {
  if (typeof id !== "string") return null;
  if (Object.hasOwn(table, id)) {
    const [en, es, href, domain, level] = table[id];
    return { id, title: en, titleEs: es, href, domain, level };
  }
  const lab = LAB_ITEM.exec(id);
  if (!lab) return null;
  const [, band, domain, level, item] = lab;
  const name = cleanLine(title, 120) || "Practice Lab activity";
  return {
    id,
    title: name,
    titleEs: name,
    href: `${LAB}/${domain}/${level}/${item}${band === "6-8" ? "" : `?grades=${band}`}`,
    domain: DOMAIN[domain],
    level: "full",
  };
}
