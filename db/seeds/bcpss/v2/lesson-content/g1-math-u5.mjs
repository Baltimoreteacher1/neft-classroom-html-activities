// Lesson records for g1-math-u5, one per row of curriculum-map.mjs. Rules: ../LESSON_CONTENT_BRIEF.md
const total = ["total", "noun", "the amount when you put all the parts together", "The total of 6 and 4 votes is 10 votes.", "total", "true", "➕", "Two piles of cubes pushed into one pile."];
export default [
  {
    ref: "12-7",
    goal: "sort things into categories and count each category",
    fn: "describe",
    words: ["data", "category", "survey"],
    model: "I ask my friends a question. | I sort the answers into categories. | I count each category.",
    say: ["You ask which pet friends like: 5 say dog and 3 say cat. How do you organize the data?", "I make a category for ___ and a category for ___.", "I make a category for dogs and one for cats. Then I count each one."],
    do: { sort: [["Fruit", ["apple", "banana", "grapes"]], ["Vegetable", ["carrot", "broccoli", "spinach"]]] },
    act: ["Stand in the group for your favorite color.", "Count the friends in your group.", "Say how many are in each group."],
    check: [
      ["A survey asks for a favorite fruit. What is a category?", "apples", "5", "who asked", "A category is a kind of answer, like apples."],
      ["You sort 4 red, 2 blue, and 3 green cubes. How many categories?", "3", "9", "2", "Red, blue, and green are 3 categories."],
    ],
    watch: "Children may count the category names as the data; count the objects or votes in each one.",
  },
  {
    ref: "12-8",
    goal: "show data with tally marks and a bar graph",
    fn: "sequence",
    words: ["tally mark", "bar graph", "vote"],
    model: "I make a tally mark for each vote. | Five votes make a group of five. | Then I color a bar.",
    say: ["Six friends vote for soccer and 4 for tag. How do you show soccer?", "I draw ___ tally marks and color ___ boxes.", "I draw 6 tally marks and color 6 boxes in the soccer bar."],
    do: { steps: ["Ask a friend to vote.", "Make one tally mark for each vote.", "Cross four marks for a group of five.", "Count the marks for each category.", "Color one box on the bar graph for each mark."], title: "Make a tally chart and a bar graph" },
    act: ["Draw 5 tally marks in the air.", "Cross them with one slash.", "Say how many votes."],
    check: [
      ["A group of five tally marks has 2 more marks next to it. How many votes?", "7", "5", "2", "A group of five is 5, and 2 more makes 7."],
      ["A bar is 4 boxes high. How many votes?", "4", "5", "1", "Each box is one vote."],
    ],
    watch: "Children may leave gaps between bar boxes; keep the boxes in a column with no space.",
  },
  {
    ref: "12-9",
    goal: "read a bar graph to find the most and the least",
    fn: "explain",
    words: ["most", "least", "bar graph"],
    model: "The tallest bar shows the most votes. | The shortest bar shows the least. | I read the number for each bar.",
    say: ["A bar graph shows pizza 8, tacos 5, and rice 3. Which has the least?", "___ has the least because ___.", "Rice has the least because its bar is the shortest at 3."],
    do: { match: [["tallest bar", "most"], ["shortest bar", "least"], ["bars the same height", "equal"], ["empty bar", "zero"]], labels: ["Look at", "Means"] },
    act: ["Hold your hand up high for the most.", "Hold it low for the least.", "Point to the tallest bar."],
    check: [
      ["Which bar shows the most?", "the tallest bar", "the shortest bar", "the middle bar", "A taller bar means more votes."],
      ["Apples 7, pears 9, plums 4. Which has the most?", "pears", "apples", "plums", "Nine is more than 7 and 4."],
    ],
    watch: "Children may read the label as the number; have them find the number on the side scale.",
  },
  {
    ref: "12-10",
    goal: "solve problems with data like how many more and the total",
    fn: "justify",
    words: [total, "how many more", "data"],
    model: "Cats have 9 votes and dogs have 6. | 9 - 6 = 3, so cats have 3 more. | The total is 9 + 6 = 15.",
    say: ["Soccer has 12 votes and tag has 7. How many more votes does soccer have?", "Soccer has ___ more because ___.", "Soccer has 5 more because 12 - 7 = 5."],
    do: { talk: [["Red has 8 votes and blue has 5. How many votes in all?", "The total is ___.", "How many more does red have?"], ["Pizza has 10 votes and rice has 3. What is the difference?", "Pizza has ___ more votes.", "How do you know?"], ["Three bars show 4, 6, and 2. What is the total?", "I add ___ + ___ + ___.", "Which bar is the least?"]] },
    act: ["Show 8 fingers for one bar.", "Show 5 fingers for another.", "Say how many more."],
    check: [
      ["Pears have 7 votes. Plums have 4. How many votes in all?", "11", "3", "28", "Seven and 4 make 11."],
      ["Pears have 7 votes and plums 4. How many more votes for pears?", "3", "11", "4", "Seven minus 4 is 3."],
    ],
    watch: "Children may add for how many more; they should subtract or match the bars to find the difference.",
  },
];
