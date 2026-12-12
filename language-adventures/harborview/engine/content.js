// Harborview content: world, characters, vocabulary and the missions.
// Original IP for The Language Page Studios. No third-party art or audio.

import { MISSIONS as FERRY_MISSIONS, VOCAB as FERRY_VOCAB } from "./missions/ferry-lines.js";
import { MISSIONS as SCHOOL_MISSIONS, VOCAB as SCHOOL_VOCAB } from "./missions/school-days.js";
import { MISSIONS as CLINIC_MISSIONS, VOCAB as CLINIC_VOCAB } from "./missions/clinic-care.js";
import { MISSIONS as FIRE_MISSIONS, VOCAB as FIRE_VOCAB } from "./missions/fire-safe.js";
import { MISSIONS as BAKERY_MISSIONS, VOCAB as BAKERY_VOCAB } from "./missions/bakery-orders.js";
import { MISSIONS as RADIO_MISSIONS, VOCAB as RADIO_VOCAB } from "./missions/radio-voice.js";
import { MISSIONS as TIDE_MISSIONS, VOCAB as TIDE_VOCAB } from "./missions/tide-team.js";
import { MISSIONS as GAME_MISSIONS, VOCAB as GAME_VOCAB } from "./missions/game-plan.js";
import { MISSIONS as FIX_MISSIONS, VOCAB as FIX_VOCAB } from "./missions/fix-it.js";
import { MISSIONS as MUSEUM_MISSIONS, VOCAB as MUSEUM_VOCAB } from "./missions/museum-story.js";
import { MISSIONS as ROUTINE_MISSIONS, VOCAB as ROUTINE_VOCAB } from "./missions/harbor-routines.js";
import { MISSIONS as FINALE_MISSIONS, VOCAB as FINALE_VOCAB } from "./missions/festival-finale.js";
import { MORE_DISTRICTS, MORE_NPCS } from "./world-data.js";

export const PALETTE = {
  navy: "#17324D",
  teal: "#1FA6A2",
  cream: "#F7F4EC",
  amber: "#F2C15B",
  ink: "#24323F",
  coral: "#E8705A",
};

export const BANDS = {
  "3-5": { label: "Grades 3–5", short: "3–5" },
  "6-8": { label: "Grades 6–8", short: "6–8" },
};

export const LEVELS = {
  1: { label: "Entering", blurb: "Pictures, gestures and short modeled phrases." },
  2: { label: "Emerging", blurb: "Word banks, sentence frames and replay." },
  3: { label: "Developing", blurb: "Short sentences with optional starters." },
  4: { label: "Expanding", blurb: "Connected sentences with reasons." },
  5: { label: "Bridging", blurb: "Fuller explanations with evidence." },
  6: { label: "Reaching", blurb: "Independent, qualified recommendations." },
};

const CORE_DISTRICTS = [
  {
    id: "home",
    name: "Home",
    blurb: "Your cottage by the harbor steps.",
    x: -2.1,
    z: 11.8,
    color: "#e9c9a6",
  },
  {
    id: "neighborhood",
    name: "Neighborhood",
    blurb: "Kai's house, the park and the boardwalk.",
    x: 9.2,
    z: 7.7,
    color: "#cfe3cf",
  },
  {
    id: "market",
    name: "Market",
    blurb: "Marisol's stalls, labels and prices.",
    x: 11.3,
    z: -4.1,
    color: "#f0b9a0",
  },
  {
    id: "cafe",
    name: "Café",
    blurb: "Omar's kitchen and the festival order.",
    x: 2.1,
    z: -11.8,
    color: "#f3d79a",
  },
  {
    id: "library",
    name: "Academy and library",
    blurb: "Ms. Rivera's sources and the reading room.",
    x: 24.5,
    z: 0,
    color: "#cfd9ea",
  },
  {
    id: "garden",
    name: "Innovation garden",
    blurb: "Dr. Chen's plots, weather station and tools.",
    x: 21.2,
    z: 12.3,
    color: "#bfe0c4",
  },
  {
    id: "townhall",
    name: "Town hall",
    blurb: "Mayor Bennett's council chamber.",
    x: -9.2,
    z: -7.7,
    color: "#e6d2c3",
  },
];

export const DISTRICTS = [...CORE_DISTRICTS, ...MORE_DISTRICTS];

const CORE_NPCS = [
  {
    id: "lumi",
    name: "Lumi",
    role: "Floating guide",
    district: "home",
    companion: true,
    voice: 1.05,
    palette: { skin: "#f6d9c0", hair: "#f2c15b", shirt: "#1fa6a2", pants: "#17324d" },
  },
  {
    id: "omar",
    name: "Omar",
    role: "Café owner",
    district: "cafe",
    x: 3.2,
    z: -9.6,
    intro: {
      "3-5": "You made it! The festival is in two days and my dessert order never came.",
      "6-8": "Good timing. The festival starts in two days, and the supplier never delivered my dessert order.",
    },
    palette: { skin: "#8d5a3b", hair: "#2b1c14", shirt: "#f7f4ec", pants: "#17324d", apron: "#e8705a" },
  },
  {
    id: "marisol",
    name: "Marisol",
    role: "Market owner",
    district: "market",
    x: 9.6,
    z: -2.6,
    intro: {
      "3-5": "Welcome to my market. Ask me and I will help you find what you need.",
      "6-8": "Welcome in. Tell me what you need and I'll point you to the right shelf.",
    },
    palette: { skin: "#6f4326", hair: "#1d1410", shirt: "#1fa6a2", pants: "#24323f" },
  },
  {
    id: "chen",
    name: "Dr. Chen",
    role: "Inventor",
    district: "garden",
    x: 19,
    z: 10.8,
    intro: {
      "3-5": "My bean plants are in a contest. Look at the numbers with me?",
      "6-8": "I'm comparing two bean trials for the festival exhibit. Want to check my data?",
    },
    palette: { skin: "#f0c9a4", hair: "#3a302b", shirt: "#f2c15b", pants: "#17324d" },
  },
  {
    id: "rivera",
    name: "Ms. Rivera",
    role: "Librarian",
    district: "library",
    x: 22.2,
    z: 1.6,
    intro: {
      "3-5": "I keep the harbor's stories. Some of them are out of order!",
      "6-8": "The archive has three sources on the harbor festival. One of them is out of sequence.",
    },
    palette: { skin: "#c58c62", hair: "#4a3324", shirt: "#cfd9ea", pants: "#24323f" },
  },
  {
    id: "kai",
    name: "Kai",
    role: "Neighbor",
    district: "neighborhood",
    x: 7.6,
    z: 6.6,
    intro: {
      "3-5": "I'm making a poster for the festival. Can you help me write it?",
      "6-8": "I'm on the festival poster team. I need words that make people want to come.",
    },
    palette: { skin: "#a9744d", hair: "#1a2a2f", shirt: "#e8705a", pants: "#17324d" },
  },
  {
    id: "bennett",
    name: "Mayor Bennett",
    role: "Mayor",
    district: "townhall",
    x: -7.5,
    z: -6.4,
    intro: {
      "3-5": "The council has money for one festival project. Which one should we pick?",
      "6-8": "The council can fund one festival project. I need a recommendation with a reason and a fair answer to the other side.",
    },
    palette: { skin: "#e2b592", hair: "#8c8c8c", shirt: "#17324d", pants: "#24323f" },
  },
];

