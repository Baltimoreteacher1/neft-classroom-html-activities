// The student-account routes of /api/connect. Off unless CONNECT_ACCOUNTS is "1".
import { Denied, requireOwner, teacherAccess } from "./access.js";
import * as admin from "./admin.js";
import * as work from "./assignments.js";
import { error, get } from "./core.js";
import { joinClass, pinChange, pinSignin } from "./credentials.js";
import * as family from "./guardians.js";
import * as home from "./home.js";
import * as roster from "./roster.js";
import { pullWork, pushWork } from "./work.js";

const GET = {
  account: account,
  sync: pullWork,
  "learn/home": work.learnerHome,
  "learn/assignment": work.assignmentDetail,
  "teach/home": roster.teacherHome,
  "teach/class": roster.classDetail,
  "teach/assignments": work.classAssignments,
  "teach/review": work.reviewQueue,
  "teach/submission": work.submissionDetail,
  "teach/report": work.classReport,
  "teach/student": work.studentProfile,
  "teach/export": roster.exportStudent,
  "teach/guardians": family.guardians,
  "family/home": home.familyHome,
  "family/export": home.exportChild,
  "admin/overview": admin.overview,
  "admin/audit": admin.auditLog,
};
const POST = {
  "pin/signin": pinSignin,
  "pin/change": pinChange,
  join: joinClass,
  sync: pushWork,
  "learn/submit": work.submit,
  "learn/feedback-seen": work.feedbackSeen,
  "learn/preferences": work.savePreferences,
  "teach/request": roster.requestAccess,
  "teach/classes": roster.createClass,
  "teach/class": roster.updateClass,
  "teach/students": roster.addStudents,
  "teach/student": roster.changeStudent,
  "teach/reset": roster.resetPins,
  "teach/code": roster.classCode,
  "teach/requests": roster.answerRequest,
  "teach/group": roster.saveGroup,
  "teach/co-teacher": roster.coTeacher,
  "teach/assign": work.assign,
  "teach/assignment": work.editAssignment,
  "teach/feedback": work.giveFeedback,
  "teach/guardian": family.inviteGuardian,
  "teach/guardian-remove": family.removeGuardian,
  "family/children": home.addChild,
  "family/child": home.changeChild,
  "family/join": home.joinTeacher,
  "family/link": home.linkChild,
  "admin/org": admin.saveOrg,
  "admin/authorize": admin.authorizeOrg,
  "admin/teacher": admin.setTeacher,
  "admin/flag": admin.setFlag,
  "admin/sweep": admin.runSweep,
  "admin/data": admin.dataRequest,
};

/** Saved work is the only large upload. */
export const isLearningRoute = (method, path) => Object.hasOwn(method === "GET" ? GET : POST, path);
export const bodyLimit = (path) => (path === "sync" ? 1_500_000 : 65_536);

/** GET account: who is signed in, for the buttons at the top of every page. */
async function account(ctx) {
  const { session, db } = ctx;
  if (!session) return { role: null };
  if (session.role === "student") {
    const row = await get(
      db,
      `SELECT l.id,l.alias,l.preferences,c.must_change AS mustChange FROM connect_learner l
       JOIN connect_credential c ON c.learner_id=l.id AND c.status='active' WHERE l.id=?`,
      session.subjectId,
    );
    if (!row) return { role: null };
    return {
      role: "student",
      id: row.id,
      name: row.alias,
      mustChange: Boolean(row.mustChange),
      preferences: JSON.parse(row.preferences || "{}"),
    };
  }
  if (session.role === "family") return { role: "family", id: session.subjectId };
  const access = await teacherAccess(ctx);
  const owner = await requireOwner(ctx).then(
    () => true,
    (problem) => (problem.code === "sign-in-again" ? "stale" : false),
  );
  return {
    role: "teacher",
    id: session.subjectId,
    name: access?.label ?? "",
    approved: access?.status === "approved",
    owner,
  };
}

export async function handleLearning(ctx, path) {
  const route = ctx.request.method === "GET" ? GET[path] : POST[path];
  // A child's name is real data, so these wait for the same switch as a school's students.
  if (path.startsWith("family/") && !(ctx.features.family && ctx.features.realStudents))
    return error("family-off", 403);
  try {
    return await route(ctx);
  } catch (problem) {
    if (problem instanceof Denied) return error(problem.code, problem.status);
    throw problem;
  }
}
