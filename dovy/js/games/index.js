import { build } from "../build.js";
import { beams } from "./beams.js";
import { cipher } from "./cipher.js";
import { drone } from "./drone.js";
import { hunt } from "./hunt.js";
import { laser } from "./laser.js";
import { lock } from "./lock.js";
import { menorah } from "./menorah.js";
import { signal } from "./signal.js";

// Each takes (spec, host, done), draws into host, and returns a "show me how" function.
export const GAMES = { beams, build, cipher, drone, hunt, laser, lock, menorah, signal };