export const NPCS = [...CORE_NPCS, ...MORE_NPCS];

// Words the Language Lens can show. `plain` is a short definition a student can read alone.
const CORE_VOCAB = {
  flour: { word: "flour", es: "harina", plain: "A soft powder made from grain. Bread and cake use it." },
  jam: { word: "jam", es: "mermelada", plain: "Sweet fruit cooked with sugar. You spread it on bread." },
  butter: { word: "butter", es: "mantequilla", plain: "A soft yellow food made from cream." },
  recipe: { word: "recipe", es: "receta", plain: "The steps and amounts for making a food." },
  ingredient: { word: "ingredient", es: "ingrediente", plain: "One of the foods that goes into a recipe." },
  deliver: { word: "deliver", es: "entregar", plain: "To bring something to a place." },
  delivery: { word: "delivery", es: "entrega", plain: "The food or package that arrives." },
  shelf: { word: "shelf", es: "estante", plain: "A flat board that holds products in a store." },
  aisle: { word: "aisle", es: "pasillo", plain: "The walking space between two rows of shelves." },
  label: { word: "label", es: "etiqueta", plain: "The paper on a product. It shows the price and the amount." },
  price: { word: "price", es: "precio", plain: "How much money something costs." },
  total: { word: "total", es: "total", plain: "All the money added together." },
  change: { word: "change", es: "cambio", plain: "The money you get back after you pay." },
  cashier: { word: "cashier", es: "cajero", plain: "The person who takes your money at a store." },
  alternative: { word: "alternative", es: "alternativa", plain: "Another choice when the first one is not there." },
  substitute: { word: "substitute", es: "sustituto", plain: "A food you use in place of another food." },
  soldout: { word: "sold out", es: "agotado", plain: "The store has no more of it." },
  restock: { word: "restock", es: "reabastecer", plain: "To fill the shelf again with new products." },
  compare: { word: "compare", es: "comparar", plain: "To look at two things and see how they are different." },
  ounce: { word: "ounce", es: "onza", plain: "A small unit of weight. 16 ounces make one pound." },
  pound: { word: "pound", es: "libra", plain: "A unit of weight. One pound is 16 ounces." },
  unitrate: { word: "unit rate", es: "tasa unitaria", plain: "The price for one unit, such as one ounce." },
  bag: { word: "bag", es: "bolsa", plain: "A container that holds food." },
  jar: { word: "jar", es: "frasco", plain: "A glass container with a lid." },
  box: { word: "box", es: "caja", plain: "A container with flat sides." },
  dozen: { word: "dozen", es: "docena", plain: "A group of twelve." },
  budget: { word: "budget", es: "presupuesto", plain: "The money you plan to spend." },
  afford: { word: "afford", es: "poder pagar", plain: "To have enough money to pay for something." },
  order: { word: "order", es: "pedido", plain: "The list of food a customer asks for." },
  customer: { word: "customer", es: "cliente", plain: "A person who buys something." },
  festival: { word: "festival", es: "festival", plain: "A big community event with food, music and art." },
  council: { word: "council", es: "concejo", plain: "The group that makes decisions for a town." },
  proposal: { word: "proposal", es: "propuesta", plain: "A plan you offer for other people to approve." },
  evidence: { word: "evidence", es: "evidencia", plain: "Facts or details that show why something is true." },
  source: { word: "source", es: "fuente", plain: "A book, person or page that gives information." },
  sequence: { word: "sequence", es: "secuencia", plain: "The order in which things happen." },
  archive: { word: "archive", es: "archivo", plain: "A place that keeps old documents and records." },
  growth: { word: "growth", es: "crecimiento", plain: "How much something got bigger over time." },
  average: { word: "average", es: "promedio", plain: "The sum divided by the number of items." },
  variable: { word: "variable", es: "variable", plain: "The thing a test changes or measures." },
  trial: { word: "trial", es: "ensayo", plain: "One careful test of an idea." },
  invitation: { word: "invitation", es: "invitación", plain: "A message that asks someone to come." },
  directions: { word: "directions", es: "indicaciones", plain: "The words that tell you how to get somewhere." },
  delay: { word: "delay", es: "retraso", plain: "When something comes later than it should." },
  quantity: { word: "quantity", es: "cantidad", plain: "How much or how many there is." },
  list: { word: "list", es: "lista", plain: "Items written one under another so you do not forget them." },
  prefer: { word: "prefer", es: "preferir", plain: "To like one thing more than another." },
  reason: { word: "reason", es: "razón", plain: "The 'why' for a choice." },
  because: { word: "because", es: "porque", plain: "A word that joins a reason to an idea." },
};

// Every campaign brings its own words. One merged lens for the whole world.
export const VOCAB = {
  ...CORE_VOCAB,
  ...FERRY_VOCAB,
  ...SCHOOL_VOCAB,
  ...CLINIC_VOCAB,
  ...FIRE_VOCAB,
  ...BAKERY_VOCAB,
  ...RADIO_VOCAB,
  ...TIDE_VOCAB,
  ...GAME_VOCAB,
  ...FIX_VOCAB,
  ...MUSEUM_VOCAB,
  ...ROUTINE_VOCAB,
  ...FINALE_VOCAB,
};

