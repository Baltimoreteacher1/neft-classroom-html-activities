// Student login names and PINs, class codes, and the sign-in that checks them.
//
// A PIN has only 10,000 values, so it is never enough alone: it counts only beside a login name with about 30 bits of
// randomness, wrong tries lock that name, and the stored hash is keyed with a server secret, so a copied database cannot
// be searched for PINs.
import { audit, cleanLine, deny, flag } from "./access.js";
import {
  error,
  get,
  hash,
  id,
  json,
  limited,
  privateHash,
  run,
  sessionInsert,
  stmt,
} from "./core.js";
import { deriveBits } from "./pin-hash.js";

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no I, L, O, 0 or 1: they are misread on a printed card
const WORDS =
  "apple bear bird boat book cloud comet coral crane deer dove drum eagle fern finch fish forest fox garden grape harbor hawk heron honey island jade kite lake lark leaf lemon lily lion maple meadow mint moon moss ocean olive orchid otter owl panda peach pearl pine plum pond quail rain raven reef river robin rose sage seal shell sky snow spark sparrow spruce star stone storm sun swan tiger trail tulip turtle valley violin wave whale willow wind wolf wren zebra".split(
    " ",
  );
export const PIN = /^\d{4}$/;
const LOGIN = /^[a-z]{3,8}-[A-HJKMNP-Z2-9]{5}$/;
const CLASS_CODE = /^[A-HJKMNP-Z2-9]{8}$/;
// 0000, 1234, 1212 and the like are the first guesses anyone makes.
const WEAK_PIN =
  /^(\d)\1{3}$|^(\d\d)\2$|^(?:0123|1234|2345|3456|4567|5678|6789|9876|8765|7654|6543|5432|4321|3210)$/;
export const strongPin = (pin) => PIN.test(pin ?? "") && !WEAK_PIN.test(pin);

function pick(list) {
  // Rejection sampling keeps every choice equally likely.
  const max = Math.floor(2 ** 32 / list.length) * list.length;
  for (;;) {
    const [n] = crypto.getRandomValues(new Uint32Array(1));
    if (n < max) return list[n % list.length];
  }
}
const letters = (count) => Array.from({ length: count }, () => pick(LETTERS)).join("");
export const newLoginId = () => `${pick(WORDS)}-${letters(5)}`;
export const newShareCode = () => `T-${letters(10)}`;
export function newPin() {
  for (;;) {
    const pin = Array.from({ length: 4 }, () => pick("0123456789")).join("");
    if (strongPin(pin)) return pin;
  }
}
export function readLoginId(value) {
  const text = cleanLine(value, 20).replace(/\s*-\s*|\s+/, "-");
  const [word = "", code = ""] = text.split("-");
  const login = `${word.toLowerCase()}-${code.toUpperCase()}`;
  return LOGIN.test(login) ? login : "";
}
export const readClassCode = (value) => {
  const code = cleanLine(value, 20).toUpperCase().replace(/[\s-]/g, "");
  return CLASS_CODE.test(code) ? code : "";
};

export async function hashPin(env, pin, salt = id()) {
  const keyed = await privateHash(env, "connect-pin-v1", `${salt}\0${pin}`);
  return `v1$${salt}$${await deriveBits(keyed, salt)}`;
}
async function pinMatches(env, pin, stored) {
  const salt = stored.split("$")[1];
  const actual = await hashPin(env, pin, salt);
  let difference = actual.length ^ stored.length;
  for (let i = 0; i < actual.length; i++) difference |= actual.charCodeAt(i) ^ stored.charCodeAt(i);
  return difference === 0;
}

export async function newCredential(env, now, learnerId, pin = newPin(), mustChange = 1) {
  const loginId = newLoginId();
  return { loginId, pin, values: [learnerId, loginId, await hashPin(env, pin), mustChange, now] };
}
export const insertCredential = (db, values) =>
  stmt(
    db,
    "INSERT INTO connect_credential(learner_id,login_id,pin_hash,must_change,updated_at) VALUES (?,?,?,?,?)",
    ...values,
  );
export const endSessions = (db, learnerId) =>
  stmt(db, "DELETE FROM connect_session WHERE role='student' AND subject_id=?", learnerId);

