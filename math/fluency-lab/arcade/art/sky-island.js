// The learner's own Sky Island: it grows with every star earned in any game, and it never shrinks.
import { calm, createStage } from "../engine/stage3.js";
import { L, pick } from "../kit.js";
import { Box, Cone, Tube, cloud, crystal, flag, frog, group, island, mesh, palm, pip, rock, star, tree } from "./props.js";

const house = (wall, roof) => {
  const top = mesh(new Cone(0.62, 0.55, 4), roof, [0, 0.82, 0]);
  top.rotation.y = Math.PI / 4;
  return group(mesh(new Box(0.75, 0.55, 0.75), wall, [0, 0.28, 0]), top, mesh(new Box(0.18, 0.3, 0.04), "#7a4a2a", [0, 0.15, 0.39]));
};
// Each step: stars needed, what appears, where.
const GROWTH = [
  [3, L("a second tree", "un segundo árbol"), () => tree(1.1, "#57a35f"), [-1.5, 0.9]],
  [8, L("a cottage", "una cabaña"), () => house("#fff1d6", "#d9483b"), [0.9, -0.8]],
  [15, L("a flag", "una bandera"), () => flag("#1f5fbf"), [-0.4, -1.5]],
  [24, L("a palm tree", "una palmera"), () => palm(1.6), [1.7, 0.7]],
  [36, L("a frog friend", "una rana amiga"), () => frog(), [0.2, 1.6]],
  [50, L("a crystal garden", "un jardín de cristal"), () => group(crystal("#35c4c0", 0.25), crystal("#ff8a4c", 0.18), crystal("#ffc53d", 0.2)), [-1.9, -0.4]],
  [70, L("a lighthouse", "un faro"), () => group(mesh(new Tube(0.26, 0.38, 1.7, 10), "#fff7ea", [0, 0.85, 0]), mesh(new Tube(0.3, 0.3, 0.3, 10), "#ffd34d", [0, 1.85, 0]), mesh(new Cone(0.4, 0.4, 10), "#d9483b", [0, 2.2, 0])), [-1.1, -1.2]],
  [100, L("a golden star", "una estrella dorada"), () => star("#ffc53d", 0.55), [0, 0]],
];

export function mountSkyIsland(host, caption, shelf) {
  const earned = shelf.earned;
  const next = GROWTH.find(([at]) => earned < at);
  const words = next
    ? L(`Your Sky Island. ${next[0] - earned} more stars grow ${next[1].en}.`, `Tu isla del cielo. Con ${next[0] - earned} estrellas más aparece ${next[1].es}.`)
    : L("Your Sky Island is complete. What a collection!", "Tu isla del cielo está completa. ¡Qué colección!");
  caption.textContent = pick(words);
  const stage = createStage(host, { label: pick(words), sky: ["#14284b", "#2b5f8f", "#7fc4d8"], fov: 34 });
  if (!stage) {
    host.closest("figure").classList.add("flat");
    host.innerHTML = `<img src="art/thumbs/island.webp" alt="" />`;
    return null;
  }
  const home = group(island(2.6, { depth: 2.4, sides: 11 }), tree(1.3));
  home.children[1].position.set(-0.9, 0, -0.3);
  for (const [at, , make, [x, z]] of GROWTH) {
    if (earned < at) continue;
    const thing = make();
    if (at === 50) thing.children.forEach((c, i) => c.position.set((i - 1) * 0.35, 0.35, (i % 2) * 0.25));
    thing.position.set(x, at === 100 ? 2.9 : 0, z);
    home.add(thing);
  }
  const hero = pip();
  hero.position.set(0.1, 0, 0.55);
  const stone = rock(0.3);
  stone.position.set(1.5, 0.1, -1.2);
  home.add(hero, stone);
  stage.scene.add(home);
  const puffs = [-1, 1].map((side) => {
    const c = cloud(0.7);
    c.position.set(side * 4.2, side * 0.8, -2.5);
    stage.scene.add(c);
    return c;
  });
  stage.fit((aspect) => {
    const back = aspect < 1.3 ? 12.5 : 10.5;
    stage.camera.position.set(0, back * 0.45, back * 0.9);
    stage.camera.lookAt(0, -0.2, 0);
  });
  stage.onFrame((t) => {
    home.rotation.y = calm() ? -0.4 : Math.sin(t * 0.25) * 0.55;
    home.position.y = Math.sin(t * 0.9) * 0.09;
    hero.position.y = Math.abs(Math.sin(t * 2)) * 0.07;
    puffs.forEach((c, i) => { c.position.x = (i ? 1 : -1) * (4.2 + Math.sin(t * 0.3 + i) * 0.4); });
  });
  return { dispose: () => stage.dispose() };
}
