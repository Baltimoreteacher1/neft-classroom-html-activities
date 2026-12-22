/**
 * Mission voice: the authored words around the engine's numbers. Pure; imports nothing.
 *
 * math.mjs computes every answer. This file only says what each number IS in the story: input labels, the six
 * questions, answer units, a short name for each result (English, Spanish) and the setting briefs. Every number
 * in a sentence comes from the live design `v`, so the words and the model cannot disagree. Wording must never
 * change what is being asked: the answers and their check ids stay exactly as math.mjs has them.
 *
 * unit-6-b (the student invents the app) keeps its own questions and only gets result names. Units 1 and 10
 * (discovery, synthesis) have no entry and keep the engine's generic wording.
 */
const f = (n) => (Number.isInteger(n) ? String(n) : Number(n.toFixed(3)).toString());
const usd = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
const plural = (n, one, many) => `${f(n)} ${n === 1 ? one : many}`;

// ---- Division -------------------------------------------------------------------------------------------
const division = ({ who, group, groups, groupsEs, pack, packs, packsEs, stuff, piece, pieces, piecesEs, verb, at = "in" }) => ({
  fields: { a: `${cap(who)} in all`, b: `${cap(who)} in one ${group}`, c: `Budget for ${packs} ($)`, d: `Price of one ${pack} ($)`, e: `Length of the ${stuff} (m)`, f: `Length of one ${piece} (m)` },
  checks: {
    groups: { ask: (v) => `You have ${v.a} ${who}. Each ${group} holds ${v.b}. How many ${groups} do you need so ${verb} has a place?`, unit: groups, name: [`${groups} needed`, `${groupsEs} necesarias`] },
    remainder: { ask: () => `How many ${who} are ${at} the last ${group}, the one that is only partly full? Enter 0 if every ${group} is full.`, unit: who, name: [`${at} the last ${group}`, "en el último grupo"] },
    packs: { ask: (v) => `Each ${pack} costs ${usd(v.d)}. You have ${usd(v.c)}. How many whole ${packs} can you buy?`, unit: packs, name: [`${packs} you can buy`, `${packsEs} que puedes comprar`] },
    money: { ask: () => `How much money is left after you buy those ${packs}?`, unit: "dollars", name: ["money left", "dinero que queda"] },
    quotient: { ask: (v) => `The ${stuff} is ${f(v.e)} m long. Each ${piece} is ${f(v.f)} m. What is ${f(v.e)} ÷ ${f(v.f)}? You can round to hundredths.`, unit: `${piece} lengths`, name: [`${piece} lengths that fit`, `${piecesEs} que caben`] },
    leftover: { ask: () => `You cut only full ${pieces}. How many meters of the ${stuff} are left?`, unit: "meters", name: [`${stuff} left`, "material que sobra"] },
  },
  brief: (v) => `You have ${v.a} ${who}, and each ${group} holds ${v.b}. You can spend ${usd(v.c)} on ${packs} at ${usd(v.d)} each.`,
});
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---- Statistics -----------------------------------------------------------------------------------------
const statistics = ({ things, unit }) => ({
  fields: { data: `Practice data: ${things}, in ${unit} (6 to 12 numbers, with commas between them)` },
  checks: {
    mean: { ask: () => `What is the mean of the ${things}?`, unit, name: ["mean", "media"] },
    median: { ask: () => "Put the numbers in order. What is the median?", unit, name: ["median", "mediana"] },
    range: { ask: () => `What is the range? Subtract the least from the greatest.`, unit, name: ["range", "rango"] },
    mad: { ask: () => "What is the mean absolute deviation (MAD)? It is the average distance from the mean.", unit, name: ["MAD", "DAM"] },
    q1: { ask: () => "What is the first quartile (Q1)? It is the median of the lower half.", unit, name: ["Q1", "Q1"] },
    iqr: { ask: () => "What is the interquartile range (IQR)? Subtract Q1 from Q3.", unit, name: ["IQR", "RIC"] },
  },
  rule: (v) => `${v.data.length} practice values, measured in ${unit}`,
});