export const guardKey = (env, login) => privateHash(env, "connect-pin-guard", login);
// From one place, 5 wrong tries on a name wait 5 minutes and 10 wait an hour, so a classmate or stranger slows only their
// own network. After 100 wrong tries from anywhere, with no right one between, the name waits for a new card: at most
// one PIN in a hundred can ever be tried.
const NAME_LIMIT = 100;
const DUMMY = `v1$${"A".repeat(24)}$${"A".repeat(43)}`;

/** POST pin/signin {loginId, pin, trusted}. One answer for a wrong name and a wrong PIN, and the same lock for both. */
export async function pinSignin(ctx) {
  const { db, env, body, now, session, request } = ctx;
  if (await limited(ctx, "pin-signin", 600)) return error("try-later", 429);
  const login = readLoginId(body.loginId);
  const pin = typeof body.pin === "string" ? body.pin.trim() : "";
  if (!login || !PIN.test(pin)) return error("wrong-login", 401);
  const key = await guardKey(env, login);
  // Count the try and set any lock in one transaction, before the PIN is checked, so parallel guesses cannot slip
  // through. No row comes back while this place is locked out of the name.
  const client = await privateHash(
    env,
    "connect-pin-client",
    request.headers.get("CF-Connecting-IP") || "local",
  );
  const counted = await get(
    db,
    `INSERT INTO connect_pin_guard VALUES (?1,?3,1,0,?2) ON CONFLICT(login_hash,client_hash) DO UPDATE SET
       fails=fails+1, updated_at=?2, locked_until=CASE
         WHEN fails+1>=10 THEN ?2+3600000 WHEN fails+1>=5 THEN ?2+300000 ELSE 0 END
     WHERE locked_until<=?2 RETURNING fails`,
    key,
    now,
    client,
  );
  if (!counted) return error("locked", 429);
  const total = await get(
    db,
    `INSERT INTO connect_pin_guard VALUES (?1,'',1,0,?2) ON CONFLICT(login_hash,client_hash) DO UPDATE SET
       fails=MIN(fails+1,${NAME_LIMIT + 1}), updated_at=?2 RETURNING fails`,
    key,
    now,
  );
  if (total.fails > NAME_LIMIT) return error("ask-teacher", 429);
  const found = await get(
    db,
    `SELECT c.learner_id AS learnerId,c.pin_hash AS pinHash,c.must_change AS mustChange FROM connect_credential c
     WHERE c.login_id=? AND c.status='active'`,
    login,
  );
  const waiting = found
    ? null
    : await get(
        db,
        "SELECT pin_hash AS pinHash FROM connect_join_request WHERE login_id=? AND expires_at>?",
        login,
        now,
      );
  const right = await pinMatches(env, pin, (found ?? waiting)?.pinHash ?? DUMMY);
  if (!right || !(found || waiting)) return error("wrong-login", 401);
  await run(db, "DELETE FROM connect_pin_guard WHERE login_hash=?", key);
  if (waiting) return error("waiting", 403);
  const next = await sessionInsert(db, "student", found.learnerId, now, {
    shared: body.trusted !== true,
  });
  await db.batch([
    ...(session ? [stmt(db, "DELETE FROM connect_session WHERE id=?", session.sessionId)] : []),
    next.statement,
    stmt(
      db,
      "UPDATE connect_credential SET last_active_at=? WHERE learner_id=?",
      now,
      found.learnerId,
    ),
  ]);
  return json({ ok: true, role: "student", mustChange: Boolean(found.mustChange) }, 200, {
    "Set-Cookie": next.cookie,
  });
}

/** POST pin/change {pin, newPin}: the student proves the old PIN first. Other devices are signed out. */
export async function pinChange(ctx) {
  const { db, env, body, now, session } = ctx;
  if (session?.role !== "student") return error("unauthorized", 401);
  if (await limited(ctx, `pin-change-${session.subjectId}`, 10)) return error("try-later", 429);
  if (!strongPin(body.newPin)) return error("weak-pin");
  const row = await get(
    db,
    "SELECT pin_hash AS pinHash FROM connect_credential WHERE learner_id=? AND status='active'",
    session.subjectId,
  );
  if (!row || !PIN.test(body.pin ?? "") || !(await pinMatches(env, body.pin, row.pinHash)))
    return error("wrong-login", 401);
  await db.batch([
    stmt(
      db,
      "UPDATE connect_credential SET pin_hash=?,must_change=0,updated_at=? WHERE learner_id=?",
      await hashPin(env, body.newPin),
      now,
      session.subjectId,
    ),
    stmt(
      db,
      "DELETE FROM connect_session WHERE role='student' AND subject_id=? AND id<>?",
      session.subjectId,
      session.sessionId,
    ),
    audit(ctx, "pin-changed", session.subjectId),
  ]);
  return { ok: true };
}