export const STRINGS = {
  en: {
    siteName: "Harborview",
    siteTitle: "Language Adventures: A World of Words",
    tagline: "Every conversation opens a new door.",
  },
  es: {
    siteName: "Harborview",
    siteTitle: "Aventuras del idioma: un mundo de palabras",
    tagline: "Cada conversación abre una puerta nueva.",
  },
};

const S = (words) => ({ words });

/* ────────────────────────────── Missions ──────────────────────────────
 * Every mission keeps the content objective and the cognitive demand, and
 * changes only the language access. `byBand` holds the grade-specific text.
 */
const CORE_MISSIONS = [
  {
    id: "missing-1",
    campaign: "The Missing Delivery",
    title: "Omar needs ingredients",
    district: "cafe",
    npc: "omar",
    band: ["3-5", "6-8"],
    content: "Name missing items and quantities from a spoken order.",
    language: "Identify and list items with quantities.",
    use: "Inform",
    domain: "listening",
    hook: "Omar's dessert order never arrived. Find out what is missing before the festival.",
    steps: [
      {
        id: "listen-order",
        type: "multi",
        say: {
          "3-5": "I need three bags of flour, two jars of jam, and one box of butter for the festival cake.",
          "6-8": "I need three bags of flour, two jars of jam and one box of butter. The supplier said the truck was delayed, so nothing arrived.",
        },
        prompt: "Listen. Then choose every item Omar needs.",
        options: ["flour", "eggs", "jam", "butter", "rice"],
        answer: [0, 2, 3],
        words: ["flour", "jam", "butter", "delivery"],
        supports: {
          clue: "Listen for food words right after a number.",
          frame: "Omar needs ___ bags of ___, ___ jars of ___, and one box of ___.",
          model: "Omar needs three bags of flour, two jars of jam and one box of butter.",
        },
        feedback: {
          right: "Yes. Three food items, each with an amount.",
          missing: "You named some items. Listen again for the food words and their amounts.",
          extra: "One item you chose is not in the order. Listen for the three food words.",
        },
        domain: "listening",
      },
      {
        id: "listen-quantity",
        type: "listen",
        say: {
          "3-5": "The cake needs three bags of flour. Not two. Three.",
          "6-8": "Careful with the flour: three bags, not two. We are baking for the whole festival.",
        },
        prompt: "How many bags of flour does Omar need?",
        options: ["one bag", "two bags", "three bags", "four bags"],
        answer: 2,
        words: ["quantity", "bag"],
        supports: {
          clue: "A bag is a container. Count the number word in the sentence.",
          frame: "Omar needs ___ bags of flour.",
          model: "Omar needs three bags of flour.",
        },
        feedback: { right: "Correct. Three bags.", wrong: "Listen for the number just before 'bags of flour'." },
        domain: "listening",
      },
    ],
    next: "missing-2",
  },
  {
    id: "missing-2",
    campaign: "The Missing Delivery",
    title: "Read the recipe",
    district: "cafe",
    npc: "omar",
    band: ["3-5", "6-8"],
    content: "Interpret amounts and the order of steps in a recipe.",
    language: "Read a procedure and build a shopping list.",
    use: "Inform",
    domain: "reading",
    hook: "The recipe card is on Omar's counter. Read it before you shop.",
    steps: [
      {
        id: "read-recipe",
        type: "read",
        text: {
          "3-5": "Festival cake. First, mix the flour and the butter. Next, add the jam. Then bake for 30 minutes. Last, cool the cake before you serve it. You need 3 bags of flour, 2 jars of jam and 1 box of butter.",
          "6-8": "Festival cake (serves 40). Step 1: mix 3 bags of flour with 1 box of butter until the mixture is crumbly. Step 2: fold in 2 jars of jam. Step 3: bake at 180 °C for 30 minutes. Step 4: cool completely before serving. Missing items must be bought before 4 p.m.",
        },
        prompt: "What do you do right after you mix the flour and the butter?",
        options: ["bake the cake", "add the jam", "cool the cake", "buy the butter"],
        answer: 1,
        words: ["recipe", "ingredient"],
        supports: {
          clue: "Look for the words 'next' or 'step 2'.",
          frame: "First you mix. Next you ___.",
          model: "Next you add the jam.",
        },
        feedback: {
          right: "Yes. The jam goes in next.",
          wrong: "Find the step that comes after the mixing step.",
        },
        domain: "reading",
      },
      {
        id: "list-build",
        type: "multi",
        prompt: "Which items go on the shopping list?",
        options: ["3 bags of flour", "2 jars of jam", "1 box of butter", "30 minutes", "180 °C"],
        answer: [0, 1, 2],
        words: ["quantity", "list"],
        supports: {
          clue: "A shopping list holds things you buy, not times or temperatures.",
          frame: "I need ___, ___ and ___.",
          model: "I need 3 bags of flour, 2 jars of jam and 1 box of butter.",
        },
        feedback: {
          right: "Correct. Amounts plus items, not times or oven temperatures.",
          extra: "A time or a temperature is not something you buy.",
          missing: "You left out an item you must buy.",
        },
        domain: "reading",
      },
    ],
    next: "missing-3",
  },
  {
    id: "missing-3",
    campaign: "The Missing Delivery",
    title: "Find the market",
    district: "neighborhood",
    npc: "kai",
    band: ["3-5", "6-8"],
    content: "Use a map and signs to choose a route.",
    language: "Follow written directions with landmarks.",
    use: "Inform",
    domain: "reading",
    hook: "Kai knows the shortest way. Read the sign at the boardwalk.",
    steps: [
      {
        id: "read-sign",
        type: "read",
        text: {
          "3-5": "Market: walk east on the boardwalk. Pass the blue boat. Turn left at the yellow awning. The market is behind the boats.",
          "6-8": "Market access: follow the boardwalk east past the blue boat. Turn left at the yellow awning, then continue 40 metres. Deliveries use the rear entrance before 4 p.m.",
        },
        prompt: "Where do you turn left?",
        options: ["at the blue boat", "at the yellow awning", "at the market door", "at the rear entrance"],
        answer: 1,
        words: ["directions", "aisle"],
        supports: {
          clue: "A turn is a place where you change direction.",
          frame: "Turn left at the ___.",
          model: "Turn left at the yellow awning.",
        },
        feedback: {
          right: "Yes. The yellow awning is the turn.",
          wrong: "Read again for the words 'turn left'. What comes right after them?",
        },
        domain: "reading",
      },
      {
        id: "choose-route",
        type: "choose",
        prompt: "Which route gets you to the market with the shopping?",
        options: [
          { text: "East on the boardwalk, left at the yellow awning.", ok: true },
          { text: "West to the library, then across the garden.", ok: false },
          { text: "The rear delivery entrance, because it is before 4 p.m.", ok: false, why: "That entrance is for deliveries, not shoppers." },
        ],
        words: ["directions"],
        supports: {
          clue: "The sign gives two moves: one direction along the boardwalk, then one turn.",
          frame: "Walk ___ past ___, then turn ___ at ___.",
          model: "Walk east on the boardwalk past the blue boat, then turn left at the yellow awning.",
        },
        feedback: {
          right: "Good. You used the sign, not a guess.",
          wrong: "Check the sign again. Which direction does it send you first?",
        },
        domain: "reading",
      },
    ],
    next: "missing-4",
  },
  {
    id: "missing-4",
    campaign: "The Missing Delivery",
    title: "Ask Marisol",
    district: "market",
    npc: "marisol",
    band: ["3-5", "6-8"],
    content: "Request an item and its location.",
    language: "Ask a question with a polite request.",
    use: "Inform",
    domain: "speaking",
    hook: "You are at the market. Ask Marisol where the flour is.",
    steps: [
      {
        id: "ask-flour",
        type: "speak",
        prompt: "Ask Marisol where the flour is. Type it, or tap the microphone.",
        groups: [
          { label: "name the item", words: ["flour"] },
          { label: "ask a question", words: ["where", "which aisle", "which shelf", "do you have", "can you show", "can i find"] },
        ],
        model: {
          "3-5": "Where is the flour?",
          "6-8": "Excuse me, could you tell me where I can find the flour?",
        },
        frame: {
          "3-5": "Where is the ___?",
          "6-8": "Could you tell me where I can find the ___?",
        },
        words: ["flour", "shelf", "aisle"],
        supports: {
          clue: "Two parts help: the item and a question word.",
          frame: "Where is the ___?",
          model: "Where is the flour?",
        },
        feedback: {
          right: "That works. Marisol understood your request.",
          partial: {
            "name the item": "You asked a question. Now name the item you need.",
            "ask a question": "You named the item. Add words that ask, such as 'where'.",
          },
        },
        domain: "speaking",
      },
      {
        id: "follow-directions",
        type: "listen",
        say: {
          "3-5": "Flour is in aisle two, on the bottom shelf, next to the rice.",
          "6-8": "Flour is aisle two, bottom shelf. If you need a large bag, the bulk bin is behind the counter.",
        },
        prompt: "Where is the flour?",
        options: ["aisle one, top shelf", "aisle two, bottom shelf", "behind the café", "next to the butter"],
        answer: 1,
        words: ["aisle", "shelf"],
        supports: {
          clue: "An aisle has a number. A shelf has a height.",
          frame: "The flour is in aisle ___, on the ___ shelf.",
          model: "The flour is in aisle two, on the bottom shelf.",
        },
        feedback: { right: "Correct. Aisle two, bottom shelf.", wrong: "Listen again for two details: the aisle number and the shelf." },
        domain: "listening",
      },
    ],
    next: "missing-5",
  },
  {
    id: "missing-5",
    campaign: "The Missing Delivery",
    title: "Compare the labels",
    district: "market",
    npc: "marisol",
    band: ["3-5", "6-8"],
    content: {
      "3-5": "Compare two total prices for the same amount.",
      "6-8": "Calculate and compare unit rates, then justify a choice.",
    },
    language: "State a comparison with 'because'.",
    use: "Explain",
    domain: "reading",
    hook: "Two flour brands sit on the same shelf. Which one is the better buy?",
    steps: [
      {
        id: "read-labels",
        type: "read",
        text: {
          "3-5": "Brand A: one 5-pound bag for $4. Brand B: two 5-pound bags for $9. You need three bags of flour.",
          "6-8": "Brand A: 5 lb for $4.00 ($0.80 per lb). Brand B: 10 lb for $9.00 ($0.90 per lb). A 25 lb bulk bag costs $18.00.",
        },
        prompt: {
          "3-5": "Which brand costs less for two 5-pound bags?",
          "6-8": "Which option has the lowest price per pound?",
        },
        options: {
          "3-5": ["Brand A: two bags cost $8", "Brand B: two bags cost $9", "They cost the same"],
          "6-8": ["Brand A at $0.80 per lb", "Brand B at $0.90 per lb", "The bulk bag at $0.72 per lb"],
        },
        answer: { "3-5": 0, "6-8": 2 },
        words: ["label", "price", "unitrate", "pound", "compare"],
        supports: {
          clue: "Divide the price by the number of pounds to compare fairly.",
          frame: "The ___ bag costs ___ per pound, so it is cheaper.",
          model: "The bulk bag is $18 for 25 pounds, which is $0.72 per pound, so it is the best buy.",
        },
        feedback: {
          right: "Correct. You compared the same unit, not just the total.",
          wrong: "A bigger total can still be cheaper per pound. Divide price by pounds.",
        },
        domain: "reading",
      },
      {
        id: "justify",
        type: "speak",
        prompt: "Tell Marisol which flour you will buy and why.",
        groups: [
          { label: "name your choice", words: ["brand a", "brand b", "bulk", "big bag", "a", "b"] },
          { label: "give a reason", words: ["because", "cheaper", "costs less", "per pound", "per lb", "better buy", "saves"] },
        ],
        model: {
          "3-5": "I will buy Brand A because two bags cost eight dollars.",
          "6-8": "I'll take the bulk bag because it is $0.72 per pound, which is less than both smaller bags.",
        },
        frame: {
          "3-5": "I will buy ___ because ___.",
          "6-8": "I recommend ___ because ___, even though ___.",
        },
        words: ["because", "reason", "unitrate", "budget"],
        supports: {
          clue: "A choice plus 'because' plus a number makes a strong answer.",
          frame: "I will buy ___ because ___.",
          model: "I will buy the bulk bag because it costs less per pound.",
        },
        feedback: {
          right: "Clear choice and a reason with numbers.",
          partial: {
            "name your choice": "Say which flour you will buy.",
            "give a reason": "Add 'because' and a price or amount.",
          },
        },
        domain: "speaking",
      },
    ],
    next: "missing-6",
  },
  {
    id: "missing-6",
    campaign: "The Missing Delivery",
    title: "The flour is sold out",
    district: "market",
    npc: "marisol",
    band: ["3-5", "6-8"],
    content: "Solve a stock-out problem with a suitable substitute.",
    language: "Ask about alternatives and justify a substitution.",
    use: "Explain",
    domain: "speaking",
    hook: "The bulk bin is empty. Marisol has another option. Ask about it.",
    steps: [
      {
        id: "hear-stockout",
        type: "listen",
        say: {
          "3-5": "Sorry, the big bag is sold out. I have small bags, or you can use bread flour. Bread flour is stronger.",
          "6-8": "The bulk bag sold out this morning. I can offer two 5 lb bags, or bread flour, which has more protein and gives a chewier crumb.",
        },
        prompt: "What two choices does Marisol offer?",
        options: [
          "small bags or bread flour",
          "rice or butter",
          "wait until tomorrow or go to the café",
          "a discount or a free jar",
        ],
        answer: 0,
        words: ["soldout", "alternative", "substitute"],
        supports: {
          clue: "Listen for the word 'or'.",
          frame: "She offers ___ or ___.",
          model: "She offers small bags or bread flour.",
        },
        feedback: { right: "Yes. Two choices.", wrong: "Listen for the two things after 'I have' and 'or'." },
        domain: "listening",
      },
      {
        id: "ask-alternative",
        type: "speak",
        prompt: "Ask about a substitute and say why it works for the cake.",
        groups: [
          { label: "ask about another option", words: ["another", "alternative", "substitute", "instead", "what else", "do you have", "could i use"] },
          { label: "connect it to the cake", words: ["cake", "recipe", "festival", "bake", "dessert"] },
        ],
        model: {
          "3-5": "Do you have another flour I can use for the cake?",
          "6-8": "Is there another flour I could substitute? The cake only needs a soft flour, so bread flour may be too strong.",
        },
        frame: {
          "3-5": "Do you have another ___ for the ___?",
          "6-8": "Could I use ___ instead, because the recipe needs ___?",
        },
        words: ["alternative", "substitute", "recipe"],
        supports: {
          clue: "Ask for a different item, then link it to the cake.",
          frame: "Do you have another ___ for the ___?",
          model: "Do you have another flour for the cake?",
        },
        feedback: {
          right: "Good repair. You kept the goal and offered a new path.",
          partial: {
            "ask about another option": "Ask for a different choice, using 'another' or 'instead'.",
            "connect it to the cake": "Say what the flour is for: the cake or the recipe.",
          },
        },
        domain: "speaking",
      },
    ],
    next: "missing-7",
  },
  {
    id: "missing-7",
    campaign: "The Missing Delivery",
    title: "Pay at the cashier",
    district: "market",
    npc: "marisol",
    band: ["3-5", "6-8"],
    content: "Confirm quantities, compute a total and check change.",
    language: "Confirm a transaction with numbers and courtesy.",
    use: "Inform",
    domain: "speaking",
    hook: "The cashier needs your order. Confirm it and check the total.",
    steps: [
      {
        id: "math-total",
        type: "math",
        prompt: {
          "3-5": "You buy 3 bags of flour at $4 each, 2 jars of jam at $3 each, and 1 box of butter for $2. What is the total?",
          "6-8": "You buy 3 bags of flour at $4.00, 2 jars of jam at $3.50 and 1 box of butter at $2.25. You have $25. What is the total, and how much is left?",
        },
        unit: "$",
        answer: { "3-5": 20, "6-8": 21.25 },
        prompt2: {
          "3-5": "Type the total in dollars.",
          "6-8": "Type the total in dollars. Use a decimal point.",
        },
        words: ["total", "price", "budget", "change"],
        supports: {
          clue: "Multiply each price by the amount, then add the three amounts.",
          frame: "3 × $4 = $___, 2 × $3.50 = $___, plus $2.25.",
          model: "3 × $4.00 is $12.00, 2 × $3.50 is $7.00, and $12.00 + $7.00 + $2.25 is $21.25.",
        },
        feedback: {
          right: "Correct total. The cashier agrees.",
          wrong: "Check each line: price × quantity. Then add the three lines.",
        },
        domain: "reading",
      },
      {
        id: "confirm",
        type: "speak",
        prompt: "Confirm your order with the cashier. Say the amounts and the total.",
        groups: [
          { label: "say an amount", words: ["three", "3", "two", "2", "one", "1"] },
          { label: "say the total or payment", words: ["total", "dollars", "$", "pay", "here", "change"] },
        ],
        model: {
          "3-5": "I have three bags of flour, two jars of jam and one box of butter. The total is twenty dollars.",
          "6-8": "That's three bags of flour, two jars of jam and one box of butter. The total is $21.25, so here is $25 and I should get $3.75 change.",
        },
        frame: {
          "3-5": "I have ___ bags and ___ jars. The total is ___.",
          "6-8": "My order is ___. The total is ___, so my change is ___.",
        },
        words: ["cashier", "total", "change", "quantity"],
        supports: {
          clue: "Name the amounts, then the money.",
          frame: "I have ___ and ___. The total is ___.",
          model: "I have three bags and two jars. The total is twenty dollars.",
        },
        feedback: {
          right: "Clear confirmation. The cashier can finish the sale.",
          partial: {
            "say an amount": "Add the number of bags or jars.",
            "say the total or payment": "Add the total or how you will pay.",
          },
        },
        domain: "speaking",
      },
    ],
    next: "missing-8",
  },
  {
    id: "missing-8",
    campaign: "The Missing Delivery",
    title: "Bake and explain",
    district: "cafe",
    npc: "omar",
    band: ["3-5", "6-8"],
    content: "Order the recipe steps and explain a substitution.",
    language: "Sequence a procedure and explain a choice.",
    use: "Explain",
    domain: "writing",
    hook: "Back at the café. Omar wants the steps in order, and your reason for the flour.",
    steps: [
      {
        id: "sequence-steps",
        type: "sequence",
        prompt: "Put the cake steps in order. Use the arrow buttons or drag.",
        items: ["Mix the flour and butter.", "Fold in the jam.", "Bake for 30 minutes.", "Cool before serving."],
        words: ["sequence", "recipe"],
        supports: {
          clue: "The recipe card used 'first', 'next', 'then', 'last'.",
          model: "First mix, next fold in the jam, then bake, and last cool the cake.",
        },
        feedback: {
          right: "In order. The cake will work.",
          wrong: "Swap the steps until the baking comes before the cooling.",
        },
        domain: "reading",
      },
      {
        id: "write-reason",
        type: "write",
        prompt: {
          "3-5": "Write 2 sentences for Omar. Say which flour you bought and why.",
          "6-8": "Write 3–4 sentences for Omar. Explain your flour choice with numbers, and say what you would do differently next week.",
        },
        minWords: { "3-5": 14, "6-8": 32 },
        must: ["because"],
        rubric: [
          { id: "choice", label: "Names the flour you bought", hint: "Name the brand or the bag." },
          { id: "reason", label: "Gives a reason with 'because'", hint: "Use 'because' and a price." },
          { id: "next", label: "Adds a next step", hint: "Say what you will do next week.", bands: ["6-8"] },
        ],
        words: ["because", "reason", "substitute", "budget"],
        supports: {
          clue: "Start with the choice, add 'because', then add one next step.",
          frame: "I bought ___ because ___. Next week I will ___.",
          model: "I bought the bulk bag because it costs $0.72 per pound. That is cheaper than the small bags. Next week I will order earlier so the delivery is not late.",
        },
        feedback: {
          right: "Specific choice, clear reason, and a plan.",
          wrong: "Add the word 'because' and one number from the labels.",
        },
        domain: "writing",
      },
    ],
    next: "kai-poster",
  },
  {
    id: "kai-poster",
    campaign: "Festival of Cultures",
    title: "Kai's festival poster",
    district: "neighborhood",
    npc: "kai",
    band: ["3-5", "6-8"],
    content: "Write a clear invitation with who, what, when and where.",
    language: "Produce an invitation that informs.",
    use: "Inform",
    domain: "writing",
    hook: "Kai needs words for the festival poster. Write an invitation people will read.",
    steps: [
      {
        id: "read-poster",
        type: "read",
        text: {
          "3-5": "Harborview Festival. Saturday at 10 a.m. At the market. Food, music and art. Free for families.",
          "6-8": "Harborview Festival of Cultures — Saturday, 10 a.m. to 4 p.m., Market Square and the boardwalk. Food stalls, music, student art. Free entry; bring a reusable plate.",
        },
        prompt: "What are the time and place?",
        options: ["Saturday at 10 a.m., at the market", "Friday at 4 p.m., at the library", "Sunday at noon, at the café", "Saturday at 4 p.m., at the school"],
        answer: 0,
        words: ["festival", "invitation"],
        supports: {
          clue: "Look for a day and a place.",
          frame: "The festival is on ___ at ___.",
          model: "The festival is on Saturday at 10 a.m. at the market.",
        },
        feedback: { right: "Yes. Day, time and place.", wrong: "Find the day, then the place." },
        domain: "reading",
      },
      {
        id: "write-invite",
        type: "write",
        prompt: {
          "3-5": "Write an invitation. Tell who, what, when and where.",
          "6-8": "Write a short invitation for the poster. Include what happens, when, where, and one reason people should come.",
        },
        minWords: { "3-5": 18, "6-8": 35 },
        must: ["saturday"],
        rubric: [
          { id: "what", label: "Says what the event is", hint: "Name the festival." },
          { id: "when", label: "Says when it starts", hint: "Use the day and the time." },
          { id: "where", label: "Says where it is", hint: "Name the place." },
          { id: "why", label: "Gives a reason to come", hint: "Add one thing people will enjoy.", bands: ["6-8"] },
        ],
        words: ["invitation", "festival", "because"],
        supports: {
          clue: "Four facts and one reason.",
          frame: "Come to ___ on ___ at ___. We will have ___. You should come because ___.",
          model: "Come to the Harborview Festival on Saturday at 10 a.m. at the market. We will have food, music and student art. You should come because your neighbors will be there.",
        },
        feedback: {
          right: "A reader could attend from your words alone.",
          wrong: "Check for the day, the time and the place.",
        },
        domain: "writing",
      },
    ],
    next: "chen-garden",
  },
  {
    id: "chen-garden",
    campaign: "Innovation Challenge",
    title: "Dr. Chen's bean trial",
    district: "garden",
    npc: "chen",
    band: ["3-5", "6-8"],
    content: {
      "3-5": "Compare two measurements and choose the taller plant.",
      "6-8": "Compare two trials, identify the variable and explain the result.",
    },
    language: "Explain a claim with evidence.",
    use: "Explain",
    domain: "reading",
    hook: "Two bean trials, one question: which treatment helped?",
    steps: [
      {
        id: "read-data",
        type: "read",
        text: {
          "3-5": "Plant A grew 4 cm in one week. Plant B grew 7 cm in one week. Both plants sat by the same window. Plant B got extra water.",
          "6-8": "Trial A (window, 100 mL water daily): mean growth 4 cm. Trial B (window, 200 mL water daily): mean growth 7 cm. Both trials used the same soil and the same bean variety.",
        },
        prompt: {
          "3-5": "Which plant grew more?",
          "6-8": "What is the variable that changed between the trials?",
        },
        options: {
          "3-5": ["Plant A", "Plant B", "They grew the same"],
          "6-8": ["The amount of water", "The kind of soil", "The bean variety", "The window"],
        },
        answer: { "3-5": 1, "6-8": 0 },
        words: ["growth", "variable", "trial", "average", "evidence"],
        supports: {
          clue: "A variable is the one thing the scientist changed on purpose.",
          frame: "The variable is the ___.",
          model: "The variable is the amount of water, which changed from 100 mL to 200 mL.",
        },
        feedback: {
          right: "Yes. One thing changed, so we can compare.",
          wrong: "Find the one thing that is different between the two trials.",
        },
        domain: "reading",
      },
      {
        id: "explain-claim",
        type: "speak",
        prompt: "Tell Dr. Chen what the data shows. Use a number.",
        groups: [
          { label: "make a claim", words: ["grew", "growth", "more", "taller", "better", "water"] },
          { label: "use evidence", words: ["cm", "centimet", "7", "4", "200", "100"] },
        ],
        model: {
          "3-5": "Plant B grew more. It grew 7 cm and Plant A grew 4 cm.",
          "6-8": "The extra water seems to help. Trial B grew 7 cm with 200 mL, while Trial A grew 4 cm with 100 mL. I would repeat the trial before we claim it is the cause.",
        },
        frame: {
          "3-5": "___ grew more because it grew ___ cm.",
          "6-8": "The evidence suggests ___, because ___. I would ___ before concluding.",
        },
        words: ["evidence", "variable", "growth"],
        supports: {
          clue: "A claim plus a number is evidence.",
          frame: "___ grew more because it grew ___ cm.",
          model: "Plant B grew more because it grew 7 cm.",
        },
        feedback: {
          right: "Claim, number and a cautious next step.",
          partial: {
            "make a claim": "Say which plant grew more.",
            "use evidence": "Add the number of centimetres.",
          },
        },
        domain: "speaking",
      },
    ],
    next: "rivera-archive",
  },
  {
    id: "rivera-archive",
    campaign: "Harborview Mystery",
    title: "The archive sequence",
    district: "library",
    npc: "rivera",
    band: ["3-5", "6-8"],
    content: "Sequence events from a source and summarize it.",
    language: "Retell in chronological order.",
    use: "Narrate",
    domain: "reading",
    hook: "Three harbor stories are out of order. Fix the timeline.",
    steps: [
      {
        id: "read-sources",
        type: "read",
        text: {
          "3-5": "In 1890, fishers built the first pier. In 1955, a storm broke the pier. In 1962, the town built a new pier with stone. In 2026, the festival opened on that pier.",
          "6-8": "Source 1: the harbor log records a wooden pier built in 1890. Source 2: a newspaper from 1955 reports a storm that destroyed it. Source 3: town records show a stone pier completed in 1962. The festival has used that pier since 2026.",
        },
        prompt: "Which event happened first?",
        options: ["the storm", "the wooden pier", "the stone pier", "the festival"],
        answer: 1,
        words: ["source", "sequence", "archive"],
        supports: {
          clue: "Look for the oldest year.",
          frame: "The first event was ___ in ___.",
          model: "The first event was the wooden pier in 1890.",
        },
        feedback: { right: "Yes. 1890 is the oldest date.", wrong: "Compare the years: 1890, 1955, 1962, 2026." },
        domain: "reading",
      },
      {
        id: "sequence-events",
        type: "sequence",
        prompt: "Put the harbor events in order.",
        items: ["Wooden pier built (1890)", "Storm destroyed the pier (1955)", "Stone pier completed (1962)", "Festival on the pier (2026)"],
        words: ["sequence", "archive"],
        supports: { clue: "Use the years in brackets.", model: "1890, then 1955, then 1962, then 2026." },
        feedback: { right: "The timeline is fixed.", wrong: "Start with the smallest year." },
        domain: "reading",
      },
      {
        id: "summarize",
        type: "write",
        prompt: {
          "3-5": "Write one or two sentences that tell the harbor pier story in order.",
          "6-8": "Write a three-sentence summary that (1) states the sequence, (2) names the source types and (3) says why the pier matters today.",
        },
        minWords: { "3-5": 14, "6-8": 30 },
        rubric: [
          { id: "order", label: "Uses time order", hint: "Use first, then, after that." },
          { id: "sources", label: "Mentions a source", hint: "Name the log, the newspaper or the town record." },
          { id: "today", label: "Links to today", hint: "Say what happens on the pier now.", bands: ["6-8"] },
        ],
        words: ["source", "sequence", "archive"],
        supports: {
          clue: "Use time words: first, then, after that.",
          frame: "First ___. Then ___. Today ___.",
          model: "First, fishers built a wooden pier in 1890. Then a storm destroyed it in 1955, and the town built a stone pier in 1962. Today the festival uses that pier.",
        },
        feedback: { right: "Clear order and a source.", wrong: "Add a time word and the year of one event." },
        domain: "writing",
      },
    ],
    next: "bennett-council",
  },
  {
    id: "bennett-council",
    campaign: "The City Council",
    title: "The council budget",
    district: "townhall",
    npc: "bennett",
    band: ["3-5", "6-8"],
    content: {
      "3-5": "Choose one project and give a reason.",
      "6-8": "Compare two proposals with percentages and answer a counterclaim.",
    },
    language: "Argue for an allocation with evidence.",
    use: "Argue",
    domain: "writing",
    hook: "One project gets the festival money. The mayor wants your recommendation.",
    steps: [
      {
        id: "read-budget",
        type: "read",
        text: {
          "3-5": "The council has $1,000. Plan A: lights for the market, $600. Plan B: benches for the park, $400. Plan C: a sign for the library, $300.",
          "6-8": "The council has $1,000. Plan A: market lights, $600 (60% of the budget). Plan B: park benches, $400 (40%). Plan C: library sign, $300 (30%). A survey of 120 residents ranked lights first (52%), benches second (31%) and the sign third (17%).",
        },
        prompt: {
          "3-5": "How much money does the council have?",
          "6-8": "What share of the budget does Plan A use?",
        },
        options: {
          "3-5": ["$300", "$400", "$600", "$1,000"],
          "6-8": ["30%", "40%", "60%", "100%"],
        },
        answer: { "3-5": 3, "6-8": 2 },
        words: ["budget", "council", "proposal", "evidence"],
        supports: {
          clue: "Percent means 'of one hundred'. Divide the plan cost by the total.",
          frame: "$600 out of $1,000 is ___ percent.",
          model: "$600 out of $1,000 is 60 percent.",
        },
        feedback: { right: "Correct.", wrong: "Divide the plan cost by the total budget, then multiply by 100." },
        domain: "reading",
      },
      {
        id: "argue",
        type: "write",
        prompt: {
          "3-5": "Write two sentences. Say which plan you choose and why it helps people.",
          "6-8": "Write 4–5 sentences. Recommend one plan, cite a number from the survey, and answer one counterclaim. End with a condition or a trade-off.",
        },
        minWords: { "3-5": 16, "6-8": 45 },
        must: ["because"],
        rubric: [
          { id: "choice", label: "Names one plan", hint: "Say Plan A, B or C." },
          { id: "evidence", label: "Uses a number", hint: "Use a price or a percent." },
          { id: "counter", label: "Answers the other side", hint: "Say why someone might disagree, then answer it.", bands: ["6-8"] },
        ],
        words: ["proposal", "evidence", "budget"],
        supports: {
          clue: "Recommendation, number, other side, condition.",
          frame: "I recommend ___ because ___. Some people may say ___, but ___. If the budget falls, ___.",
          model: "I recommend Plan A because 52 percent of residents ranked lights first. Some residents want benches, and their need is real, but the survey puts lights ahead. If the budget drops, I would fund the lights at $500 and add two benches.",
        },
        feedback: { right: "Clear recommendation with evidence.", wrong: "Add a plan, a number and 'because'." },
        domain: "writing",
      },
    ],
    next: "festival-transfer",
  },
  {
    id: "festival-transfer",
    campaign: "Festival of Cultures",
    title: "New stall, same skills",
    district: "market",
    npc: "marisol",
    band: ["3-5", "6-8"],
    content: "Apply shopping language in an unfamiliar setting.",
    language: "Take an order and explain a total in a new context.",
    use: "Inform",
    domain: "speaking",
    hook: "The festival stall is busy. A customer wants two plates. Use what you learned, without the recipe.",
    steps: [
      {
        id: "take-order",
        type: "listen",
        say: {
          "3-5": "Two plates, please. One with rice and one with beans. How much is that?",
          "6-8": "Two plates, please — one rice, one beans. And could you check whether the beans have butter in them? I can't have dairy.",
        },
        prompt: "What does the customer want to know?",
        options: ["the price and what is in the beans", "where the market is", "when the festival ends", "who made the posters"],
        answer: 0,
        words: ["customer", "order", "price"],
        supports: { clue: "Listen for a question about money or food.", model: "The customer asks the price and what is in the beans." },
        feedback: { right: "Yes. Price and ingredients.", wrong: "Listen for the customer's question at the end." },
        domain: "listening",
      },
      {
        id: "answer-customer",
        type: "speak",
        prompt: "Answer the customer. Give the total and one detail about the food.",
        groups: [
          { label: "give a price", words: ["$", "dollar", "cost", "total", "each", "two"] },
          { label: "give a food detail", words: ["rice", "beans", "butter", "dairy", "plate", "fresh"] },
        ],
        model: {
          "3-5": "Two plates cost eight dollars. The beans have butter, and the rice has no butter.",
          "6-8": "Two plates come to $8.00. The rice has no dairy, but the beans are finished with butter, so I can bring you a plate with rice and grilled vegetables instead.",
        },
        frame: {
          "3-5": "Two plates cost ___. The ___ has ___.",
          "6-8": "That comes to ___. The ___ contains ___, so I can offer ___.",
        },
        words: ["customer", "order", "total", "alternative"],
        supports: {
          clue: "A price plus one fact about the food.",
          frame: "Two plates cost ___. The ___ has ___.",
          model: "Two plates cost eight dollars. The beans have butter.",
        },
        feedback: {
          right: "You handled a new setting with the same skills.",
          partial: {
            "give a price": "Say the total for two plates.",
            "give a food detail": "Name one ingredient in the food.",
          },
        },
        domain: "speaking",
        transfer: true,
      },
    ],
    next: null,
  },
];