// ---- Area and solids ------------------------------------------------------------------------------------
const area = ({ room, box }) => ({
  fields: { a: "Main floor length (m)", b: "Main floor width (m)", c: "Triangle nook base (m)", d: "Triangle nook height (m)", e: "Flooring price ($ for each m²)", f: `${cap(box)} length (m)`, g: `${cap(box)} width (m)`, h: `${cap(box)} height (m)` },
  checks: {
    rectangle: { ask: (v) => `The main floor is a rectangle, ${f(v.a)} m by ${f(v.b)} m. What is its area?`, unit: "m²", name: ["main floor area", "área del piso principal"] },
    triangle: { ask: (v) => `The nook is a triangle with base ${f(v.c)} m and height ${f(v.d)} m. What is its area?`, unit: "m²", name: ["nook area", "área del rincón"] },
    composite: { ask: () => `What is the area of the whole ${room} floor: main floor plus nook?`, unit: "m²", name: ["whole floor area", "área de todo el piso"] },
    "floor-cost": { ask: (v) => `Flooring costs ${usd(v.e)} for each square meter. How much does the whole floor cost?`, unit: "dollars", name: ["flooring cost", "costo del piso"] },
    volume: { ask: (v) => `The ${box} is ${f(v.f)} m by ${f(v.g)} m by ${f(v.h)} m. What is its volume?`, unit: "m³", name: [`${box} volume`, "volumen de la caja"] },
    surface: { ask: () => `The ${box} is closed. What is the total area of its six faces?`, unit: "m²", name: [`${box} surface area`, "área de superficie de la caja"] },
  },
  brief: (v) => `The main floor is ${f(v.a)} m by ${f(v.b)} m. A triangle nook adds a base of ${f(v.c)} m and a height of ${f(v.d)} m.`,
});
const solids = ({ thing, unit, open, material }) => ({
  fields: { a: `Length (${unit}s)`, b: `Width (${unit}s)`, c: `Height (${unit}s)`, d: `Price of ${material} ($ for each square ${unit})`, e: `Space it must hold (cubic ${unit}s)` },
  checks: {
    floor: { ask: (v) => `The bottom of your ${thing} is ${f(v.a)} by ${f(v.b)} ${unit}s. What is its area?`, unit: `square ${unit}s`, name: ["bottom area", "área de la base"] },
    volume: { ask: (v) => `Your ${thing} is ${f(v.c)} ${unit}s tall. What is its volume?`, unit: `cubic ${unit}s`, name: ["volume", "volumen"] },
    pair: { ask: (v) => `The front and back are both ${f(v.a)} by ${f(v.c)} ${unit}s. What is their area together?`, unit: `square ${unit}s`, name: ["front and back area", "área del frente y de atrás"] },
    surface: { ask: () => (open ? `Your ${thing} has no top, so it has five faces. How much ${material} does it need in all?` : `Your ${thing} has six faces. How much ${material} does it need in all?`), unit: `square ${unit}s`, name: [`${material} needed`, "material necesario"] },
    cost: { ask: (v) => `The ${material} costs ${usd(v.d)} for each square ${unit}. How much does it cost in all?`, unit: "dollars", name: [`${material} cost`, "costo del material"] },
    capacity: { ask: (v) => `It must hold ${f(v.e)} cubic ${unit}s. What is your volume minus ${f(v.e)}? A negative answer means it is too small.`, unit: `cubic ${unit}s`, name: ["extra space", "espacio extra"] },
  },
  brief: (v) => `Your starter ${thing} is ${f(v.a)} by ${f(v.b)} by ${f(v.c)} ${unit}s${open ? ", with an open top" : ""}. It must hold at least ${f(v.e)} cubic ${unit}s.`,
});

