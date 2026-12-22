// An off-screen canvas to paint sprites on. Every kit module asks here, so the kit
// can also be imported and drawn with in node, where there is no document: there the
// surface accepts every call and paints nothing.

const nothing = () => {};
const blank = new Proxy(
  {},
  {
    get(o, k) {
      if (k in o) return o[k];
      if (k === "measureText") return () => ({ width: 0 });
      if (typeof k === "string" && k.startsWith("create")) return () => ({ addColorStop: nothing, setTransform: nothing });
      return nothing;
    },
    set(o, k, v) {
      o[k] = v;
      return true;
    },
  },
);

/** @returns {HTMLCanvasElement} */
export function sheet(w, h) {
  if (typeof document === "undefined") return /** @type {any} */ ({ width: w, height: h, getContext: () => blank });
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
