// Lesson records for g3-ela-u1, one per row of curriculum-map.mjs. Rules: ../LESSON_CONTENT_BRIEF.md
// null = the hand-written lesson in ../lessons-authored/g3-ela-u1-a.mjs or -b.mjs fills that row.
export default [
  {
    ref: "FQ1",
    t: "Look Closely at The Great Wave",
    goal: "describe what I notice in a picture of the sea with exact words",
    fn: "describe",
    words: [
      ["artist", "noun", "a person who makes pictures, music, poems, or other creative work", "The artist Hokusai showed a huge wave.", "artista", "true", "🎨", "A person painting at a table."],
      ["notice", "verb", "to see something because you look carefully", "I notice three boats under the wave.", "notar / fijarse en", "partial", "🔎", "A child leaning close to a picture."],
      ["background", "noun", "the part of a picture that looks far away", "A mountain sits in the background.", "fondo", "none", "🏔️", "A tiny mountain behind a big wave."],
    ],
    model: "I notice a giant blue wave | that curls over three boats, | and Mount Fuji looks small in the background.",
    say: ["What are the people in the boats doing? Use details from The Great Wave.", "I notice that the people ___.", "I notice that the people bend low and hold on while the water rises over them."],
    do: { sort: [["You can see it in the picture", ["a curling wave", "three long boats", "a mountain with snow", "white foam"]], ["You cannot see it in the picture", ["the sound of wind", "the cold of the water", "the names of the people"]]] },
    act: ["Curl your hand like a wave about to fall.", "Crouch low like a person in the boat.", "Make a small mountain with your two hands, far from your face."],
    check: [
      ["Which sentence tells something you can notice in The Great Wave?", "White foam hangs over the boats.", "The people are cousins.", "The storm lasted three days.", "You can see foam. The picture does not tell about families or days."],
      ["Where is Mount Fuji in the picture?", "in the background", "inside the boats", "on top of the wave", "The mountain looks small because it is far away."],
    ],
    watch: "Students may tell a story before they look; ask “Where do you see that?” after each idea.",
  },
  {
    ref: "FQ1",
    t: "How Color and Size Show the Power of the Sea",
    goal: "explain how an artist uses color and size to show that the sea is strong",
    fn: "explain",
    words: [
      ["powerful", "adjective", "very strong", "The wave looks powerful next to the boats.", "poderoso", "partial", "💪", "A huge wave above a tiny boat."],
      ["contrast", "noun", "a big difference that is easy to see", "The contrast between dark blue and white makes the foam stand out.", "contraste", "true", "◐", "A circle that is half black and half white."],
      ["mood", "noun", "the feeling that a picture or text gives you", "The dark sky gives the picture a scary mood.", "ambiente / tono", "none", "🎭", "A gray sky over a quiet beach."],
    ],
    model: "The artist makes the wave taller than the boats, | so the sea looks powerful | and the people look small.",
    say: ["How would the mood change if the water were flat and light blue?", "The mood would feel ___ because ___.", "The mood would feel calm because flat water does not look dangerous."],
    do: { labels: ["What the artist does", "What it helps us feel or see"], match: [["makes the wave huge", "The sea is stronger than people."], ["uses white against dark blue", "The foam is easy to see."], ["makes the mountain tiny", "The mountain is far away."], ["curls the wave over the boats", "The water is about to crash."]] },
    act: ["Stand tall and wide to look powerful.", "Make your face show a calm mood.", "Point to two things in the room with a strong contrast."],
    check: [
      ["Why does the artist make the boats small?", "to show how big the sea is", "to show that boats are toys", "to save blue paint", "Small boats next to a huge wave help us see the sea's power."],
      ["Which colors have the strongest contrast?", "dark blue and white", "dark blue and black", "white and light gray", "One is very dark and one is very light, so the difference is easy to see."],
    ],
    watch: "Students may say only “It looks cool”; ask which color, line, or size gives them that feeling.",
  },
  {
    ref: "FQ1",
    t: "Why Artists Keep Coming Back to the Sea",
    goal: "answer how artists explore the sea and give evidence from two works",
    fn: "justify",
    words: [
      "explore",
      ["evidence", "noun", "details that show an idea is true", "The tall wave is evidence that the sea is strong.", "evidencia / prueba", "true", "📎", "A finger pointing at one part of a picture."],
      ["poet", "noun", "a person who writes in lines with strong sounds and pictures", "A poet can make you hear the waves.", "poeta", "true", "✍️", "A person writing short lines by a window."],
    ],
    model: "Artists explore the sea | when they watch it carefully | and show its colors, sounds, and power.",
    say: ["How are a painter and a poet alike when they explore the sea? How are they different?", "Both ___, but ___.", "Both look closely at the sea, but a painter uses color and a poet uses words."],
    do: { talk: [
      ["Choose one sea picture from your module. What did the artist want us to feel?", "The artist wants us to feel ___ because ___.", "Which detail shows that best?"],
      ["How could a poet show a wave without a picture?", "A poet could ___.", "Which sound words would you use?"],
      ["If you explored the sea as an artist, what would you make?", "I would make ___ to show ___.", "What would you look at first?"],
    ] },
    act: ["Pretend to sketch a wave in the air.", "Make the sound of small waves, then of big waves.", "Point to evidence in a picture near you."],
    check: [
      ["Which sentence gives evidence?", "The wave is taller than the boats.", "The sea is nice.", "I like this picture a lot.", "It names a detail you can point to."],
      ["How does a poet explore the sea?", "with words that help us see and hear it", "with a ship that measures how deep it is", "with a net that collects fish", "A poet watches the sea and chooses words for it. Scientists measure and collect."],
    ],
    watch: "Students may name an idea with no proof; have them put a finger on the detail before they speak.",
  },
  ...Array(12).fill(null),
];