// ---- Percent --------------------------------------------------------------------------------------------
const percent = ({ item, items, buyer }) => ({
  fields: { a: `Regular price of the ${item} ($)`, b: "Discount (% off)", c: "Practice tax rate (%)", d: `${cap(buyer)} budget ($)` },
  checks: {
    decimal: { ask: (v) => `The sign says ${v.b}% off. Write ${v.b}% as a decimal.`, unit: "", name: ["discount as a decimal", "descuento como decimal"] },
    discount: { ask: (v) => `The regular price is ${usd(v.a)}. How many dollars does ${v.b}% off take away?`, unit: "dollars", name: ["money off", "dinero de descuento"] },
    sale: { ask: () => "What is the sale price, before tax?", unit: "dollars", name: ["sale price", "precio rebajado"] },
    tax: { ask: (v) => `Tax is ${f(v.c)}% of the SALE price. How much is the tax? Round to cents.`, unit: "dollars", name: ["tax", "impuesto"] },
    total: { ask: () => "What is the final total on the receipt? Round to cents.", unit: "dollars", name: ["final total", "total final"] },
    budget: { ask: (v) => `The budget is ${usd(v.d)}. What is the budget minus the final total? A negative answer means it costs too much.`, unit: "dollars", name: ["money left in the budget", "dinero que queda del presupuesto"] },
  },
  brief: (v, i) => `The ${items[i]} costs ${usd(v.a)}. The sign says ${v.b}% off, tax is ${f(v.c)}%, and the budget is ${usd(v.d)}.`,
});

// ---- Coordinates ----------------------------------------------------------------------------------------
const coordinates = ({ A, B, unit, flipY, flipX, fields, brief, highLow }) => ({
  fields,
  checks: {
    distance: { ask: (v) => `${A} is at (${v.a}, ${v.b}) and ${B} is at (${v.c}, ${v.b}). How far apart are they?`, unit, name: ["distance from A to B", "distancia de A a B"] },
    "a-zero": { ask: (v) => `How far is ${v.a} from zero on the x-axis?`, unit, name: ["A’s distance from zero", "distancia de A al cero"] },
    "reflect-x": { ask: (v) => `${flipY} What is the x-coordinate of its mirror point across the y-axis?`.replace("{A}", `(${v.a}, ${v.b})`), unit: "", name: ["mirror x-coordinate", "coordenada x reflejada"] },
    "reflect-y": { ask: (v) => `${flipX} What is the y-coordinate of its mirror point across the x-axis?`.replace("{A}", `(${v.a}, ${v.b})`), unit: "", name: ["mirror y-coordinate", "coordenada y reflejada"] },
    opposite: { ask: () => `How far is point A from its mirror point across the x-axis?`, unit, name: ["distance to the mirror point", "distancia al punto reflejado"] },
    compare: { ask: (v) => `${highLow} Which number is greater, ${v.a} or ${v.c}?`, unit: "", name: ["greater x-coordinate", "coordenada x mayor"] },
  },
  brief,
});

