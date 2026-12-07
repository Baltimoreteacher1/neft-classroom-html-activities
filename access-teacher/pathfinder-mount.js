// Mounts the Teacher "Find your way" pathfinder chart inside Teacher Hub pages (/access-teacher/ and /access-teacher/classroom/).
// Reuses the shared Language Page pathfinder tree (/lp/assets/pathfinder-data.json) and chart renderer (/lp/assets/pathfinder.js).
const ASSETS = "/lp/assets";

function ensureCss(v = "") {
  if (document.querySelector(`link[href^="${ASSETS}/pathfinder.css"]`)) return Promise.resolve();
  return new Promise((resolve) => {
    const link = Object.assign(document.createElement("link"), {
      rel: "stylesheet",
      href: `${ASSETS}/pathfinder.css?v=${v}`,
    });
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", resolve, { once: true });
    document.head.append(link);
  });
}

function linkPrefix() {
  const host = location.hostname;
  return host === "thelanguagepage.com" || host === "www.thelanguagepage.com" || /^(localhost|127\.0\.0\.1)$/.test(host)
    ? ""
    : "https://thelanguagepage.com";
}

export async function mountTeacherPathfinder(host) {
  if (!host) return;
  try {
    const res = await fetch(`${ASSETS}/pathfinder-data.json`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`pathfinder-data ${res.status}`);
    const trees = await res.json();
    const script = `${ASSETS}/pathfinder.js?v=${trees.v?.js || ""}`;
    const [chart] = await Promise.all([import(script), ensureCss(trees.v?.css)]);
    if (!host.isConnected) return;
    const prefix = linkPrefix();
    const el = host.querySelector('[data-pf="teacher"]');
    if (el && trees.teacher) {
      chart.mountPathfinder(el, trees.teacher, { lang: () => "en", prefix });
      host.hidden = false;
    }
  } catch {
    host.remove();
  }
}
