# Review needed before these strings are called final

Spanish here is machine-assisted by the build agent. None of it has been read by a Spanish-speaking
reviewer. It is listed so nothing ships silently as "reviewed".

## Phase 1 — glossary and accessible names

| Where | Spanish | Why a reviewer should look |
| ----- | ------- | -------------------------- |
| `data/pfa-glossary/_shared.json` | **medida** for "scoop" (replaces *cucharada*) | A scoop of dry mix is not a tablespoon. *Medida* is already used in 6-1; *porción* or *cucharón* may read better to families. Affects 3-2, 3-4, 6-1, 6-2 and the `ratioTable` generator ("2 medidas de mezcla por cada 3 tazas de limonada") |
| `data/pfa-glossary/_shared.json` | **diagrama de cinta** for "tape diagram" (replaces *diagrama de barras*) | *Diagrama de barras* names a bar graph. The family glossary lists *diagrama de cintas*; the plural form was not chosen |
| `data/pfa-glossary/_shared.json` | **tasa unitaria** (replaces *tasa por unidad*) | Matches `data/family-glossary.json` |
| `data/pfa-glossary/3-1.json` | **agua con gas** (replaces *agua mineral*) | Majority usage in 3-1 (7 of 11); *agua mineral* is also correct |
| `functions/_lib/pfa/math-visuals.js` | Spanish image descriptions for 17 visual kinds (e.g. "Cuadrícula de cien con 34 de 100 cuadrados sombreados", "Diagrama de caja: mínimo…") | New. Authored English alt texts without a Spanish pair now fall back to these generic Spanish descriptions, which are less specific than the English ones |

## Phase 2 — family hub

| Where | Spanish |
| ----- | ------- |
| `strings.js` | "Esta semana", "Semana de repaso · Unidad {n}", "Lo siguiente, después del receso" |
| `strings.js` | "Los 10 minutos de esta noche", "Pruébenlo juntos", "La práctica de mi hijo o hija" (gender-neutral phrasing: please confirm it reads naturally) |
| `strings.js` | "Para el adulto", "Unos problemas, lado a lado", "La página de tarea", "También esta semana:" |
| `strings.js` | "¿En qué idioma prefieren?", "Pueden cambiarlo cuando quieran, en la parte de arriba de la página.", "Inglés y español juntos" |
| `strings.js` | "Otra lección", "Abrir la guía familiar" |

## Content decisions waiting on you

- **Unit 10** appears in the hub's lesson picker and unit list because its family pages already exist. Unit 10 is
  not taught (memory: skip Unit 10-specific work). Say if the picker should hide it.
- **20 "select all that belong in 'X'" items** are still in place. They become real sorting tasks in Phase 3 and
  are held at a ratchet ceiling of 20 in `data/pfa-lint-budget.json` until then.