export const VOICE = {
  "pre-unit-a": division({ who: "guests", group: "seating group", groups: "seating groups", groupsEs: "secciones", pack: "supply pack", packs: "supply packs", packsEs: "paquetes", stuff: "banner roll", piece: "banner strip", pieces: "banner strips", piecesEs: "tiras", verb: "everyone" }),
  "unit-1-a": division({ who: "guests", group: "table", groups: "tables", groupsEs: "mesas", pack: "party pack", packs: "party packs", packsEs: "paquetes", stuff: "ribbon", piece: "ribbon piece", pieces: "ribbon pieces", piecesEs: "piezas de cinta", verb: "everyone", at: "at" }),
  "unit-1-b": division({ who: "hardware parts", group: "bin", groups: "bins", groupsEs: "cajas", pack: "sensor pack", packs: "sensor packs", packsEs: "paquetes de sensores", stuff: "wire", piece: "wire piece", pieces: "wire pieces", piecesEs: "piezas de cable", verb: "every part" }),
  "unit-1-c": division({ who: "crew members", group: "escape pod", groups: "escape pods", groupsEs: "cápsulas", pack: "fuel pack", packs: "fuel packs", packsEs: "paquetes de combustible", stuff: "cable", piece: "tether", pieces: "tethers", piecesEs: "cuerdas", verb: "everyone" }),

  "unit-2-a": { ...statistics({ things: "build times", unit: "minutes" }), brief: (v) => `These are practice build times: ${v.data.join(", ")} minutes.` },
  "unit-2-b": { ...statistics({ things: "temperatures", unit: "degrees" }), brief: (v) => `These are practice temperatures: ${v.data.join(", ")} degrees Celsius.` },
  "statistics-a": {
    ...statistics({ things: "test times", unit: "minutes" }),
    brief: (v, i) => `${["How long each paper tower stood", "How long each bridge held its load", "How long each prototype kept working"][i]}: ${v.data.join(", ")} minutes. This is practice data.`,
  },
  "statistics-b": {
    ...statistics({ things: "visit counts", unit: "visits" }),
    brief: (v, i) => `${["Library activity visits on six days", "Park visits on six days", "Maker workshop visits on six days"][i]}: ${v.data.join(", ")}. This is practice data.`,
  },
  "statistics-life": { ...statistics({ things: "activity minutes", unit: "minutes" }), brief: (v) => `Six made-up students spent this long: ${v.data.join(", ")} minutes. This is practice data.` },

  "unit-3-a": (names) => {
    const A = names?.a || "mango", B = names?.b || "yogurt";
    return {
      fields: { a: `Cups of ${A} in one batch`, b: `Cups of ${B} in one batch`, c: "Number of batches", d: "Offer A: price ($)", e: `Offer A: cups of ${A}`, f: "Offer B: price ($)", g: `Offer B: cups of ${A}` },
      checks: {
        "scale-a": { ask: (v) => `One batch uses ${plural(v.a, "cup", "cups")} of ${A} and ${plural(v.b, "cup", "cups")} of ${B}. How many cups of ${A} do ${v.c} batches need?`, unit: `cups of ${A}`, name: [`${A} for the big batch`, "primer ingrediente en total"] },
        "scale-b": { ask: (v) => `How many cups of ${B} do ${v.c} batches need?`, unit: `cups of ${B}`, name: [`${B} for the big batch`, "segundo ingrediente en total"] },
        "base-rate": { ask: () => `How many cups of ${A} go with ONE cup of ${B}?`, unit: `cups of ${A}`, name: [`${A} for one cup of ${B}`, "primer ingrediente por 1 taza del segundo"] },
        "rate-a": { ask: (v) => `Offer A sells ${f(v.e)} cups of ${A} for ${usd(v.d)}. What is the price of one cup?`, unit: "dollars per cup", name: ["Offer A price per cup", "precio por taza de la Oferta A"] },
        "rate-b": { ask: (v) => `Offer B sells ${f(v.g)} cups of ${A} for ${usd(v.f)}. What is the price of one cup?`, unit: "dollars per cup", name: ["Offer B price per cup", "precio por taza de la Oferta B"] },
        difference: { ask: () => "What is the difference between the two prices per cup?", unit: "dollars per cup", name: ["difference per cup", "diferencia por taza"] },
      },
      rule: (v) => `${v.a} : ${v.b} → (${v.a} × ${v.c}) : (${v.b} × ${v.c})`,
      labels: [`Cups of ${A}`, `Cups of ${B}`],
      brief: (v) => `One batch uses ${plural(v.a, "cup", "cups")} of ${A} and ${plural(v.b, "cup", "cups")} of ${B}. You need to make ${v.c} batches.`,
    };
  },
  "unit-3-b": {
    fields: { a: "Points your player scored", b: "Games your player played", c: "How many times longer the season is", d: "Player A: total points", e: "Player A: games", f: "Player B: total points", g: "Player B: games" },
    checks: {
      "scale-a": { ask: (v) => `Your player scored ${plural(v.a, "point", "points")} in ${plural(v.b, "game", "games")}. At the same rate, how many points in ${v.c} times as many games?`, unit: "points", name: ["season points", "puntos de la temporada"] },
      "scale-b": { ask: (v) => `How many games is ${v.c} times ${plural(v.b, "game", "games")}?`, unit: "games", name: ["season games", "juegos de la temporada"] },
      "base-rate": { ask: () => "How many points does your player score in ONE game?", unit: "points per game", name: ["your player’s points per game", "puntos por juego de tu jugador"] },
      "rate-a": { ask: (v) => `Player A scored ${f(v.d)} points in ${f(v.e)} games. How many points per game is that?`, unit: "points per game", name: ["Player A points per game", "puntos por juego del Jugador A"] },
      "rate-b": { ask: (v) => `Player B scored ${f(v.f)} points in ${f(v.g)} games. How many points per game is that?`, unit: "points per game", name: ["Player B points per game", "puntos por juego del Jugador B"] },
      difference: { ask: () => "What is the difference between Player A and Player B in points per game?", unit: "points per game", name: ["difference per game", "diferencia por juego"] },
    },
    brief: (v, i) => [`Your player scored ${v.a} points in ${v.b} games.`, `Your player made ${v.a} assists in ${v.b} games. Count each assist as 1 point.`, `Your runner finished ${v.a} laps in ${plural(v.b, "practice", "practices")}. Count each lap as 1 point and each practice as 1 game.`][i],
  },
  "unit-4-a": percent({ item: "item", items: ["sticker set", "book swap kit", "craft kit"], buyer: "customer" }),
  "unit-4-b": percent({ item: "set", items: ["art set", "game-day set", "reading set"], buyer: "team" }),
  "unit-5-a": area({ room: "lounge", box: "storage box" }),
  "unit-5-b": area({ room: "studio", box: "storage box" }),
  "unit-6-a": {
    fields: { a: "Points for each action", b: "Free actions every player gets", c: "Actions a player takes (x)", d: "Bonus number (it gets squared)" },
    checks: {
      square: { ask: (v) => `Every player gets a bonus of ${v.d}² points. What is ${v.d}²?`, unit: "points", name: ["bonus points", "puntos extra"] },
      inside: { ask: (v) => `A player takes ${v.c} actions and gets ${v.b} free. What is x + ${v.b} when x = ${v.c}?`, unit: "actions", name: ["actions that count", "acciones que cuentan"] },
      value: { ask: (v) => `The scoring rule is ${v.a}(x + ${v.b}) + ${v.d}². What is the score when x = ${v.c}?`, unit: "points", name: ["score", "puntaje"] },
      coefficient: { ask: (v) => `Expand ${v.a}(x + ${v.b}). What number is multiplied by x?`, unit: "", name: ["coefficient of x", "coeficiente de x"] },
      constant: { ask: (v) => `Expand the whole rule: ${v.a}(x + ${v.b}) + ${v.d}². What is the number without x, after you add?`, unit: "points", name: ["constant", "constante"] },
      "new-input": { ask: (v) => `Use your expanded rule. What is the score when x = ${v.c + 1}?`, unit: "points", name: ["next score", "puntaje siguiente"] },
    },
    brief: (v) => `Each action is worth ${v.a} points. Every player starts with ${v.b} free actions and a bonus of ${v.d}² points.`,
  },
  "unit-6-b": {
    checks: {
      bill: { name: ["whole bill", "cuenta completa"] },
      "per-user": { name: ["part for users", "parte por usuarios"] },
      "more-users": { name: ["bill with one more user", "cuenta con un usuario más"] },
      "bundle-x": { name: ["number with x in the bundle", "número con x en el paquete"] },
      "bundle-const": { name: ["plain number in the bundle", "número solo en el paquete"] },
      "gift-gcf": { name: ["biggest number of packs", "mayor número de paquetes"] },
    },
  },
  "unit-7-a": coordinates({
    A: "Attraction A", B: "Attraction B", unit: "map units",
    flipY: "Attraction A is at {A}.", flipX: "Attraction A is at {A}.", highLow: "Numbers get greater as you go right on the map.",
    fields: { a: "Attraction A: x-coordinate", b: "Path for both: y-coordinate", c: "Attraction B: x-coordinate" },
    brief: (v) => `Attraction A is at (${v.a}, ${v.b}). Attraction B is on the same path, at (${v.c}, ${v.b}).`,
  }),
  "unit-7-b": coordinates({
    A: "Your sub", B: "the survey site", unit: "map units",
    flipY: "Your sub, point A, is at {A}.", flipX: "Your sub, point A, is at {A}.", highLow: "Numbers get greater as you go right on the map.",
    fields: { a: "Sub (A): x-coordinate", b: "Depth for both: y-coordinate", c: "Survey site (B): x-coordinate" },
    brief: (v) => `Your sub is at (${v.a}, ${v.b}). The survey site is at the same depth, at (${v.c}, ${v.b}).`,
  }),
  "unit-8-a": locks("first lock", "second lock", "a team"),
  "unit-8-b": {
    fields: { a: "Dollars each volunteer still needs to raise (x)", b: "Dollars each volunteer already has", c: "Number of volunteers" },
    checks: {
      addition: { ask: (v) => `Each volunteer already has $${v.b} and needs $${v.a + v.b}. Solve x + ${v.b} = ${v.a + v.b}. How many more dollars is x?`, unit: "dollars", name: ["dollars each still needs", "dólares que faltan a cada uno"] },
      multiplication: { ask: (v) => `${v.c} volunteers raise the same amount and reach $${v.c * v.a} together. Solve ${v.c}x = ${v.c * v.a}. How much does each one raise?`, unit: "dollars", name: ["dollars each raises", "dólares que junta cada uno"] },
      substitution: { ask: (v) => `Check your work. Put your answer in for x. What is x + ${v.b}?`, unit: "dollars", name: ["check of the first equation", "comprobación de la primera ecuación"] },
      boundary: { ask: (v) => `To meet the goal, a volunteer raises n dollars, where n ≥ ${v.a}. What is the smallest whole number that works?`, unit: "dollars", name: ["least that meets the goal", "lo mínimo para la meta"] },
      strict: { ask: (v) => `To BEAT the goal, a volunteer raises n dollars, where n > ${v.a}. What is the smallest whole number that works?`, unit: "dollars", name: ["least that beats the goal", "lo mínimo para superar la meta"] },
      difference: { ask: (v) => `Someone says x = ${v.a + 1} solves ${v.c}x = ${v.c * v.a}. How much more than ${v.c * v.a} is ${v.c} × ${v.a + 1}?`, unit: "dollars", name: ["how much too big", "cuánto se pasa"] },
    },
    brief: (v) => `${v.c} volunteers are raising money. Each one already has $${v.b} and needs $${v.a + v.b}.`,
  },
  "unit-8-c": locks("addition lock", "multiplication lock", "a teammate"),
  "unit-9-a": {
    fields: { a: "New subscribers each week", b: "Subscribers at the start", c: "Week to look at (x)" },
    checks: {
      zero: { ask: (v) => `The rule is y = ${f(v.a)}x + ${f(v.b)}. How many subscribers are there at week 0, the start?`, unit: "subscribers", name: ["subscribers at week 0", "suscriptores en la semana 0"] },
      one: { ask: () => "How many subscribers are there after 1 week?", unit: "subscribers", name: ["subscribers at week 1", "suscriptores en la semana 1"] },
      two: { ask: () => "How many subscribers are there after 2 weeks?", unit: "subscribers", name: ["subscribers at week 2", "suscriptores en la semana 2"] },
      target: { ask: (v) => `How many subscribers are there after ${v.c} weeks?`, unit: "subscribers", name: ["subscribers at your week", "suscriptores en tu semana"] },
      increase: { ask: () => "How many subscribers does the channel gain each week?", unit: "subscribers", name: ["new subscribers each week", "suscriptores nuevos por semana"] },
      delta: { ask: (v) => `How many subscribers does it gain from week 2 to week ${v.c}?`, unit: "subscribers", name: ["gain since week 2", "aumento desde la semana 2"] },
    },
    brief: (v) => `Your channel starts with ${f(v.b)} subscribers and gains ${f(v.a)} each week in this model.`,
  },
  "unit-9-b": {
    fields: { a: "Price for each lab hour ($)", b: "Fee to join ($)", c: "Lab hours to look at (x)" },
    checks: {
      zero: { ask: (v) => `The pass costs y = ${f(v.a)}x + ${f(v.b)} dollars for x lab hours. What does it cost for 0 hours?`, unit: "dollars", name: ["cost for 0 hours", "costo de 0 horas"] },
      one: { ask: () => "What does the pass cost for 1 hour?", unit: "dollars", name: ["cost for 1 hour", "costo de 1 hora"] },
      two: { ask: () => "What does the pass cost for 2 hours?", unit: "dollars", name: ["cost for 2 hours", "costo de 2 horas"] },
      target: { ask: (v) => `What does the pass cost for ${v.c} hours?`, unit: "dollars", name: ["cost for your hours", "costo de tus horas"] },
      increase: { ask: () => "How much does each extra hour add to the cost?", unit: "dollars", name: ["cost of one more hour", "costo de una hora más"] },
      delta: { ask: (v) => `How much more does it cost for ${v.c} hours than for 2 hours?`, unit: "dollars", name: ["extra cost after 2 hours", "costo extra después de 2 horas"] },
    },
    brief: (v) => `This pass costs $${f(v.b)} to join, plus $${f(v.a)} for each lab hour.`,
  },
  "unit-10-a": solids({ thing: "box", unit: "unit", material: "cardboard" }),
  "unit-10-b": solids({ thing: "model tank", unit: "unit", material: "material", open: true }),
  "unit-10-c": solids({ thing: "model pavilion", unit: "unit", material: "material" }),
  "world-architect": solids({ thing: "model landmark", unit: "unit", material: "material" }),
};

