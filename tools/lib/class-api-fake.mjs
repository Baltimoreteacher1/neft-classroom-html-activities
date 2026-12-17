// The REAL /api/class endpoint on a REAL SQL engine (node:sqlite) behind a thin D1 adapter, for quest tests.
import { onRequest } from "../../functions/api/class/[[path]].js";
import { freshDb } from "../privacy-d1-fake.mjs";

function d1(sqlite) {
  const make = (sql, params) => ({
    bind: (...next) => make(sql, next),
    first: async () => sqlite.prepare(sql).get(...params) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...params) }),
    run: async () => ({
      success: true,
      meta: { changes: Number(sqlite.prepare(sql).run(...params).changes) },
    }),
  });
  return {
    prepare: (sql) => make(sql, []),
    async batch(statements) {
      const out = [];
      for (const s of statements) out.push(await s.run());
      return out;
    },
  };
}
export const TEACHER_KEY = "teacher-secret-for-tests";
export function classApi() {
  const env = { DB: d1(freshDb()), TEACHER_KEY };
  let ip = 0;
  /** Answers /api/class/* requests; anything else is undefined. */
  const handle = (request) => {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith("/api/class/")) return undefined;
    const next = new Request(request);
    next.headers.set("CF-Connecting-IP", `10.9.${Math.floor(++ip / 250)}.${ip % 250}`);
    return onRequest({
      request: next,
      env,
      params: { path: pathname.slice("/api/class/".length).split("/") },
    });
  };
  async function call(route, { headers = {}, body } = {}) {
    const res = await handle(
      new Request(
        `https://example.test/api/class/${route}`,
        body === undefined
          ? { headers }
          : {
              method: "POST",
              headers: { ...headers, "content-type": "application/json" },
              body: JSON.stringify(body),
            },
      ),
    );
    return { status: res.status, text: await res.clone().text(), json: await res.json() };
  }
  const teacher = { "x-teacher-key": TEACHER_KEY };
  /** A made-up class with made-up nicknames. */
  async function room(aliases) {
    const { json: cls } = await call("create", {
      headers: teacher,
      body: { app: "language", title: "Harbor room" },
    });
    const students = [];
    for (const alias of aliases)
      students.push((await call("join", { body: { code: cls.code, alias } })).json);
    return { ...cls, students };
  }
  const as = (s) => ({ "x-class-student": `${s.studentId}.${s.studentKey}` });
  const send = (cls, s, quest, at = Date.now()) =>
    call("progress", {
      headers: as(s),
      body: {
        code: cls.code,
        doc: "language",
        updatedAt: at,
        data: { accessLab: 1 },
        summary: { weekEvidence: 1, ...(quest ? { quest } : {}) },
      },
    });
  const setGoal = (cls, goal) =>
    call("settings", { headers: teacher, body: { code: cls.code, settings: { goal } } });
  return { handle, call, room, as, send, setGoal, teacher };
}
