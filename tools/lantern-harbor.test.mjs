import * as L from "../access-practice-lab/src/games/lantern-harbor-logic.js";

let n = 0;
for (const band of ["K", "1", "2-3", "3-5", "6-8"])
  for (let night = 0; night < 3; night++)
    for (let call = 0; call < 4; call++)
      for (let seed = 1; seed < 60; seed++) {
        const h = L.makeHarbor(band, night, call, seed);
        n++;
        const cfg = L.BANDS[band];
        if (h.fewest !== cfg.needs[night].length) throw new Error("fewest " + band + night);
        const w = h.harbor.find((t) => t.id === h.wishId);
        const words = h.need.map((cat) => ({ cat, val: w[cat] }));
        if (L.judgeCall(h.harbor, h.wishId, words).type !== "deliver")
          throw new Error("need call fails");
        for (const c of h.need) {
          const less = words.filter((x) => x.cat !== c);
          if (L.judgeCall(h.harbor, h.wishId, less).type === "deliver")
            throw new Error("not needed " + c + " " + band + night);
        }
      }
console.log("ok", n);
