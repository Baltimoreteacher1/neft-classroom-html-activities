// Lesson records for g8-sci-u1, one per row of curriculum-map.mjs. Rules: ../LESSON_CONTENT_BRIEF.md
// null = the hand-written lesson in ../lessons-authored/g8-sci-u1.mjs fills that row.
export default [
  null,
  null,
  null,
  null,
  null,
  null,
  {
    ref: "6",
    goal: "read a motion graph and describe what the ball did in each part",
    fn: "describe",
    words: [
      ["position", "noun", "where an object is at a certain moment", "The ball's position changed from 0 to 4 meters.", "posición", "true", "📍", "A ball beside the 4-meter mark on a tape."],
      ["slope", "noun", "how steep a line on a graph is", "A steeper slope means a faster ball.", "pendiente", "none", "⛷️", "A gentle hill beside a steep hill."],
      ["constant", "adjective", "staying the same the whole time", "The ball rolled at a constant speed.", "constante", "true", "➖", "A car speed display that does not move off 30."],
    ],
    model: "The line on the position graph is flat | from 3 to 5 seconds, | so the ball was not moving | during that time.",
    say: ["On a position-time graph, a line is gentle for 2 seconds and then steep for 2 seconds. What did the ball do?", "First the ball ___, and then it ___ because ___.", "First the ball moved slowly, and then it moved faster because the line got steeper."],
    do: { labels: ["Position-time graph", "What the ball does"], match: [["a flat line", "stays in one place"], ["a straight, gentle line going up", "moves away slowly at a constant speed"], ["a straight, steep line going up", "moves away quickly at a constant speed"], ["a straight line going down", "moves back toward the start"]] },
    act: ["Walk slowly away from the wall at one speed.", "Stand still to show a flat line.", "Walk back toward the wall to show a line going down."],
    check: [
      ["A ball is at 2 meters at 1 second and at 8 meters at 4 seconds. What was its average speed?", "2 meters per second", "6 meters per second", "8 meters per second", "It moved 6 meters in 3 seconds, and 6 ÷ 3 = 2."],
      ["Two lines start at the same point on a position-time graph. Line A is steeper than line B. What does that tell you?", "Ball A moved faster.", "Ball A was heavier.", "Ball A rolled up a hill.", "Steepness shows how quickly position changes, not the shape of the path."],
    ],
    watch: "Students often read a rising line as a ball rolling up a hill; ask what each axis measures before they describe the motion.",
  },
  null,
  null,
  null,
  null,
];