export const MISSIONS = [
  ...CORE_MISSIONS,
  ...FERRY_MISSIONS,
  ...SCHOOL_MISSIONS,
  ...CLINIC_MISSIONS,
  ...FIRE_MISSIONS,
  ...BAKERY_MISSIONS,
  ...RADIO_MISSIONS,
  ...TIDE_MISSIONS,
  ...GAME_MISSIONS,
  ...FIX_MISSIONS,
  ...MUSEUM_MISSIONS,
  ...ROUTINE_MISSIONS,
  ...FINALE_MISSIONS,
];

export const MISSIONS_BY_ID = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

/** Merge a step's band-specific fields for the active grade band. */
export function resolveStep(step, band) {
  const pick = (value) =>
    value && typeof value === "object" && !Array.isArray(value) && band in value ? value[band] : value;
  return {
    ...step,
    say: pick(step.say),
    text: pick(step.text),
    prompt: pick(step.prompt) ?? step.prompt,
    prompt2: pick(step.prompt2),
    options: pick(step.options),
    answer: pick(step.answer),
    minWords: pick(step.minWords),
    model: pick(step.model),
    frame: pick(step.frame),
  };
}

export function missionAvailable(mission, state) {
  const progress = state.progress[mission.id];
  if (progress?.status === "done") return false;
  const prev = MISSIONS.find((m) => m.next === mission.id);
  if (!prev) return true;
  return state.progress[prev.id]?.status === "done";
}

export function currentMission(state) {
  const active = MISSIONS.find((m) => state.progress[m.id]?.status === "active");
  if (active) return active;
  return MISSIONS.find((m) => missionAvailable(m, state)) ?? null;
}

export function districtOf(id) {
  return DISTRICTS.find((d) => d.id === id) ?? DISTRICTS[0];
}

export function npcOf(id) {
  return NPCS.find((n) => n.id === id) ?? NPCS[0];
}
