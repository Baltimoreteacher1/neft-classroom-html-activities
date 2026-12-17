// Lesson records for g7-math-u2, one per row of curriculum-map.mjs. Rules: ../LESSON_CONTENT_BRIEF.md
const PERCENT = ["percent", "noun", "a ratio that compares a number to 100", "A score of 85 percent means 85 out of 100.", "por ciento", "true", "💯", "A grid of 100 squares with some shaded."];

export default [
  {
    ref: "4-1",
    goal: "write a proportion to find a percent, a part, or a whole",
    fn: "explain",
    words: [
      PERCENT,
      ["proportion", "noun", "an equation that says two ratios are equal", "I write the proportion 30/100 = x/50.", "proporción", "true", "⚖️", "Two fractions with an equal sign between them."],
      ["part", "noun", "a piece of a whole amount", "The part is 15 out of a whole of 50.", "parte", "true", "🍰", "One slice of a cut pie."],
    ],
    model: "30% means 30 out of 100, | so I write 30/100 = x/50 | and solve to find that x is 15.",
    say: ["What percent of 40 is 10? Write a proportion.", "The proportion is ___ = ___, so the percent is ___.", "The proportion is 10/40 = x/100, so 10 is 25% of 40."],
    do: { match: [["What is 20% of 60?", "20/100 = x/60"], ["What percent of 50 is 10?", "10/50 = x/100"], ["15 is 30% of what number?", "15/x = 30/100"], ["What is 75% of 8?", "75/100 = x/8"]], labels: ["Question", "Proportion"] },
    act: ["Shade 25 squares on a 10 by 10 grid.", "Say the percent: 25 out of 100.", "Shade the same amount of a bar cut into 4 equal parts."],
    check: [
      ["What is 50% of 36?", "18", "50", "72", "50% is 50/100, or 1/2, and half of 36 is 18."],
      ["Which proportion finds what percent 12 is of 48?", "12/48 = x/100", "48/12 = x/100", "12/100 = x/48", "The part over the whole equals the percent over 100."],
    ],
    watch: "Students may put the percent over the wrong number; have them label the part, the whole, and 100 before they write the proportion.",
  },
  {
    ref: "4-2",
    goal: "solve percent problems with the equation part = percent × whole",
    fn: "describe",
    words: [
      PERCENT,
      ["whole", "noun", "the total amount that a percent is taken from", "Of the whole class of 30 students, 40% are present.", "el total", "none", "🔵", "A full circle with nothing cut away."],
      ["decimal", "noun", "a number written with a point, like 0.25", "I write 25% as the decimal 0.25.", "decimal", "true", "🔢", "The number 0.25 on a card."],
    ],
    model: "I change 20% to the decimal 0.20 | and multiply it by the whole, | so 0.20 × 45 = 9.",
    say: ["What is 35% of 80? Write the percent equation and solve it.", "The part is ___ because ___ × ___ = ___.", "The part is 28 because 0.35 × 80 = 28."],
    do: { fix: [
      ["To find 40% of 60, I multiply 40 × 60 = 2400.", "To find 40% of 60, I multiply 0.40 × 60 = 24.", "To find 40% of 60, I multiply 4 × 60 = 240.", "To find 40% of 60, I add 40 + 60 = 100.", "A percent must become a decimal first, and 40% is 0.40."],
      ["5% of 200 is 0.5 × 200 = 100.", "5% of 200 is 0.05 × 200 = 10.", "5% of 200 is 5 × 200 = 1000.", "5% of 200 is 0.005 × 200 = 1.", "5% is 0.05, not 0.5."],
    ] },
    act: ["Write 35% as a decimal on a card.", "Write the whole number next to it.", "Multiply the two numbers to find the part."],
    check: [
      ["What is 15% of 60?", "9", "90", "4", "0.15 × 60 = 9."],
      ["Which decimal is the same as 8%?", "0.08", "0.8", "8.0", "8% means 8 out of 100, which is 0.08."],
    ],
    watch: "Students may move the decimal one place too few; check that 8% is less than 10% as a reasonableness test.",
  },
  {
    ref: "4-3",
    goal: "find a percent increase or decrease by comparing the change to the original",
    fn: "compare",
    words: [
      "percent increase",
      ["percent decrease", "noun", "how much a value goes down, written as a percent of the original", "The price fell from 50 to 40, a 20 percent decrease.", "porcentaje de disminución", "partial", "📉", "A bar that gets shorter from one day to the next."],
      ["original", "adjective", "first, before any change", "The original price was 50 dollars.", "original", "true", "1️⃣", "A tag showing the first price before it changes."],
    ],
    model: "A price goes from 40 to 50, | so the change is 10 | and 10 ÷ 40 = 0.25, | which is a 25% increase.",
    say: ["A game's price drops from $50 to $40. What is the percent decrease?", "The change is ___, and ___ ÷ ___ = ___, so it is a ___ decrease.", "The change is 10, and 10 ÷ 50 = 0.20, so it is a 20% decrease."],
    do: { sort: [["Percent increase", ["60 to 75", "20 to 30", "8 to 10"]], ["Percent decrease", ["60 to 45", "30 to 20", "10 to 8"]]] },
    act: ["Write the original amount first.", "Subtract to find the change.", "Divide the change by the original and say the percent."],
    check: [
      ["A plant grows from 20 cm to 25 cm. What is the percent increase?", "25%", "20%", "5%", "The change is 5, and 5 ÷ 20 = 0.25."],
      ["A team's score drops from 80 to 60. What is the percent decrease?", "25%", "20%", "75%", "The change is 20, and 20 ÷ 80 = 0.25."],
    ],
    watch: "Students divide by the new amount; remind them percent change always compares to the original.",
  },
  {
    ref: "4-4",
    goal: "find the price after a markup or a discount",
    fn: "sequence",
    words: ["markup", "discount", "reasonable"],
    model: "A store buys a shirt for $20 | and marks it up 40%, | so the markup is $8 | and the selling price is $28.",
    say: ["A $60 jacket is on sale at a 25% discount. What is the sale price?", "The discount is ___ because ___, so the sale price is ___.", "The discount is 15 dollars because 0.25 × 60 = 15, so the sale price is 60 - 15 = 45 dollars."],
    do: { steps: ["First, change 30% to the decimal 0.30.", "Next, multiply: 0.30 × 80 = 24 dollars of discount.", "Then, subtract the discount from the price: 80 - 24 = 56.", "Last, say the sale price is 56 dollars."], title: "Find the sale price of an $80 bag at 30% off" },
    act: ["Write the original price on a card.", "Write the markup or discount amount under it.", "Add for a markup or subtract for a discount."],
    check: [
      ["A $50 item has a 10% markup. What is the new price?", "$55", "$45", "$5", "10% of 50 is 5, and 50 + 5 = 55."],
      ["A $40 item is 20% off. What is the sale price?", "$32", "$8", "$48", "20% of 40 is 8, and 40 - 8 = 32."],
    ],
    watch: "Students find the discount and stop; have them ask whether the question wants the discount or the sale price.",
  },
  {
    ref: "4-5",
    goal: "use I = prt to find the simple interest on money over time",
    fn: "explain",
    words: [
      "principal",
      "simple interest",
      ["interest rate", "noun", "the percent of the starting money that is paid each year", "The interest rate is 4% per year.", "tasa de interés", "partial", "🏦", "A bank sign showing a percent."],
    ],
    model: "For 500 dollars at 4% for 3 years, | I use I = prt | and find that 0.04 × 500 × 3 = 60 dollars of interest.",
    say: ["Sam puts $200 in an account at 5% simple interest for 2 years. How much interest does he earn?", "He earns ___ because ___ × ___ × ___ = ___.", "He earns 20 dollars because 0.05 × 200 × 2 = 20."],
    do: { match: [["starting amount of money", "p"], ["percent per year as a decimal", "r"], ["number of years", "t"], ["interest earned", "I"]], labels: ["Meaning", "Symbol in I = prt"] },
    act: ["Write I = prt on a card.", "Write each value under its letter.", "Multiply the three numbers."],
    check: [
      ["What is the simple interest on $300 at 2% for 4 years?", "$24", "$6", "$600", "0.02 × 300 × 4 = 24."],
      ["In I = prt, what does t stand for?", "time in years", "tax paid", "total money", "The letter t is the number of years the money earns interest."],
    ],
    watch: "Students use 5 instead of 0.05 for the rate; have them change the percent to a decimal first.",
  },
  {
    ref: "4-6",
    goal: "find the percent error of an estimate compared to the actual value",
    fn: "justify",
    words: ["percent error", "estimate", "reasonable"],
    model: "I estimate 50 but the actual value is 40, | so the error is 10 | and 10 ÷ 40 = 0.25, | which is a percent error of 25%.",
    say: ["Lena predicts a trip will take 90 minutes. It takes 100 minutes. What is the percent error?", "The error is ___, and ___ ÷ ___ = ___, so the percent error is ___.", "The error is 10, and 10 ÷ 100 = 0.10, so the percent error is 10%."],
    do: { fix: [
      ["A guess of 45 for a true 60 has an error of 15 and a percent error of 15 ÷ 45 = 0.33, or 33%.", "A guess of 45 for a true 60 has an error of 15 and a percent error of 15 ÷ 60 = 0.25, or 25%.", "A guess of 45 for a true 60 has an error of 15 and a percent error of 15 ÷ 15 = 1, or 100%.", "A guess of 45 for a true 60 has an error of 15 and a percent error of 60 ÷ 15 = 4, or 400%.", "Divide the error by the actual value, 60."],
      ["The estimate is 18 and the actual value is 20, so the percent error is negative.", "The estimate is 18 and the actual value is 20, so the error is 2 and the percent error is 2 ÷ 20 = 0.10, or 10%.", "The estimate is 18 and the actual value is 20, so the percent error is 2 ÷ 18, or about 11%.", "The estimate is 18 and the actual value is 20, so the percent error is 2%.", "Percent error uses the size of the difference divided by the actual value."],
    ] },
    act: ["Write your estimate and the actual value.", "Subtract and ignore the sign.", "Divide by the actual value and change to a percent."],
    check: [
      ["An estimate is 48 and the actual value is 40. What is the percent error?", "20%", "16.7%", "8%", "The error is 8, and 8 ÷ 40 = 0.20."],
      ["Which value do you divide by to find percent error?", "the actual value", "the estimate", "the error", "Percent error compares the error to the true amount."],
    ],
    watch: "Students divide by the estimate; remind them the actual value is the standard.",
  },
];
