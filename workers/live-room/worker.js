// tlp-live-room: the transport of Live Class Mode. One Durable Object per join code. The rules are in room.js.
//
// The sockets are accepted the plain way (no hibernation), so the object stays in memory while anyone is connected and
// spoken clips can live there and nowhere else. The rest of the room is written to the object's storage, so a restart
// does not end a lesson (only the clips of the open question are lost). Ending deletes everything at once; an alarm
// deletes a forgotten room three hours after it opened. Nothing a person typed or said is ever logged.
import { CODE_ALPHABET, codeFromBytes, isClassCode } from "../../shared/class-platform/contract.js";
import * as Room from "./room.js";

const CODE_LENGTH = 6;
const LIMITS = {
  sockets: 150,
  hostSlots: 10, // held back so a full room cannot lock the teacher out
  perSeat: 3,
  text: 4 * 1024,
  authMs: 10_000,
  perWindow: 40,
  windowMs: 10_000,
  saveMs: 1200,
};
const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const random = (bytes) => crypto.getRandomValues(new Uint8Array(bytes));
const token = () => [...random(24)].map((b) => b.toString(16).padStart(2, "0")).join("");
const hash = async (text) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text))));
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
const isToken = (v) => typeof v === "string" && /^[0-9a-f]{48}$/.test(v);
const sameHash = (a, b) =>
  a.length === b.length &&
  crypto.subtle.timingSafeEqual(new TextEncoder().encode(a), new TextEncoder().encode(b));
