// Every Grades 1-4 manipulative, in teaching order. The page, the save record and the tests all read this list.
import { compare, counting, numberPath, tenFrame } from "./counting.model.js";
import { makeTen, numberBond, story } from "./bonds.model.js";
import { bundling, multidigit } from "./placevalue.model.js";
import { area, array, equalGroups, sharing } from "./multiply.model.js";
import { numberLine, strips } from "./fractions.model.js";

export const MODELS = [
  counting,
  tenFrame,
  numberBond,
  numberPath,
  story,
  makeTen,
  compare,
  bundling,
  multidigit,
  equalGroups,
  array,
  sharing,
  area,
  strips,
  numberLine,
];

export const modelById = (id) => MODELS.find((model) => model.id === id) ?? null;