function locks(first, second, who) {
  return {
    fields: { a: "Secret number (x)", b: "Number added in the first clue", c: "Number multiplied in the second clue" },
    checks: {
      addition: { ask: (v) => `The ${first} says x + ${v.b} = ${v.a + v.b}. What is x?`, unit: "", name: ["secret number", "número secreto"] },
      multiplication: { ask: (v) => `The ${second} says ${v.c}x = ${v.c * v.a}. What is x?`, unit: "", name: ["secret from the second lock", "secreto del segundo candado"] },
      substitution: { ask: (v) => `Check the ${first}. Put your answer in for x. What is x + ${v.b}?`, unit: "", name: [`check of the ${first}`, "comprobación del primer candado"] },
      boundary: { ask: (v) => `A gate opens when n ≥ ${v.a}. What is the smallest whole number that opens it?`, unit: "", name: ["smallest number for the first gate", "número menor para la primera puerta"] },
      strict: { ask: (v) => `Another gate opens when n > ${v.a}. What is the smallest whole number that opens it?`, unit: "", name: ["smallest number for the second gate", "número menor para la segunda puerta"] },
      difference: { ask: (v) => `${cap(who)} tries x = ${v.a + 1} in ${v.c}x = ${v.c * v.a}. How much more than ${v.c * v.a} is ${v.c} × ${v.a + 1}?`, unit: "", name: ["how much too big", "cuánto se pasa"] },
    },
    brief: (v) => `Your starter clues are x + ${v.b} = ${v.a + v.b} and ${v.c}x = ${v.c * v.a}. Both locks share one secret number.`,
  };
}