const CLIP_TYPE = /^audio\/(?:webm|ogg|mp4|aac|mpeg)(?:;\s*codecs=[\w.",]+)?$/;

export class LiveRoom {
  constructor(state) {
    this.state = state;
    this.room = null;
    this.clips = new Map(); // person id -> { type, bytes }; the open question only
    this.sockets = new Set(); // { ws, role, id, hits, since, clip }
    this.saving = 0;
    state.blockConcurrencyWhile(async () => {
      this.room = (await state.storage.get("room")) || null;
      if (!this.room) return;
      // After a restart nobody is connected yet, and the open question's clips are gone.
      for (const p of Object.values(this.room.people)) p.on = false;
      if (Room.current(this.room)?.kind === "speak") this.room.answers[this.room.index] = {};
    });
  }

  async fetch(request) {
    if (request.method === "POST") return this.create(await request.json());
    if (request.headers.get("Upgrade") !== "websocket") return json({ open: this.alive() });
    if (!this.alive()) return json({ error: "no-room" }, 404);
    if (this.sockets.size >= LIMITS.sockets + LIMITS.hostSlots) return json({ error: "full" }, 429);
    const { 0: client, 1: server } = new WebSocketPair();
    server.binaryType = "arraybuffer";
    server.accept();
    this.attach(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  alive() {
    return Boolean(this.room && this.room.phase !== "ended" && Date.now() < this.room.expiresAt);
  }

  async create(body) {
    if (this.room) return json({ error: "taken" }, 409);
    const hostToken = token();
    const made = Room.makeRoom({ ...body, hostHash: hex(await hash(hostToken)), now: Date.now() });
    if (!made.ok) return json({ error: made.error }, 400);
    this.room = made.room;
    await this.state.storage.put("room", this.room);
    await this.state.storage.setAlarm(this.room.expiresAt);
    return json({ code: this.room.code, hostToken, expiresAt: this.room.expiresAt });
  }

  attach(ws) {
    const link = {
      ws,
      role: "",
      id: "",
      hits: 0,
      since: Date.now(),
      clip: null,
      queue: Promise.resolve(),
    };
    this.sockets.add(link);
    const timer = setTimeout(() => !link.role && this.drop(link, 4401, "no-hello"), LIMITS.authMs);
    const gone = () => {
      clearTimeout(timer);
      if (!this.sockets.delete(link) || link.role !== "student" || !this.room) return;
      if ([...this.sockets].some((s) => s.id === link.id)) return;
      Room.leave(this.room, link.id);
      this.save();
      this.tellHosts();
    };
    ws.addEventListener("close", gone);
    ws.addEventListener("error", gone);
    // One message at a time per person, so a clip's bytes always follow the message that announced them.
    ws.addEventListener("message", (event) => {
      link.queue = link.queue
        .then(() => this.receive(link, event.data))
        .catch(() => this.drop(link, 1011, "error"));
    });
  }

  send(link, message) {
    try {
      link.ws.send(message instanceof ArrayBuffer ? message : JSON.stringify(message));
    } catch {
      /* the close event cleans up */
    }
  }

  drop(link, code, reason) {
    try {
      link.ws.close(code, reason);
    } catch {
      /* already closed */
    }
  }

  async receive(link, data) {
    if (!this.room) return this.drop(link, 4404, "ended");
    const now = Date.now();
    if (now - link.since > LIMITS.windowMs) Object.assign(link, { since: now, hits: 0 });
    if (++link.hits > LIMITS.perWindow) return this.drop(link, 4429, "too-fast");
    if (typeof data !== "string") return this.takeClip(link, data);
    if (data.length > LIMITS.text) return this.drop(link, 1009, "too-large");
    let msg;
    try {
      msg = JSON.parse(data);
    } catch {
      return this.drop(link, 1007, "not-json");
    }
    if (!msg || typeof msg !== "object") return;
    if (msg.t === "ping") return this.send(link, { t: "pong" });
    if (!link.role) return this.hello(link, msg);
    return link.role === "host" ? this.hostMessage(link, msg) : this.studentMessage(link, msg);
  }

  async hello(link, msg) {
    if (msg.t === "host") {
      if (!isToken(msg.token) || !sameHash(hex(await hash(msg.token)), this.room.hostHash))
        return this.drop(link, 4403, "not-host");
      link.role = "host";
      this.send(link, { t: "setup", now: Date.now(), ...Room.hostSetup(this.room) });
      return this.send(link, { t: "state", now: Date.now(), ...Room.hostView(this.room) });
    }
    if (msg.t !== "join") return this.drop(link, 4401, "no-hello");
    let seat = null;
    let session = "";
    if (isToken(msg.session)) {
      seat = Room.rejoin(this.room, hex(await hash(msg.session)));
      if (seat.error === "removed") return this.drop(link, 4410, "removed");
      if (seat.ok) session = msg.session;
    }
    if (!seat?.ok) {
      if (this.room.names === "choice" && !msg.name) return this.send(link, { t: "need-name" });
      session = token();
      const sessionHash = hex(await hash(session));
      if (!this.room) return this.drop(link, 4404, "ended");
      seat = Room.join(this.room, {
        name: msg.name,
        sessionHash,
        random: () => random(4).reduce((n, b) => n * 256 + b, 0) / 2 ** 32,
        now: Date.now(),
      });
      if (!seat.ok) return this.send(link, { t: "join-error", error: seat.error });
    }
    const mine = [...this.sockets].filter((s) => s.id === seat.id).length;
    const students = [...this.sockets].filter((s) => s.role === "student").length;
    if (mine >= LIMITS.perSeat || students >= LIMITS.sockets) return this.drop(link, 4429, "full");
    link.role = "student";
    link.id = seat.id;
    this.save();
    this.send(link, { t: "joined", session, name: this.room.people[seat.id].name });
    this.tellStudent(link);
    this.tellHosts();
  }

  studentMessage(link, msg) {
    if (msg.t === "clip") {
      const fine =
        CLIP_TYPE.test(String(msg.type)) && Number(msg.seconds) <= Room.ROOM.clipSeconds + 1;
      link.clip = fine ? { item: String(msg.item), type: String(msg.type) } : null;
      if (!fine) this.send(link, { t: "answer-error", error: "bad-clip" });
      return;
    }
    if (msg.t !== "answer") return;
    if (Room.current(this.room)?.kind === "speak") return;
    this.answered(
      link,
      Room.submit(this.room, link.id, {
        itemId: String(msg.item),
        value: msg.value,
        now: Date.now(),
      }),
    );
  }

  takeClip(link, bytes) {
    const clip = link.clip;
    link.clip = null;
    if (link.role !== "student" || !clip) return this.drop(link, 1003, "unexpected");
    const tooBig = !bytes.byteLength || bytes.byteLength > Room.ROOM.clipBytes;
    const wallFull = !this.clips.has(link.id) && this.clips.size >= Room.ROOM.clips;
    if (tooBig || wallFull || Room.current(this.room)?.kind !== "speak")
      return this.send(link, {
        t: "answer-error",
        error: tooBig ? "clip-too-big" : wallFull ? "wall-full" : "closed",
      });
    const result = Room.submit(this.room, link.id, {
      itemId: clip.item,
      value: true,
      now: Date.now(),
    });
    if (result.ok) this.clips.set(link.id, { type: clip.type, bytes });
    this.answered(link, result);
  }

  answered(link, result) {
    if (!result.ok) return this.send(link, { t: "answer-error", error: result.error });
    this.save();
    this.tellStudent(link);
    this.tellHosts();
  }

  async hostMessage(link, msg) {
    const now = Date.now();
    const room = this.room;
    let result;
    if (msg.t === "open") {
      result = Room.open(room, Number(msg.index));
      if (result.ok) this.clips.clear();
    } else if (msg.t === "reveal") result = Room.reveal(room);
    else if (msg.t === "timer") result = Room.setTimer(room, Number(msg.seconds) || 0, now);
    else if (msg.t === "teams") result = Room.setTeams(room, Number(msg.count) || 0);
    else if (msg.t === "hide-word") result = Room.hideWord(room, msg.word);
    else if (msg.t === "hide-answer") {
      result = Room.hideAnswer(room, String(msg.id));
      this.clips.delete(String(msg.id));
    } else if (msg.t === "remove") {
      const id = String(msg.id);
      result = Room.remove(room, id);
      this.clips.delete(id);
      for (const s of this.sockets) if (s.id === id) this.drop(s, 4410, "removed");
    } else if (msg.t === "clip-get") {
      const clip = room.phase === "revealed" && this.clips.get(String(msg.id));
      if (!clip) return this.send(link, { t: "clip-gone", id: String(msg.id) });
      this.send(link, { t: "clip", id: String(msg.id), type: clip.type });
      return this.send(link, clip.bytes);
    } else if (msg.t === "end") return this.end();
    else return;
    if (!result.ok) return this.send(link, { t: "host-error", error: result.error });
    if (msg.t === "open" || msg.t === "reveal") await this.saveNow();
    else this.save();
    this.tellHosts();
    if (["open", "reveal", "timer", "teams"].includes(msg.t))
      for (const s of this.sockets) if (s.role === "student") this.tellStudent(s);
  }

  tellHosts() {
    if (!this.room) return;
    const view = { t: "state", now: Date.now(), ...Room.hostView(this.room) };
    for (const s of this.sockets) if (s.role === "host") this.send(s, view);
  }

  tellStudent(link) {
    this.send(link, { t: "state", now: Date.now(), ...Room.studentView(this.room, link.id) });
  }

  /** Answers arrive in bursts, so they are written together about once a second. */
  save() {
    this.saving ||= setTimeout(() => this.saveNow(), LIMITS.saveMs);
  }

  async saveNow() {
    clearTimeout(this.saving);
    this.saving = 0;
    if (this.room) await this.state.storage.put("room", this.room);
  }

  async end() {
    Room.end(this.room);
    const summary = Room.summary(this.room);
    for (const s of this.sockets) {
      this.send(s, s.role === "host" ? { t: "ended", summary } : { t: "ended" });
      this.drop(s, 1000, "ended");
    }
    await this.erase();
  }

  async erase() {
    clearTimeout(this.saving);
    this.saving = 0;
    this.room = null;
    this.clips.clear();
    await this.state.storage.deleteAlarm();
    await this.state.storage.deleteAll();
  }

  async alarm() {
    for (const s of this.sockets) {
      this.send(s, { t: "ended" });
      this.drop(s, 1000, "ended");
    }
    await this.erase();
  }
}

/** Reached only through the Pages project's service binding (functions/api/live/[[path]].js), which checks the caller. */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ip = request.headers.get("CF-Connecting-IP") || "local";
    if (request.method === "POST" && url.pathname === "/rooms") {
      if (!(await env.CREATE_LIMIT.limit({ key: ip })).success)
        return json({ error: "too-many" }, 429);
      const body = await request.json();
      for (let i = 0; i < 6; i++) {
        // 248 is the largest multiple of the 31-letter alphabet in a byte: rejecting the rest keeps every letter equally likely.
        const bytes = [...random(32)].filter(
          (b) => b < Math.floor(256 / CODE_ALPHABET.length) * CODE_ALPHABET.length,
        );
        const code = codeFromBytes(bytes, CODE_LENGTH);
        const response = await env.ROOMS.get(env.ROOMS.idFromName(code)).fetch("https://room/", {
          method: "POST",
          body: JSON.stringify({ ...body, code }),
        });
        if (response.status !== 409) return response;
      }
      return json({ error: "try-again" }, 503);
    }
    const code = /^\/rooms\/([A-Z0-9]{6})$/.exec(url.pathname)?.[1] || "";
    if (request.method !== "GET" || !isClassCode(code)) return json({ error: "no-room" }, 404);
    if (!(await env.JOIN_LIMIT.limit({ key: ip })).success) return json({ error: "too-many" }, 429);
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  },
};
