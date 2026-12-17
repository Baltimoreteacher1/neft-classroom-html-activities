// The browser end of a live room: one WebSocket that says hello, comes back by itself after a dropped connection, and
// pairs a clip's bytes with the message that announced them. No name, token or answer ever goes into an address.
const CLOSED_FOR_GOOD = new Set([1000, 4403, 4404, 4410]);
const PING_MS = 25_000;

const api = (path) => `/api/live/${path}`;

export async function liveStatus(demo, fetchImpl = fetch) {
  try {
    const r = await fetchImpl(`${api("status")}?demo=${encodeURIComponent(demo)}`, { headers: { Accept: "application/json" } });
    const body = await r.json();
    return body.ok ? body : { open: false, reason: "offline", teacher: false };
  } catch {
    return { open: false, reason: "offline", teacher: false };
  }
}

/** `teacher` is { code, pass } for a class passcode, or null when the teacher is signed in with Google. */
export async function openRoom({ demo, title, items, names, teams, teacher }, fetchImpl = fetch) {
  try {
    const r = await fetchImpl(api("rooms"), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(teacher?.pass ? { "x-class-teacher": teacher.pass } : {}) },
      body: JSON.stringify({ demo, title, items, names, teams, classCode: teacher?.code || "" }),
    });
    const body = await r.json();
    return body.hostToken ? { ok: true, ...body } : { ok: false, error: body.error || "offline" };
  } catch {
    return { ok: false, error: "offline" };
  }
}

/**
 * connect({ code, hello, onMessage, onClip, onStatus }) -> { send, sendClip, close }
 *   hello()    the first message, asked again on every reconnect (it may hold a newer session)
 *   onStatus   "connecting" | "open" | "lost" | "gone:<code>" ("gone" is final: ended, removed or no such room)
 */
export function connect({ code, hello, onMessage, onClip = () => {}, onStatus = () => {}, Socket = WebSocket }) {
  let ws = null;
  let closed = false;
  let tries = 0;
  let opened = false;
  let clipHead = null;
  let retry = 0;
  const ping = setInterval(() => send({ t: "ping" }), PING_MS);

  function send(message) {
    if (ws?.readyState !== 1) return false;
    ws.send(JSON.stringify(message));
    return true;
  }
  function finish(status) {
    if (closed) return;
    closed = true;
    clearInterval(ping);
    clearTimeout(retry);
    globalThis.removeEventListener?.("online", now);
    onStatus(status);
  }
  function now() {
    clearTimeout(retry);
    if (!closed && (!ws || ws.readyState > 1)) dial();
  }
  function dial() {
    if (closed) return;
    onStatus(opened ? "lost" : "connecting");
    const at = new URL(api(`rooms/${code}/socket`), location.href);
    at.protocol = at.protocol === "https:" ? "wss:" : "ws:";
    const mine = new Socket(at);
    ws = mine;
    mine.binaryType = "arraybuffer";
    mine.addEventListener("open", () => {
      opened = true;
      tries = 0;
      onStatus("open");
      send(hello());
    });
    mine.addEventListener("message", (event) => {
      if (typeof event.data !== "string") {
        const head = clipHead;
        clipHead = null;
        if (head) onClip(head, event.data);
        return;
      }
      const msg = JSON.parse(event.data);
      if (msg.t === "clip") clipHead = msg;
      else if (msg.t !== "pong") onMessage(msg);
    });
    mine.addEventListener("close", (event) => {
      if (closed || ws !== mine) return;
      if (CLOSED_FOR_GOOD.has(event.code)) return finish(`gone:${event.code}`);
      // A browser hides why a socket was refused. Three refusals before the first hello mean there is no such room.
      if (!opened && ++tries >= 3) return finish("gone:4404");
      if (opened && ++tries > 40) return finish("gone:lost");
      if (opened) onStatus("lost");
      retry = setTimeout(dial, opened ? Math.min(8000, 400 * 1.6 ** Math.min(tries, 8)) : 250);
    });
  }
  globalThis.addEventListener?.("online", now);
  dial();
  return {
    send,
    sendClip(head, bytes) {
      return send({ t: "clip", ...head }) && (ws.send(bytes), true);
    },
    close() {
      if (closed) return;
      closed = true;
      clearInterval(ping);
      clearTimeout(retry);
      globalThis.removeEventListener?.("online", now);
      ws?.close(1000, "left");
    },
  };
}
