// A small picture for a bank word: an emoji for common concrete words, a link symbol for connecting words.
// Pure data and strings, no DOM. Words with no symbol get none; the definition still shows.
const EMOJI = {
  sun: "☀️", water: "💧", teacher: "🧑‍🏫", frog: "🐸", fish: "🐟", square: "🟦", triangle: "🔺", rain: "🌧️", soil: "🟫",
  seed: "🌰", circle: "⭕", garden: "🌻", fruit: "🍎", plant: "🌱", mom: "👩", dad: "👨", ball: "⚽", apple: "🍎",
  apples: "🍎", stars: "⭐", pond: "🦆", tree: "🌳", slide: "🛝", milk: "🥛", duck: "🦆", banana: "🍌", dog: "🐶",
  friend: "🧒", windy: "💨", sunny: "☀️", rainy: "🌧️", weather: "⛅", cloudy: "☁️", swing: "🪢", moon: "🌙",
  soup: "🍲", umbrella: "☂️", puddle: "💦", vegetables: "🥦", vegetable: "🥦", sprout: "🌱", slice: "🍕", doctor: "🧑‍⚕️",
  cook: "🧑‍🍳", leaf: "🍃", root: "🌿", carrots: "🥕", rice: "🍚", eggs: "🥚", healthy: "🥗", plate: "🍽️",
  books: "📚", pet: "🐾", wind: "💨", pizza: "🍕", nose: "👃", soap: "🧼", ice: "🧊", melts: "🧊", melt: "🧊",
  melted: "💧", fence: "🪵", door: "🚪", package: "📦", bench: "🪑", cow: "🐄", hen: "🐔", farm: "🚜", bread: "🍞",
  hamster: "🐹", raincoat: "🧥", ocean: "🌊", city: "🏙️", crosswalk: "🚸", "crossing guard": "🚸", "mail carrier": "📬",
  library: "📚", market: "🛒", park: "🌳", school: "🏫", bus: "🚌", family: "👪", book: "📖", graph: "📊", data: "📊",
  heat: "🔥", cold: "❄️", snow: "❄️", bird: "🐦", cat: "🐱", flower: "🌸", clock: "🕒", desk: "🪑", chair: "🪑",
  window: "🪟", tickets: "🎟️", lemonade: "🍋", backpack: "🎒", pencil: "✏️", letter: "✉️", note: "📝",
};
// Words that join ideas: shown with a link symbol and a plain job.
export const CONNECTORS = {
  because: ["gives a reason", "da una razón"],
  and: ["adds an idea", "agrega una idea"],
  but: ["shows a difference", "muestra una diferencia"],
  so: ["shows a result", "muestra un resultado"],
  first: ["starts the order", "empieza el orden"],
  then: ["says what comes next", "dice qué sigue"],
  next: ["says what comes next", "dice qué sigue"],
  finally: ["ends the order", "termina el orden"],
  also: ["adds an idea", "agrega una idea"],
  however: ["shows a difference", "muestra una diferencia"],
  therefore: ["shows a result", "muestra un resultado"],
  "for example": ["gives an example", "da un ejemplo"],
};

const key = (w) => String(w).split("/")[0].trim().toLowerCase();
export const emojiFor = (word) => EMOJI[key(word)] || "";
export const connectorJob = (word) => CONNECTORS[key(word)] || null;