const CODE_DAYS = 14;
export async function issueClassCode(ctx, classroomId, seats) {
  const code = letters(8);
  const expiresAt = ctx.now + CODE_DAYS * 86_400_000;
  await ctx.db.batch([
    stmt(ctx.db, "DELETE FROM connect_class_code WHERE classroom_id=?", classroomId),
    stmt(
      ctx.db,
      "INSERT INTO connect_class_code VALUES (?,?,?,?,?)",
      await hash(code),
      classroomId,
      seats,
      expiresAt,
      ctx.now,
    ),
  ]);
  return { code, expiresAt, seats };
}

const classForCode = async (ctx, code) =>
  code
    ? get(
        ctx.db,
        `SELECT c.id,o.data_mode AS dataMode FROM connect_class_code k
         JOIN connect_classroom c ON c.id=k.classroom_id AND c.archived_at IS NULL
         JOIN connect_org o ON o.id=c.org_id AND o.archived_at IS NULL
         WHERE k.code_hash=? AND k.remaining>0 AND k.expires_at>?`,
        await hash(code),
        ctx.now,
      )
    : null;

/**
 * POST join {code, alias, pin}. Makes a request, not an account. The answer names no class and no teacher, so a guessed
 * code shows nothing. A signed-in student asks with the account they have.
 */
export async function joinClass(ctx) {
  const { db, env, body, now, session } = ctx;
  if (!(await flag(ctx, "join_requests"))) return error("join-off", 403);
  if (await limited(ctx, "join", 120)) return error("try-later", 429);
  const code = readClassCode(body.code);
  const room = await classForCode(ctx, code);
  if (!room) return error("invalid-code", 401);
  const returning = session?.role === "student" ? session.subjectId : null;
  // A made-up class has made-up students only, so nobody may type themselves into it.
  if (!(ctx.features.realStudents && room.dataMode === "authorized"))
    return error("join-demo", 403);
  const alias = returning ? "" : cleanLine(body.alias, 30);
  if (!returning && !validAlias(alias)) return error("invalid-alias");
  if (!returning && !strongPin(body.pin)) return error("weak-pin");
  if (returning) {
    const known = await get(
      db,
      `SELECT 1 FROM connect_membership WHERE classroom_id=? AND learner_id=?
       UNION SELECT 1 FROM connect_join_request WHERE classroom_id=? AND learner_id=?`,
      room.id,
      returning,
      room.id,
      returning,
    );
    if (known) return error("already-joined", 409);
  }
  const loginId = returning ? null : newLoginId();
  const codeHash = await hash(code);
  // The request is written only while a seat is left, and the seat is taken in the same transaction.
  const [asked] = await db.batch([
    stmt(
      db,
      `INSERT INTO connect_join_request SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(
         SELECT 1 FROM connect_class_code WHERE code_hash=? AND remaining>0 AND expires_at>?)`,
      id(),
      room.id,
      returning,
      alias,
      loginId,
      returning ? null : await hashPin(env, body.pin),
      now,
      now + 30 * 86_400_000,
      codeHash,
      now,
    ),
    stmt(
      db,
      "UPDATE connect_class_code SET remaining=remaining-1 WHERE code_hash=? AND remaining>0 AND expires_at>?",
      codeHash,
      now,
    ),
  ]);
  if (!asked.meta.changes) deny("invalid-code", 401);
  return { ok: true, loginId, waiting: true };
}

/** A first name, a nickname or initials. Digits in a row, an @ or a third word suggest more than a class needs. */
export const validAlias = (alias) =>
  /^[\p{L}\p{M}][\p{L}\p{M}\p{N} .'’-]{0,29}$/u.test(alias) &&
  !/\d{3}/.test(alias) &&
  alias.split(" ").length <= 2;
