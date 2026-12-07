// Pictures for the Student Hub's activity and game cards: the activity's own illustration when it has one, the K–3
// drawn scene when it names one, and otherwise the skill's emblem on a tinted cover. Games use their studio scene.
// Loaded on demand by the hub, so none of this art code is part of the first screen.
import { findActivity } from "../content.js";
import { BASE, html, icon, raw } from "../util.js";

const emblem = (domain) =>
  html`<img
    src="${BASE}/pictures/atlas/emblem-${domain.toLowerCase()}.svg"
    alt=""
    width="96"
    height="96"
    loading="lazy"
    decoding="async"
  />`;

const cover = (domain, inner, kind = "") =>
  html`<span class="stu-art is-${domain}${kind ? ` is-${kind}` : ""}" aria-hidden="true"
    >${inner}</span
  >`;

// A topic picture for activities that ship without art, matched on whole words of the title. First match wins, so
// the more specific topics come first. No match keeps the skill emblem.
const TOPICS = [
  ["🦇", "bats?"], ["🐝", "bees?"], ["🦋", "butterfl\\w+"], ["🐢", "turtles?"], ["🐟", "fish"], ["🐸", "frogs?"], ["🐶", "dogs?|pupp\\w+"], ["🐱", "cats?"], ["🐦", "birds?"], ["🐾", "pets?|animals?|habitats?|zoo|aquarium"],
  ["🌧️", "rain\\w*|puddles?|storms?"], ["❄️", "snow\\w*|ice|mittens?|winter"], ["🌙", "moon|night|sleep\\w*"], ["☀️", "sun\\w*|summer|weather|season\\w*"], ["💧", "water|solid|liquid|evaporat\\w*"],
  ["🌱", "seeds?|bean|plants?|planting|garden\\w*|grow\\w*|sprouts?"], ["🌳", "trees?|forest|meadow|park"], ["🪨", "rocks?|erosion|weathering|soil|deposition"], ["🌎", "earth|map|world|continents?"], ["♻️", "recycl\\w*|trash|litter|clean\\w*"],
  ["🚌", "bus\\w*|route|ride"], ["🚲", "bikes?"], ["⚓", "harbor|boats?|ships?|bay"], ["🧭", "directions?|journeys?|trips?|getting around"], ["🏛️", "museum|council|government|history"], ["📚", "library|books?|reading|story|stories"],
  ["🍕", "pizza"], ["🍎", "apples?|fruit"], ["🍋", "lemonade|lemons?"], ["🥗", "food\\w*|lunch|cafeteria|cook\\w*|recipe|breakfast|dinner|snacks?"], ["🛒", "market|store|shop\\w*"], ["🪙", "coins?|money|cost|price|budget"],
  ["🪁", "kites?"], ["⚽", "games?|recess|swings?|playground|sports?|soccer|team"], ["🎨", "art|paint\\w*|draw\\w*|quilt|mural"], ["🎵", "music|songs?|sing\\w*|drum"],
  ["✉️", "letters?|notes?|messages?|email|invit\\w*"], ["🔬", "science|experiment|conclusion|energy|matter"], ["🤖", "robots?|computer|technology|phones?|screens?"], ["📏", "measur\\w*|how much|how many|longer|taller"], ["🍰", "fraction\\w*|fourth|half|sharing|equal parts"], ["📐", "shapes?|circles?|angles?|math|numbers?|ratio\\w*"],
  ["🚨", "fire|drill|safety|emergency"], ["🧥", "jacket|clothes|coat|backpack|lost|found"], ["🏫", "class\\w*|school|rules?|hallway|teacher"], ["🏘️", "neighbou?rhood|community|city|town|block"], ["👨‍👩‍👧", "family|abuela|grandm\\w*|home"], ["🏆", "challenge|contest|won|fair|debate|vote|choice"],
].map(([emoji, words]) => [emoji, new RegExp(`\\b(?:${words})\\b`, "i")]);

export const topicFor = (title = "") => TOPICS.find(([, rx]) => rx.test(title))?.[0] || "";

/** A cover with a large line icon, for places that have no illustration of their own. */
export const iconCover = (domain, name) => cover(domain, icon(name), "icon");

/** The cover for one lab activity. Never throws: a missing file falls back to the skill emblem. */
export async function activityCover({ id, band, domain }) {
  const found = await findActivity(id, { band, domain }).catch(() => null);
  const activity = found?.activity;
  const skill = found?.domain || domain;
  if (activity?.picture?.src) {
    const src = /^(?:https?:)?\//.test(activity.picture.src)
      ? activity.picture.src
      : `${BASE}/${activity.picture.src}`;
    return cover(skill, html`<img src="${src}" alt="" loading="lazy" decoding="async" />`, "photo");
  }
  if (activity?.scene) {
    const scenes = await import("../early/scenes.js").catch(() => null);
    if (scenes) return cover(skill, raw(scenes.sceneSVG(activity.scene)), "scene");
  }
  const topic = topicFor(activity?.title);
  if (topic) return cover(skill, html`<span>${topic}</span>`, "topic");
  return skill ? cover(skill, emblem(skill), "emblem") : iconCover("games", "play");
}

/** The games this grade can play right now, each with its drawn scene. Empty for K–3 (they have their own). */
export async function playableGames(band, limit = 6) {
  const [{ GAMES }, art] = await Promise.all([
    import("../games/registry.js"),
    import("../games/art.js"),
  ]);
  const open = GAMES.filter((g) => g.obj?.[band]);
  const first = [...open].sort((a, b) => Number(Boolean(b.flagship)) - Number(Boolean(a.flagship)));
  return first.slice(0, limit).map((g) => ({
    id: g.id,
    href: `${BASE}/games/${g.id}?grades=${band}`,
    name: g.title,
    minutes: g.minutes,
    skills: g.skills,
    art: cover("games", art.scene(g.art, band), "scene"),
  }));
}
