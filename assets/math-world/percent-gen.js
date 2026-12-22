/**
 * Unit 4 (percents) generators for window.StudioGen, the gap left by assets/studio-gen/ (no percent skill there).
 * Loaded after assets/studio-gen/core.js by the Math World practice page. They live here because every file in
 * assets/studio-gen/ is stamped into every practice-studio page. Tags are taxonomy ids from misconceptions.json.
 * tools/math-world.test.mjs runs every generator at every level over many seeds.
 */
(() => {
  const G = /** @type {any} */ (window).StudioGen;
  /** Exact hundredths -> text: 1250 -> "12.5". */
  const dec = (hundredths) => String(hundredths / 100);
  const money = (hundredths) =>
    hundredths % 100 ? (hundredths / 100).toFixed(2) : String(hundredths / 100);
  /** Typed wrong answers, without the right one or repeats. */
  const slips = (right, list) => {
    const seen = new Set([G.value(right)]);
    return list.filter((w) => {
      const v = G.value(w.v);
      if (!Number.isFinite(v) || seen.has(v)) return false;
      seen.add(v);
      return true;
    });
  };
  const slip = (v, tag, f, fEs) => ({ v: String(v), tag, f, fEs });
  const near = (a, b) => Math.abs(a - b) < 1e-9;

  G.register("percentOfWhole", {
    title: "Name the percent",
    titleEs: "Nombrar el porcentaje",
    levels: 4,
    make(rng, level) {
      const d =
        level === 1
          ? 100
          : rng.pick(
              level === 2 ? [10, 20, 25, 50] : level === 3 ? [4, 5, 20, 25] : [20, 25, 40, 50],
            );
      // level 4 asks about more than one whole, so the percent is over 100
      const n = level === 4 ? d + rng.int(1, d - 1) : rng.int(1, d - 1);
      const times100 = (n * 10000) / d;
      const a = dec(times100);
      const whole = level === 4;
      return G.num({
        tol: 1e-9,
        q: whole
          ? `One full set is ${d} tiles. A student has ${n} tiles. What percent of one set is that?`
          : `${n} of ${d} equal parts are shaded. What percent is shaded?`,
        qEs: whole
          ? `Un juego completo tiene ${d} fichas. Un estudiante tiene ${n} fichas. ¿Qué porcentaje de un juego es?`
          : `${n} de ${d} partes iguales están sombreadas. ¿Qué porcentaje está sombreado?`,
        a,
        unit: "%",
        viz: d <= 25 && !whole ? { t: "bar1", n, d } : undefined,
        x: `Percent means out of 100. ${n} ÷ ${d} × 100 = ${a}, so it is ${a}%.`,
        xEs: `Porcentaje significa de cada 100. ${n} ÷ ${d} × 100 = ${a}, así que es ${a}%.`,
        h: ["Percent means out of 100.", `Ask what ${n} out of ${d} is when the whole is 100.`],
        hEs: [
          "Porcentaje significa de cada 100.",
          `Piensa cuánto es ${n} de ${d} cuando el total es 100.`,
        ],
        fw: slips(a, [
          slip(
            n,
            "percent-part-count-as-percent",
            `${n} counts the parts. A percent is out of 100.`,
            `${n} cuenta las partes. Un porcentaje es de cada 100.`,
          ),
          slip(
            d,
            "percent-total-as-percent",
            `${d} is how many parts make the whole.`,
            `${d} es cuántas partes forman el total.`,
          ),
          slip(
            dec(times100 / 100),
            "percent-conversion-skipped",
            "That is the decimal. Multiply by 100 to write a percent.",
            "Ese es el decimal. Multiplica por 100 para escribir un porcentaje.",
          ),
        ]),
        meta: { n, d },
      });
    },
    check(item) {
      const { n, d } = item.meta;
      return near((G.value(item.a) * d) / 100, n)
        ? true
        : "that percent of the whole is not the part";
    },
  });

  G.register("percentForms", {
    title: "Fractions, decimals and percents",
    titleEs: "Fracciones, decimales y porcentajes",
    levels: 4,
    make(rng, level) {
      const d = rng.pick(
        level === 1
          ? [2, 4, 5, 10]
          : level === 2
            ? [10, 20, 25, 50]
            : level === 3
              ? [8, 20, 25, 40]
              : [5, 8, 20, 25],
      );
      const n = rng.int(1, level === 4 ? 2 * d : d - 1);
      const pct = dec((n * 10000) / d);
      const to = level === 3 ? "decimal" : rng.pick(["percent", "decimal", "fraction"]);
      const decimal = String(n / d);
      const stems = {
        percent: [`Write ${n}/${d} as a percent.`, `Escribe ${n}/${d} como porcentaje.`, pct],
        decimal: [`Write ${pct}% as a decimal.`, `Escribe ${pct}% como decimal.`, decimal],
        fraction: [`Write ${pct}% as a fraction.`, `Escribe ${pct}% como fracción.`, G.frac(n, d)],
      };
      const [q, qEs, a] = stems[to];
      return G.num({
        tol: 1e-9,
        q,
        qEs,
        a,
        unit: to === "percent" ? "%" : undefined,
        x: `${n}/${d} = ${decimal} = ${pct}%. A percent is a number of hundredths.`,
        xEs: `${n}/${d} = ${decimal} = ${pct}%. Un porcentaje es una cantidad de centésimos.`,
        h: [
          "A percent is a number out of 100.",
          to === "percent"
            ? `Find the number of hundredths equal to ${n}/${d}.`
            : `Start by writing ${pct}% as ${pct} out of 100.`,
        ],
        hEs: [
          "Un porcentaje es una cantidad de cada 100.",
          to === "percent"
            ? `Halla cuántos centésimos equivalen a ${n}/${d}.`
            : `Empieza escribiendo ${pct}% como ${pct} de cada 100.`,
        ],
        fw: slips(a, [
          to === "percent"
            ? slip(
                `${n}.${d}`,
                "notation-digits-joined",
                "The two numbers of a fraction are not the digits of the percent. Divide first.",
                "Los dos números de una fracción no son las cifras del porcentaje. Primero divide.",
              )
            : slip(
                pct,
                "percent-conversion-skipped",
                "The digits stayed the same. A percent is hundredths, so divide by 100.",
                "Las cifras quedaron iguales. Un porcentaje son centésimos, así que divide entre 100.",
              ),
          to === "percent"
            ? slip(
                decimal,
                "percent-conversion-skipped",
                "That is the decimal form. Multiply by 100 for the percent.",
                "Esa es la forma decimal. Multiplica por 100 para el porcentaje.",
              )
            : slip(
                String(n * d),
                "equiv-conversion-not-checked",
                "Check the size: does your number match the percent?",
                "Revisa el tamaño: ¿tu número coincide con el porcentaje?",
              ),
        ]),
        meta: { n, d, to },
      });
    },
    check(item) {
      const { n, d, to } = item.meta;
      const v = G.value(item.a);
      return near(to === "percent" ? v / 100 : v, n / d)
        ? true
        : "not the same amount as the fraction";
    },
  });

  G.register("percentEstimate", {
    title: "Estimate a percent of a number",
    titleEs: "Estimar el porcentaje de un número",
    levels: 4,
    make(rng, level) {
      const bench = rng.pick(level === 1 ? [10, 50] : level === 2 ? [10, 25, 50] : [25, 50, 75]);
      const p = bench + rng.pick(bench === 10 ? [-1, 1] : level === 4 ? [-2, -1, 1, 2] : [-1, 1]);
      const round = 40 * rng.int(2, level === 1 ? 5 : 12);
      const n = round + rng.pick([-2, -1, 1, 2]);
      const right = (bench * round) / 100;
      const wrong = [
        {
          v: String(right * 10),
          tag: "pest-benchmark-percent-mixed",
          f: "That is much too big. Check which benchmark you used.",
          fEs: "Es demasiado grande. Revisa qué porcentaje de referencia usaste.",
        },
        {
          v: String(right / 10),
          tag: "pest-benchmark-percent-mixed",
          f: "That is much too small. Compare it with 10% of the number.",
          fEs: "Es demasiado pequeño. Compáralo con el 10% del número.",
        },
        {
          v: String(round - right),
          tag: "pest-percent-fraction-mismatch",
          f: "That matches a different fraction of the number.",
          fEs: "Eso corresponde a otra fracción del número.",
        },
        {
          v: String(round),
          tag: "pest-size-unchecked",
          f: "That is about the whole number, not a part of it.",
          fEs: "Eso es casi todo el número, no una parte.",
        },
        {
          v: String(2 * right),
          tag: "pest-benchmark-scaled-wrongly",
          f: "That is about twice the percent you need.",
          fEs: "Eso es más o menos el doble del porcentaje que necesitas.",
        },
      ];
      const item = G.mc(rng, {
        q: `About how much is ${p}% of ${n}?`,
        qEs: `¿Aproximadamente cuánto es ${p}% de ${n}?`,
        right: { v: String(right) },
        // a distractor that is itself a fair estimate would make two answers right
        wrong: wrong.filter((w) => Math.abs(Number(w.v) * 100 - p * n) > 0.3 * p * n),
        x: `${p}% is close to ${bench}% and ${n} is close to ${round}. ${bench}% of ${round} is ${right}.`,
        xEs: `${p}% está cerca de ${bench}% y ${n} está cerca de ${round}. El ${bench}% de ${round} es ${right}.`,
        h: ["Change both numbers to friendly numbers.", `Use ${bench}% and ${round}.`],
        hEs: ["Cambia los dos números por números fáciles.", `Usa ${bench}% y ${round}.`],
        meta: { p, n },
      });
      // G.mc does not carry the misconception tags over; line them up with the shuffled choices
      item.tag = item.c.map((c, i) => (i === item.a ? "" : wrong.find((w) => w.v === c).tag));
      return item;
    },
    check(item) {
      const { p, n } = item.meta;
      const exact = (p * n) / 100;
      const off = item.c.map((c) => Math.abs(G.value(c) - exact) / exact);
      if (off[item.a] > 0.15) return "the keyed estimate is not close";
      return off.every((o, i) => i === item.a || o > 0.3) ? true : "a second choice is also close";
    },
  });

  G.register("percentOfNumber", {
    title: "Find the percent of a number",
    titleEs: "Hallar el porcentaje de un número",
    levels: 4,
    make(rng, level) {
      const p =
        level === 1
          ? rng.pick([10, 25, 50])
          : level === 4
            ? rng.pick([1, 5, 110, 120, 150])
            : 5 * rng.int(1, 19);
      const n = 20 * rng.int(1, level === 1 ? 6 : 15);
      const part = p * n; // hundredths
      const sale = level === 3;
      const a = sale ? money(n * 100 - part) : money(part);
      return G.num({
        tol: 1e-9,
        q: sale
          ? `A jacket costs $${n}. It is ${p}% off. What is the sale price in dollars?`
          : `What is ${p}% of ${n}?`,
        qEs: sale
          ? `Una chaqueta cuesta $${n}. Tiene ${p}% de descuento. ¿Cuál es el precio con descuento en dólares?`
          : `¿Cuánto es ${p}% de ${n}?`,
        a,
        unit: sale ? "$" : undefined,
        x: sale
          ? `${p}% of $${n} is $${money(part)}. $${n} − $${money(part)} = $${a}.`
          : `${p}% of ${n} = ${p} × ${n} ÷ 100 = ${a}.`,
        xEs: sale
          ? `El ${p}% de $${n} es $${money(part)}. $${n} − $${money(part)} = $${a}.`
          : `El ${p}% de ${n} = ${p} × ${n} ÷ 100 = ${a}.`,
        h: [
          "Percent means out of 100.",
          sale
            ? `First find ${p}% of ${n}. Then take it off the price.`
            : `Find 10% or 1% of ${n} first.`,
        ],
        hEs: [
          "Porcentaje significa de cada 100.",
          sale
            ? `Primero halla el ${p}% de ${n}. Luego réstalo del precio.`
            : `Primero halla el 10% o el 1% de ${n}.`,
        ],
        fw: slips(a, [
          sale
            ? slip(
                money(part),
                "multi-step-stopped-early",
                "That is the discount. The question asks what you pay.",
                "Ese es el descuento. La pregunta es cuánto pagas.",
              )
            : slip(
                dec(Math.round((n * 100) / p)),
                "pof-divided-by-percent-number",
                `That divides ${n} by ${p}. ${p}% means ${p} out of every 100.`,
                `Eso divide ${n} entre ${p}. ${p}% significa ${p} de cada 100.`,
              ),
          sale
            ? slip(
                n - p,
                "percent-used-as-whole-number",
                `${p}% is not the same as $${p}.`,
                `${p}% no es lo mismo que $${p}.`,
              )
            : slip(
                money(part * 10),
                "pof-percent-wrong-decimal",
                "Check the decimal point. Compare your answer with 10% of the number.",
                "Revisa el punto decimal. Compara tu respuesta con el 10% del número.",
              ),
          slip(
            p,
            "percent-used-as-whole-number",
            "That is the percent itself, not an amount.",
            "Ese es el porcentaje, no una cantidad.",
          ),
        ]),
        meta: { p, n, sale },
      });
    },
    check(item) {
      const { p, n, sale } = item.meta;
      const amount = sale ? n - G.value(item.a) : G.value(item.a);
      return near((amount * 100) / n, p) ? true : "that amount is not the percent of the number";
    },
  });

  G.register("percentFindWhole", {
    title: "Find the whole",
    titleEs: "Hallar el total",
    levels: 4,
    make(rng, level) {
      const p = rng.pick(
        level === 1
          ? [10, 25, 50]
          : level === 2
            ? [20, 40, 60, 75]
            : level === 3
              ? [5, 15, 30, 80]
              : [5, 35, 45, 120],
      );
      const whole = 20 * rng.int(2, level === 1 ? 8 : 20);
      const part = money(p * whole);
      return G.num({
        tol: 1e-9,
        q:
          level >= 3
            ? `A team has finished ${part} laps. That is ${p}% of its goal. How many laps is the goal?`
            : `${part} is ${p}% of what number?`,
        qEs:
          level >= 3
            ? `Un equipo ha completado ${part} vueltas. Eso es ${p}% de su meta. ¿De cuántas vueltas es la meta?`
            : `¿${part} es el ${p}% de qué número?`,
        a: String(whole),
        x: `${p}% of the whole is ${part}. ${part} ÷ ${p} × 100 = ${whole}.`,
        xEs: `El ${p}% del total es ${part}. ${part} ÷ ${p} × 100 = ${whole}.`,
        h: [`${part} is the part. The whole is 100%.`, `Find 1% first: divide ${part} by ${p}.`],
        hEs: [
          `${part} es la parte. El total es 100%.`,
          `Primero halla el 1%: divide ${part} entre ${p}.`,
        ],
        fw: slips(String(whole), [
          slip(
            dec(Math.round(p * p * whole) / 100),
            "whole-percent-taken-of-part",
            `That is ${p}% of ${part}. Here ${part} is already the ${p}%.`,
            `Ese es el ${p}% de ${part}. Aquí ${part} ya es el ${p}%.`,
          ),
          slip(
            dec(Math.round(p * whole * (1 + p / 100))),
            "whole-percent-added-to-part",
            "Adding a percent to the part does not rebuild the whole.",
            "Sumar un porcentaje a la parte no forma el total.",
          ),
          slip(
            part,
            "whole-part-treated-as-whole",
            `${part} is only the part.`,
            `${part} es solo la parte.`,
          ),
          slip(
            whole * 10,
            "whole-percent-decimal-misplaced",
            "Check the decimal point in the percent.",
            "Revisa el punto decimal del porcentaje.",
          ),
        ]),
        meta: { p, whole, part },
      });
    },
    check(item) {
      const { p, part } = item.meta;
      return near((G.value(item.a) * p) / 100, Number(part))
        ? true
        : "that percent of the answer is not the part";
    },
  });
})();
