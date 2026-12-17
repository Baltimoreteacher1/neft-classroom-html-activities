// Lesson records for g1-math-u6, one per row of curriculum-map.mjs. Rules: ../LESSON_CONTENT_BRIEF.md
const square = ["square", "noun", "a flat shape with 4 equal sides and 4 corners like the corners of a book", "A checker board has many squares.", "cuadrado", "none", "🟦", "One box on a checkerboard, with four equal sides."];
const hexagon = ["hexagon", "noun", "a flat shape with 6 sides and 6 corners", "A honeycomb cell is a hexagon.", "hexágono", "true", "⬡", "A honeycomb cell with six sides."];
const defining = ["defining attribute", "noun", "a feature that makes a shape what it is, like the number of sides", "Three sides is a defining attribute of a triangle.", "atributo que define", "partial", "🔑", "A finger counting the sides of a shape."];
const nonDefining = ["non-defining attribute", "noun", "a feature like color or size that does not change the shape's name", "Red is a non-defining attribute of a square.", "atributo que no define", "partial", "🎨", "A small blue square and a big red square."];
const compose = ["compose", "verb", "to put shapes together to make a new shape", "I compose a rectangle with 2 squares.", "componer", "true", "🧩", "Two square blocks pushed together."];
const sphere = ["sphere", "noun", "a solid shape that is round like a ball", "A globe is a sphere.", "esfera", "partial", "⚽", "A ball rolling on the floor."];
const cylinder = ["cylinder", "noun", "a solid shape with two flat circles and a curved side", "A can of beans is a cylinder.", "cilindro", "true", "🥫", "A tall can standing on a table."];
const whole = ["whole", "noun", "all of something, with no parts missing", "I eat the whole sandwich.", "entero", "none", "🥪", "A round pizza with no slices taken."];
const flat = ["flat surface", "noun", "a side of a solid shape that is not curved", "A cube has 6 flat surfaces.", "superficie plana", "partial", "⬜", "A hand lying flat on the side of a box."];
export default [
  {
    ref: "6-1",
    goal: "tell what makes a shape a triangle, rectangle, or circle",
    fn: "justify",
    words: ["triangle", "side", "corner"],
    model: "A triangle has 3 sides. | It has 3 corners. | So this shape is a triangle.",
    say: ["A shape has 4 sides and 4 corners. Two sides are long and two are short. What shape could it be?", "It could be a ___ because ___.", "It could be a rectangle because it has 4 sides and 4 corners."],
    do: { sort: [["Triangle", ["3 sides, 3 corners", "slice of pizza", "yield sign"]], ["Rectangle", ["4 sides, 4 square corners", "door", "book cover"]]] },
    act: ["Count the sides of a shape with your finger.", "Point to each corner.", "Say the name of the shape."],
    check: [
      ["What makes a shape a triangle?", "3 sides and 3 corners", "4 sides and 4 corners", "no corners", "A triangle has 3 sides and 3 corners."],
      ["A closed shape is round with no corners. What is it?", "circle", "triangle", "rectangle", "A circle is round and has no corners."],
    ],
    watch: "Children may call only equal-sided shapes triangles; count the sides, not their lengths.",
  },
  {
    ref: "6-2",
    goal: "tell which parts of a shape can change and which cannot",
    fn: "compare",
    words: [defining, nonDefining, "triangle"],
    model: "A big red triangle | and a small blue triangle | are both triangles.",
    say: ["A triangle is turned upside down. Is it still a triangle? Tell why.", "It is still a ___ because ___.", "It is still a triangle because it still has 3 sides and 3 corners."],
    do: { fix: [
      ["A small square is not a square.", "A small square is still a square.", "A small square is a circle.", "A small square is a triangle.", "Size does not change the number of sides."],
      ["A red triangle is not a triangle.", "A red triangle is still a triangle.", "A red triangle is a rectangle.", "A red triangle has 4 sides.", "Color does not change the number of sides."],
    ] },
    act: ["Draw a triangle, then draw it upside down.", "Count the sides again.", "Say what stayed the same."],
    check: [
      ["Which does NOT change a shape's name?", "its color", "its number of sides", "its number of corners", "Color is a non-defining attribute."],
      ["A rectangle is turned on its side. Is it still a rectangle?", "yes, it has 4 sides and 4 corners", "no, it is a square", "no, it has no corners", "The sides and corners stay the same."],
    ],
    watch: "Children may think a turned shape has a new name; turn the drawing and count the sides.",
  },
  {
    ref: "6-3",
    goal: "put two flat shapes together to make a new shape",
    fn: "describe",
    words: [compose, square, "rectangle"],
    model: "I put 2 squares together. | They touch along a side. | I compose a rectangle.",
    say: ["You put 3 squares in a row. What shape do you make?", "I compose a ___ with ___.", "I compose a rectangle with 3 squares in a row."],
    do: { steps: ["Draw 2 squares.", "Draw them side by side.", "Make sure the sides touch with no gaps.", "Look at the new shape.", "Say its name: rectangle."], title: "Compose a rectangle from 2 squares" },
    act: ["Draw two squares that touch.", "Say the new shape.", "Draw the two squares apart."],
    check: [
      ["Which shape do 2 squares make when they touch along a side?", "rectangle", "circle", "triangle", "Two squares in a row make a rectangle."],
      ["How many sides do 2 squares touch along?", "1", "4", "2", "They touch along one side."],
    ],
    watch: "Children may leave gaps; have them draw the shapes so the sides touch.",
  },
  {
    ref: "6-4",
    goal: "build a new shape from shapes you already put together",
    fn: "sequence",
    words: [compose, hexagon, "triangle"],
    model: "I put 6 triangles together. | They meet at one point. | I build a hexagon.",
    say: ["You put 2 rectangles together. Then you add a triangle on top. What does it look like?", "I build a ___ from ___ and ___.", "I build a house shape from 2 rectangles and a triangle."],
    do: { match: [["6 triangles that meet at one point", "hexagon"], ["2 squares in a row", "rectangle"], ["2 matching triangles, each with 3 equal sides, joined on one side", "rhombus (it looks like a diamond)"], ["a rectangle and a triangle on top", "house shape"]], labels: ["Pieces", "New shape"] },
    act: ["Build a house with a square and a triangle.", "Add a rectangle door.", "Name each shape you used."],
    check: [
      ["How many small triangles cover a hexagon?", "6", "3", "2", "Six triangles meet at a point to make a hexagon."],
      ["You put a triangle on a square. What can you make?", "a house shape", "a circle", "a hexagon", "A triangle roof on a square makes a house."],
    ],
    watch: "Children may forget the first pieces; name each shape you used before you name the new one.",
  },
  {
    ref: "6-5",
    goal: "describe solid shapes by their flat surfaces and curves",
    fn: "describe",
    words: [flat, "cube", "cone"],
    model: "A cube has 6 flat surfaces. | A cone has 1 flat surface and a point. | A sphere has none.",
    say: ["A can has 2 flat circles and 1 curved side. What solid shape is it?", "It is a ___ because ___.", "It is a cylinder because it has 2 flat circles and a curved side."],
    do: { sort: [["Has flat surfaces", ["cube", "cylinder", "cone"]], ["No flat surface", ["sphere", "marble", "ball"]]] },
    act: ["Look for a box in the room and count its flat sides.", "Trace a circle in the air for a sphere.", "Draw a cone and point to its tip."],
    check: [
      ["Which solid shape has no flat surface?", "sphere", "cube", "cylinder", "A sphere is round all over."],
      ["How many flat surfaces does a cube have?", "6", "4", "8", "A cube has 6 flat surfaces."],
    ],
    watch: "Children may count the curved side as flat; draw each surface.",
  },
  {
    ref: "6-6",
    goal: "stack solid shapes to build a new solid shape",
    fn: "explain",
    words: [cylinder, "cube", "cone"],
    model: "I put a cone on a cube. | The flat sides touch. | I build a new solid shape.",
    say: ["You stack a cylinder on a cube. Which flat surface touches?", "The ___ touches the ___.", "The flat circle of the cylinder touches the flat square of the cube."],
    do: { talk: [["Stack a cube and a cone. Which goes on the bottom?", "The ___ goes on the bottom because ___.", "Which flat surface touches?"], ["Stack 2 cylinders. Does the new shape look like a longer cylinder?", "It looks like ___.", "How many flat circles does it have?"], ["Can you stack a sphere on a cube?", "A sphere ___.", "Why does it roll?"]] },
    act: ["Draw one box on top of another.", "Draw a cone on top.", "Point to each shape and name it."],
    check: [
      ["Which solid is best on the bottom of a stack?", "cube", "sphere", "cone point", "A cube has flat surfaces."],
      ["You stack 2 cylinders end to end. What new shape is it?", "a longer cylinder", "a cube", "a sphere", "It has 2 flat circles and one curved side."],
    ],
    watch: "Children may draw a cone point down; have them draw its flat circle touching.",
  },
  {
    ref: "13-1",
    goal: "tell when two shares of a whole are equal",
    fn: "explain",
    words: ["equal shares", "half", "fourth"],
    model: "I cut a sandwich in 2 pieces. | The pieces are the same size. | They are equal shares.",
    say: ["Two friends share a cracker. One piece is big and one is small. Are they equal shares?", "They are ___ because ___.", "They are not equal shares because one piece is bigger."],
    do: { sort: [["Equal shares", ["2 same-size pieces", "4 same-size pieces", "a pizza cut into 2 even slices"]], ["Not equal shares", ["1 big and 1 small piece", "3 pieces, 1 tiny", "a sandwich cut off-center"]]] },
    act: ["Fold a paper into 2 same-size parts.", "Open it and look at the parts.", "Say equal shares."],
    check: [
      ["Which pieces are equal shares?", "2 pieces the same size", "2 pieces, one bigger", "3 pieces, all different", "Equal shares are all the same size."],
      ["A pizza is cut into 3 pieces. Two are tiny. Are the shares equal?", "no", "yes", "cannot tell", "The pieces are not the same size."],
    ],
    watch: "Children may think any 2 pieces are halves; check that both pieces would match if stacked.",
  },
  {
    ref: "13-2",
    goal: "split a shape into 2 equal shares to make halves",
    fn: "describe",
    words: ["half", "equal shares", "circle"],
    model: "I fold a circle in 2. | The parts match. | Each part is a half.",
    say: ["How do you cut a rectangle into halves?", "I cut it into ___ equal ___.", "I cut it into 2 equal parts. Each part is a half."],
    do: { steps: ["Take a paper circle.", "Fold it so the edges meet.", "Open it and look at the fold.", "Color one part.", "Say: one half is colored."], title: "Fold a circle into halves" },
    act: ["Fold a paper in half.", "Point to one half.", "Say half."],
    check: [
      ["How many equal parts make halves?", "2", "4", "3", "Halves are 2 equal shares."],
      ["A circle is cut into 2 equal parts. What is each part?", "a half", "a fourth", "a whole", "Each equal part is one half."],
    ],
    watch: "Children may cut unevenly; fold the shape so both parts match before cutting.",
  },
  {
    ref: "13-3",
    goal: "split a shape into 4 equal shares to make fourths",
    fn: "sequence",
    words: ["fourth", "equal shares", square],
    model: "I fold a square in half. | I fold it in half again. | Now there are 4 fourths.",
    say: ["How do you cut a circle into fourths?", "I cut it into ___ equal ___.", "I cut it into 4 equal parts. Each part is a fourth."],
    do: { fix: [
      ["A shape cut into 3 equal parts has fourths.", "A shape cut into 4 equal parts has fourths.", "A shape cut into 2 equal parts has fourths.", "A shape cut into 5 equal parts has fourths.", "Fourths are 4 equal shares."],
      ["A square cut into 4 pieces of different sizes has fourths.", "Fourths must be 4 equal pieces.", "Any 4 pieces are fourths.", "Fourths are 2 pieces.", "The pieces must be the same size."],
    ] },
    act: ["Fold a paper in half.", "Fold it in half again.", "Count the parts."],
    check: [
      ["How many fourths are in a whole?", "4", "2", "1", "A whole has 4 fourths."],
      ["A rectangle is cut into 4 equal parts. What is each part?", "a fourth", "a half", "a whole", "One of 4 equal parts is a fourth."],
    ],
    watch: "Children may count 3 parts after two folds; count each space after the second fold.",
  },
  {
    ref: "13-4",
    goal: "tell that 2 halves or 4 fourths make the whole",
    fn: "justify",
    words: [whole, "half", "fourth"],
    model: "2 halves make the whole. | 4 fourths make the whole. | The whole is all the parts.",
    say: ["A pizza has 4 fourths. If you eat 4 fourths, how much do you eat?", "I eat the ___ because ___.", "I eat the whole pizza because 4 fourths make a whole."],
    do: { match: [["halves in a whole", "2"], ["fourths in a whole", "4"], ["whole pizzas in a whole", "1"], ["2 fourths", "one half"]], labels: ["Count", "Answer"] },
    act: ["Put 2 paper halves together.", "Put 4 paper fourths together.", "Say whole."],
    check: [
      ["How many halves make a whole?", "2", "4", "1", "Two equal halves make a whole."],
      ["You eat 2 fourths of a sandwich. Is that the whole?", "no, it is half", "yes", "no, it is a fourth", "Two fourths is half of the whole."],
    ],
    watch: "Children may think the whole is only one part; put the parts together to rebuild it.",
  },
  {
    ref: "13-5",
    goal: "name halves and fourths in different shapes",
    fn: "name",
    words: ["half", "fourth", "equal shares"],
    model: "Each shape has equal shares. | 2 equal shares are halves. | 4 equal shares are fourths.",
    say: ["A rectangle is cut into 4 equal parts. One part is colored. What do you call it?", "The colored part is a ___ of the rectangle.", "The colored part is a fourth of the rectangle."],
    do: { talk: [["A circle has 2 equal parts. Name each part.", "Each part is a ___.", "How many parts make the whole?"], ["A square has 4 equal parts. One is colored. Tell about it.", "One ___ is colored.", "How many are not colored?"], ["Is half of a rectangle the same as half of a circle?", "They are ___ because ___.", "What is the same?"]] },
    act: ["Show half a paper.", "Show one fourth of a paper.", "Say which is bigger."],
    check: [
      ["Which is bigger, a half or a fourth of the same pizza?", "a half", "a fourth", "they are equal", "Each of 2 equal parts is bigger than each of 4 equal parts."],
      ["A square has 4 equal parts. 3 are colored. How many fourths are not colored?", "1", "3", "4", "Four fourths minus 3 fourths is 1 fourth."],
    ],
    watch: "Children may think more parts means bigger parts; show halves and fourths side by side.",
  },
];
