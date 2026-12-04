// Short plain-text messages a teacher can copy and send. Each one pairs with the method and reason it is
// usually logged under, so "Log it" can open a pre-filled entry. Language is plain on purpose: families read
// these in translation tools, so sentences stay short and have one idea each.

const guardianHello = (v) => (v.guardian ? `Hello ${v.guardian},` : "Hello,");
const kid = (v) => v.student || "your child";
const sign = (v) => (v.teacher ? `\n\n${v.teacher}` : "");

export const TEMPLATES = [
  {
    id: "positive",
    label: "Positive call",
    method: "Phone",
    reason: "Positive",
    detailLabel: "What went well",
    detailExample: "shared a clear answer in English for the first time",
    followUpDays: 0,
    build: (v) =>
      `${guardianHello(v)} this is ${v.teacher || "your child's teacher"}. I am calling with good news about ${kid(v)}.\n\n` +
      `${kid(v)} ${v.detail || "had a great day in class"}.\n\n` +
      `Thank you for your support at home. I wanted you to hear it from me.${sign(v)}`,
  },
  {
    id: "concern",
    label: "Concern",
    method: "Phone",
    reason: "Academic",
    detailLabel: "What I noticed",
    detailExample: "has not turned in the last two writing tasks",
    followUpDays: 7,
    build: (v) =>
      `${guardianHello(v)} this is ${v.teacher || "your child's teacher"}. I want to share something about ${kid(v)} so we can work on it together.\n\n` +
      `I noticed that ${kid(v)} ${v.detail || "needs some extra support"}.\n\n` +
      `${kid(v)} is a valued member of our class. Can we talk this week? Please tell me the best time and the language you prefer.${sign(v)}`,
  },
  {
    id: "conference",
    label: "Conference invite",
    method: "Email",
    reason: "Conference",
    detailLabel: "Date and time",
    detailExample: "Thursday, 3:30 PM, Room 214",
    followUpDays: 3,
    build: (v) =>
      `${guardianHello(v)} I would like to invite you to a conference about ${kid(v)}'s progress.\n\n` +
      `When: ${v.detail || "(add a date and time)"}\n\n` +
      `We will talk about what ${kid(v)} does well and what comes next. If you need an interpreter, tell me your language and the school will arrange one at no cost.\n\n` +
      `Please reply to confirm, or suggest another time.${sign(v)}`,
  },
  {
    id: "interpreter",
    label: "Interpreter request",
    method: "Email",
    reason: "Other",
    detailLabel: "Date and time of the call or meeting",
    detailExample: "Tuesday, 4:00 PM, phone call",
    followUpDays: 2,
    build: (v) =>
      `Hello, I need ${v.lang ? `a ${v.lang}` : "an"} interpreter for a conversation with ${v.guardian || "a parent or guardian"}, the family of ${kid(v)}.\n\n` +
      `When: ${v.detail || "(add a date and time)"}\n` +
      `Language: ${v.lang || "(add the family's language)"}\n\n` +
      `Please confirm that an interpreter is available, or tell me the nearest time that works. Thank you.${sign(v)}`,
  },
];

export const templateById = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];

/** One-tap starting points in the contact form: they set method and reason and seed the notes. */
export const QUICK_STARTS = [
  { label: "Positive call", method: "Phone", reason: "Positive", seed: "Shared good news: " },
  { label: "Concern", method: "Phone", reason: "Academic", seed: "Shared a concern: ", follow: 7 },
  {
    label: "Conference invite",
    method: "Email",
    reason: "Conference",
    seed: "Invited the family to a conference on ",
    follow: 3,
  },
  {
    label: "Used an interpreter",
    method: "Phone",
    reason: "Academic",
    seed: "",
    interpreter: "Phone interpreter",
  },
  {
    label: "Missing work",
    method: "Text",
    reason: "Missing work",
    seed: "Asked about missing work: ",
    follow: 7,
  },
];
