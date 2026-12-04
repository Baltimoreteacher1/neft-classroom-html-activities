// An example unit for a language class: a short writing unit with sentence frames and WIDA-leveled supports.
// The course address is a placeholder on purpose: validation refuses it, so the example cannot be deployed by accident.
import { fillDates, makeCalendar, todayISO } from "./dates.js";
import { newLesson } from "./state.js";

const LESSONS = [
  {
    title: "L1: Describing places in our neighborhood",
    body: "Objective: I can describe a place using adjectives and words for location.\nFrame: The ___ is next to the ___. It is ___ because ___.\nSupports: picture word bank (WIDA 1-2), sentence frame (WIDA 2-3), two details in your own words (WIDA 4-5).",
    points: "10",
    announce:
      "Good morning! Today we describe places in our neighborhood. Open the L1 page and finish the exit ticket.",
  },
  {
    title: "L2: Comparing two places",
    body: "Objective: I can compare two places with -er and more.\nFrame: The ___ is bigger than the ___, but the ___ is more ___.\nSupports: comparison chart (WIDA 1-3), partner talk before writing (all levels).",
    points: "10",
  },
  {
    title: "L3: Planning a paragraph",
    body: "Objective: I can plan a paragraph with a topic sentence and two details.\nFrame: My community is ___. One detail is ___. Another detail is ___.\nSupports: graphic organizer, home-language brainstorm allowed (all levels).",
    points: "10",
    extras: [
      {
        title: "Paragraph planner",
        points: "5",
        body: "Fill in the planner with your topic sentence and two details. You may brainstorm in your home language first.",
      },
    ],
  },
  {
    title: "L4: Writing and revising with a partner",
    body: "Objective: I can write a first draft and improve it with feedback.\nFrame: One thing that works is ___. One thing to add is ___.\nSupports: revision checklist, sentence starters for feedback.",
    points: "10",
    extras: [
      {
        title: "Peer feedback form",
        points: "5",
        body: "Read your partner's draft. Complete the two feedback sentences.",
      },
    ],
  },
  {
    title: "L5: Sharing our writing",
    body: "Objective: I can read my paragraph aloud and answer a question about it.\nFrame: I wrote about ___ because ___.\nSupports: recorded reading option (all levels), question cards.",
    points: "20",
    announce: "Today we share our paragraphs. Bring your final draft.",
  },
];

/** Returns a full state; lesson dates start on the next school day from today. */
export function exampleState(today = todayISO()) {
  const calendar = { weekdays: [1, 2, 3, 4, 5], skip: "" };
  const dates = fillDates(LESSONS.length, today, makeCalendar(calendar));
  return {
    setup: {
      course_url: "https://example.instructure.com/courses/12345",
      module_name: "Unit 3: Writing About Our Community",
      module_unlock: dates[0],
      default_release_time: "7:00 AM",
      default_due_time: "11:59 PM",
      publish: "No",
      notify: "No",
    },
    lessons: LESSONS.map((l, i) =>
      newLesson({ ...l, date: dates[i], links: "https://thelanguagepage.com/subjects" }),
    ),
    calendar,
    step: 0,
    savedAt: "",
  };
}
