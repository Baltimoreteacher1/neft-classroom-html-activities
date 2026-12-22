// Computes instrument samples off the main thread, so a level never hitches while its music is prepared.
import { hz, VOICES } from "./audio-voices.js";

self.onmessage = ({ data }) => {
  const raw = VOICES[data.name].bake(hz(data.zone));
  self.postMessage({ key: data.key, zone: data.zone, raw }, raw.data.map((d) => d.buffer));
};
