// Language at home (/access-guide/families/language-at-home/): optional family explainers on home language practice
// and how the four language skills help each other. Content and widgets are shared with eduwonderlab.com's math
// explainers: assets/family-explainers/ (content.mjs words, render.mjs static HTML, player.js step player).
import { explainersSection } from "../../../assets/family-explainers/render.mjs";
import { raw } from "./util.mjs";

export const familyExplainersHero = () => ({
  size: "lg",
  eyebrow: { t: "Family Resources · Optional, 3 minutes each" },
  title: [{ t: "Language at home:" }, { t: "short guides", em: true }],
  lede: {
    t: "Simple routines for practicing language at home, and how speaking, listening, reading and writing help each other. English and Spanish. No account.",
  },
  mini: true,
});

export const familyExplainersPage = () => raw(explainersSection("lp"));
