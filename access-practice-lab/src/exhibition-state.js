import { parseState } from "./lang/exhibition.js";
import { PREFIX } from "./store.js";
import { storage } from "./util.js";

export const STATE_KEY = `${PREFIX}:exhibition`;
export const loadExhibition = () => parseState(storage.get(STATE_KEY));
