// Visual register per audience (registers.css). One design system, three deliberate registers:
// students get the immersive default, teachers a calm and efficient workspace, families a warm and simple one.
const TEACHER = new Set(["launch", "lesson-builder", "topic-studio", "experience-builder", "activity-studio", "classroom", "class", "live-class", "live-present", "class-teacher", "captions-teacher", "captions-family", "start", "site-guide", "publisher-demo", "units", "vocab-curriculum", "library", "tools", "privacy", "accessibility", "program"]);
const FAMILY = new Set(["family", "practice-together", "family-start"]);

// Views a student is working in even though their register styles them as a teacher workspace.
const STUDENT_ALSO = new Set(["class"]);
// Front doors that serve every audience keep the full site header and footer, and so do the Language Studio pages,
// whose home-language picker and previous / next bar live in the workspace controls.
const EVERYONE = new Set(["home", "search", "bridge", "architect", "simulator", "radar", "family-bridge", "skill-arcade", "dialogue-studio"]);

/**
 * True when the page should drop the site-wide chrome (other audiences' menus, workspace bars, footer columns) so a
 * student sees their task. A device that chose the teacher or family hub keeps the full chrome everywhere.
 */
export const studentChrome = (view, audience = "") =>
  audience !== "teacher" &&
  audience !== "family" &&
  !EVERYONE.has(view) &&
  (STUDENT_ALSO.has(view) || registerFor(view) === "student");

/** "teacher" | "family" | "student" for a route view id. */
export const registerFor = (view) => (TEACHER.has(view) ? "teacher" : FAMILY.has(view) ? "family" : "student");
