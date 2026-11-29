// Premium Craft Layer: 4 Original Illustrated SVG Guide Characters (one per Key Language Use).
// Lightweight, reduced-motion-safe, WCAG AA accessible, zero external asset dependencies.

export const GUIDE_CHARACTERS = Object.freeze([
  {
    id: "luna",
    klu: "Narrate",
    nameEn: "Luna the Storyteller",
    nameEs: "Luna la Narradora",
    color: "#0f766e",
    accent: "#e6f4f1",
    catchphraseEn: "Every great story starts with one clear moment!",
    catchphraseEs: "¡Cada gran historia comienza con un momento claro!",
    needs_review: true,
  },
  {
    id: "mateo",
    klu: "Inform",
    nameEn: "Mateo the Explorer",
    nameEs: "Mateo el Explorador",
    color: "#1d4ed8",
    accent: "#dbeafe",
    catchphraseEn: "Let's organize the facts so anyone can understand!",
    catchphraseEs: "¡Organicemos los datos para que todos los entiendan!",
    needs_review: true,
  },
  {
    id: "sofia",
    klu: "Explain",
    nameEn: "Sofia the Inventor",
    nameEs: "Sofía la Inventora",
    color: "#b45309",
    accent: "#fef3c7",
    catchphraseEn: "Connect how and why with 'because' and 'as a result'!",
    catchphraseEs: "¡Conecta el cómo y el porqué con 'because' y 'as a result'!",
    needs_review: true,
  },
  {
    id: "diego",
    klu: "Argue",
    nameEn: "Diego the Builder",
    nameEs: "Diego el Constructor",
    color: "#be123c",
    accent: "#ffe4e6",
    catchphraseEn: "Back up your claim with solid evidence!",
    catchphraseEs: "¡Respalda tu afirmación con evidencia sólida!",
    needs_review: true,
  },
]);

export function renderGuideAvatarSvg(kluOrId, size = 72) {
  const guide =
    GUIDE_CHARACTERS.find((g) => g.id === kluOrId || g.klu === kluOrId) || GUIDE_CHARACTERS[0];
  return `<svg viewBox="0 0 80 80" width="${size}" height="${size}" role="img" aria-label="${guide.nameEn} (${guide.klu} guide)" style="background:white;border-radius:50%;border:2px solid ${guide.color}">
    <circle cx="40" cy="40" r="36" fill="${guide.accent}"/>
    <circle cx="40" cy="34" r="16" fill="${guide.color}"/>
    <circle cx="34" cy="32" r="2.5" fill="#ffffff"/>
    <circle cx="46" cy="32" r="2.5" fill="#ffffff"/>
    <path d="M33 40 Q40 46 47 40" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M20 66 Q40 52 60 66" fill="${guide.color}"/>
  </svg>`;
}