/** What a setting asks for, one line each, in the order of `project.choices`. */
export const GOALS = {
  "pre-unit-a": "Seat everyone and stay in budget.", "unit-1-a": "Seat every guest and stay in budget.", "unit-1-b": "Pack every part and waste little wire.", "unit-1-c": "Give everyone a place and use whole fuel packs.",
  "unit-2-a": "Say what a typical build time is, and what that number hides.", "unit-2-b": "Pick the number that helps the team plan.", "statistics-a": "Write a headline the data can back up.", "statistics-b": "Tell an honest story about these visits.", "statistics-life": "Decide if the average is fair to everyone.",
  "unit-3-a": "Keep the same taste and find the better price.", "unit-3-b": "Compare two players fairly.",
  "unit-4-a": "Make an offer that fits the customer’s budget.", "unit-4-b": "Decide if this deal is the best choice.",
  "unit-5-a": "Fit the space and know what it costs.", "unit-5-b": "Balance floor space, storage and cost.",
  "unit-6-a": "Show that two ways to write the rule give the same score.",
  "unit-7-a": "Make a map visitors can follow.", "unit-7-b": "Send a position nobody can misread.",
  "unit-8-a": "Make clues another team can solve and check.", "unit-8-b": "Show each volunteer how much is enough.", "unit-8-c": "Make two clues that lead to the same secret.",
  "unit-9-a": "Predict the growth and say what could change.", "unit-9-b": "Say who should buy this pass.",
  "unit-10-a": "Hold enough and use less cardboard.", "unit-10-b": "Hold enough with an open top.", "unit-10-c": "Hold enough without wasting panels.", "world-architect": "Turn a big idea into a box you can measure.",
};

export const voiceFor = (project) => {
  const entry = VOICE[project?.id];
  return typeof entry === "function" ? entry(project.names) : entry || null;
};
/** Short name of one result, for chips and tables. */
export const resultName = (project, id, lang) => voiceFor(project)?.checks?.[id]?.name?.[lang === "es" ? 1 : 0] || "";
/** [setting, brief, goal] for one setting, or null when this mission has no authored brief. */
export function briefFor(project, index, values) {
  const voice = voiceFor(project);
  return voice?.brief ? [project.choices[index], voice.brief(values, index), GOALS[project.id]] : null;
}
