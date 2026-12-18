import { workshop } from "./workshop.js";
import { inventions } from "./inventions.js";
import { stories } from "./stories.js";
import { esc, btn } from "./tasks.js";

// Narrative cues refer to the published tasks only. An edited game keeps its own brief.
const dialogue = {
  2: [
    "The wind scattered our nest log. Can you put the counts in order before the next flock arrives?",
    "The tags are back in order. Which count sits in the middle?",
    "The ranger can compare the two nesting sites.",
  ],
  3: [
    "The fair starts at sundown. Help me make enough jam without changing the flavor.",
    "Two batches taste just right. Can you fill a larger basket?",
    "The fig and apple jam is ready for the fair.",
  ],
  4: [
    "Our ferry needs a sail and a lamp. Can you check the sale prices before I pay?",
    "Put the savings aside. The rest goes to the sailmaker.",
    "The ferry has its new lamp. We can travel after dark.",
  ],
  5: [
    "A storm flattened the seed beds. We have twelve trays and two places to plant them.",
    "The first bed fits. Now try the narrow patch.",
    "The last section of fence fits with no gaps.",
  ],
  6: [
    "We need lanterns for the night crossing. One missing pane could let the wind blow a flame out.",
    "The design is ready. Count out the panes.",
    "The last lantern is lit. Look for our lights from the ferry.",
  ],
  7: [
    "A storm swept the channel markers away. Help the next boat find a safe path.",
    "First buoy in place. Line up its partner across the channel.",
    "The new buoys mark a safe passage.",
  ],
  8: [
    "The dock scale lost its labels. Can you weigh the boxes without opening them?",
    "The extra weight is accounted for. Test a mass on the scale.",
    "The cargo is balanced and ready to sail.",
  ],
  9: [
    "Two beacons guide our ferry. Help me tell their signals apart before we reach the rocks.",
    "Watch what changes after one more minute.",
    "The crew can now tell which beacon is flashing.",
  ],
  Listening: [
    "A delivery boat is lost in the fog. Catch the radio message and trace the route.",
    "You caught the first landmark. Now put all three in order.",
    "The parcel reached its destination.",
  ],
  Speaking: [
    "My hiking partner is waiting. There are two places we could meet. What would you ask?",
    "Now make sure you both agree on the details.",
    "Your question gave your partner a clear choice.",
  ],
  Reading: [
    "Something crossed the beach last night. Which clues can we trust?",
    "We have evidence of a crossing. What can’t we tell yet?",
    "The case report sticks to what the clues support.",
  ],
  Grammar: [
    "The bridge crew needs a clear notice explaining the closure. Can you write it?",
    "What happened as a result of the rising water?",
    "The notice explains when the crew left and why.",
  ],
  Vocabulary: [
    "These garden labels are hard to read. Look at the ground and the weather for clues.",
    "Here comes the rain. Check the soil again.",
    "The garden journal now describes the changes in the water.",
  ],
  Writing: [
    "The harbor paper goes to print soon. Our readers need a better picture of what happened.",
    "Put that verb to work in a full sentence.",
    "Your draft has the key details. Read it to an editor before printing.",
  ],
};
export function cue(g, r) {
  const lines = dialogue[g.unit];
  if (!Array.isArray(lines)) return g.objective;
  if (r.stage === "end") return lines[2];
  if (r.stage === "offer") return lines[0];
  if (r.stage === "scan") return "Inspect the " + g.object.toLowerCase() + " for your first clue.";
  if (r.stage === "craft")
    return "Put your supplies together. Our island needs a light to guide travelers home.";
  if (r.step === 1) return lines[1];
  return r.step === 0 ? g.objective : "New conditions. Can you use the same idea here?";
}
export function illustrate(g, r) {
  const render = g.site === "Language" ? stories : +g.unit < 6 ? workshop : inventions;
  return render(g.unit, r.step, r.draft, r.stage);
}
export function scene(g, r, builtin, d) {
  if (!builtin || r.stage === "place") return "";
  const steps = g.steps
    .map((_, i) => '<i class="' + (i < r.step ? "filled" : i === r.step ? "now" : "") + '"></i>')
    .join("");
  const sound = btn("sound", d.sound ? "Sound on" : "Sound off");
  return `<section class="vista" aria-label="Trail scene">
 <div class="paint" id="art">${illustrate(g, r)}${sceneTargets(g, r)}</div>
 <div class="dispatch"><div class="row"><strong>${esc(g.guide)}</strong><span>Scripted guide</span><div class="steps" aria-hidden="true">${steps}</div></div>
 <p>${esc(cue(g, r))}</p></div>
 <div class="row comforts">${sound}${btn("calm", d.calm ? "Motion off" : "Motion on")}${btn("map", "Island map")}</div>
 </section>`;
}
let synth;
export function chime(action, enabled) {
  if (!enabled || !globalThis.AudioContext) return;
  try {
    synth ??= new AudioContext();
    if (synth.state === "suspended") synth.resume().catch(() => {});
    const notes = {
      scan: [440, 660],
      check: [523, 659, 784],
      end: [392, 523, 659, 784, 1047],
      craft: [392, 523],
      place: [330, 494, 659],
      sound: [440],
      tile: [440],
      plus: [523],
      minus: [392],
      point: [587],
      pick: [494],
      material: [349],
      go: [330, 494],
    }[action];
    notes?.forEach((hz, i) => {
      const voice = synth.createOscillator(),
        amp = synth.createGain(),
        t = synth.currentTime + i * 0.09;
      voice.type = "sine";
      voice.frequency.value = hz;
      amp.gain.setValueAtTime(0.001, t);
      amp.gain.exponentialRampToValueAtTime(0.07, t + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.001, t + 0.23);
      voice.connect(amp).connect(synth.destination);
      voice.start(t);
      voice.stop(t + 0.24);
    });
  } catch {
    /* The text and scene carry the same events. */
  }
}

// The illustration and the keyboard controls write to the same task model.
export function sceneTargets(g, r) {
  if (r.stage !== "work") return "";
  const step = g.steps[r.step];
  if (step.kind === "mix")
    return step.parts
      .split("|")
      .map(
        (name, i) =>
          `<button class="fruit-target" data-act="plus" data-i="${i}" aria-label="Add one to ${esc(name)}" style="left:${i ? 63.5 : 27}%"><span>+</span></button>`,
      )
      .join("");
  if (["point", "graph"].includes(step.kind))
    return '<div class="chart-touch" aria-hidden="true"></div>';
  return "";
}
