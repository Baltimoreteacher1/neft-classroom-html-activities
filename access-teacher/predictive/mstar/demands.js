// Assessment language demand catalogue (grades 6-12).
//
// Each state assessment asks for language in specific ways. This file names those demands per subject, ties each
// one to the WIDA ELD Standards Framework structure (standards statement, Key Language Use, communication mode),
// and pairs every demand with two short tasks that hold the cognitive demand steady while the language demand
// changes: one visual/representational, one written. Comparing a student's two attempts is how the lab separates
// "may not understand the mathematics" from "may not be able to say it in English". Neither task is a score.
//
// `loads` is a 0-3 rubric for how much each WIDA domain carries in that demand:
//   0 = not needed, 1 = incidental, 2 = used, 3 = central to the task.
// It is an instructional planning prompt written by this project, not a measurement model, and it is never
// turned into a probability. `needs.level` is the WIDA proficiency level at which the demand's language is
// usually manageable with scaffolding; below it the lab says the demand "may limit" the student's chance to show
// what they know, which is a prompt to collect evidence, not a conclusion about ability.
import { SUBJECTS } from "./registry.js";

export const DEMAND_CATALOGUE_VERSION = "2026-12-12.1";
export const LOAD_RUBRIC =
  "0 = not needed, 1 = incidental, 2 = used, 3 = central. A planning prompt written for this lab, not a measurement model.";

const D = (o) => Object.freeze({ clusters: ["6-8", "9-12"], ...o });

export const DEMANDS = Object.freeze({
  math: Object.freeze([
    D({
      id: "math-quantitative-relationships",
      label: "Quantitative relationships",
      plain: "Say what a quantity is, how two quantities relate, and what a rate or ratio means in a context.",
      blueprint: "content",
      klu: ["Explain", "Inform"],
      standards: ["WIDA ELD Standard 3"],
      modes: ["interpretive", "expressive"],
      loads: { Listening: 1, Speaking: 1, Reading: 3, Writing: 1 },
      needs: { level: 3.0, domains: ["Reading"], why: "Word problems carry the relationship in sentences and tables, not in a picture." },
      functions: ["identify quantities and units", "compare with ratio language (for every, per, times as many)", "state a relationship as an equation"],
      vocabulary: ["ratio", "rate", "unit rate", "per", "for every", "constant", "proportional"],
      frames: ["For every ___ there are ___ ___.", "The rate is ___ ___ per ___.", "___ is ___ times as many as ___."],
      classroomTask: {
        title: "Table, graph, sentence",
        steps: [
          "Give one table of equivalent ratios and one graph of the same relationship.",
          "Students label the two quantities with units in the table and on the axes.",
          "Students write one sentence with per or for every, then one equation.",
        ],
      },
      diagnostic: {
        title: "Same relationship, two ways",
        visual: {
          prompt: "Here is a table: 3 notebooks cost 6 dollars, 5 cost 10 dollars, 8 cost 16 dollars. Circle the two quantities. Draw a graph of the pairs. Write the cost of one notebook next to the table.",
          lookFors: ["names both quantities with units", "plots the pairs on the right axes", "finds 2 dollars per notebook from the table or graph"],
        },
        written: {
          prompt: "A store sells notebooks at a constant rate. Three notebooks cost 6 dollars. Explain in two or three sentences how to find the cost of 8 notebooks, and write an equation for any number of notebooks n.",
          lookFors: ["uses the word per or for every", "names the constant rate", "writes c = 2n and explains it"],
        },
        separates:
          "If the visual version works and the written version does not, the student may know the relationship and not yet control rate language. If both fail, check the ratio concept itself.",
      },
      scaffolds: ["two-column table with a units row", "bilingual glossary card for per and for every", "sentence frame with a word bank", "annotated worked example"],
      fadeWhen: "The student writes the relationship sentence and equation without the frame in two different contexts.",
    }),
    D({
      id: "math-multistep-reasoning",
      label: "Multi-step reasoning",
      plain: "Hold several steps in order, keep track of what each step answers, and use the result of one step in the next.",
      blueprint: "reasoning",
      klu: ["Explain"],
      standards: ["WIDA ELD Standard 3"],
      modes: ["interpretive", "expressive"],
      loads: { Listening: 1, Speaking: 1, Reading: 3, Writing: 2 },
      needs: { level: 3.5, domains: ["Reading", "Writing"], why: "Two-step items embed a condition in a subordinate clause and expect a written chain." },
      functions: ["sequence steps with first, then, next", "state what each step finds", "connect steps with because, so, now"],
      vocabulary: ["first", "then", "after", "remaining", "total", "each", "altogether", "left"],
      frames: ["First I found ___, so now I can ___.", "The remaining amount is ___, which means ___."],
      classroomTask: {
        title: "Three boxes, one story",
        steps: [
          "Give a two-step problem as a story with three blank boxes: what we know, what we found, what is left to find.",
          "Students fill the boxes before any calculation.",
          "Students write the plan as two sentences, then compute.",
        ],
      },
      diagnostic: {
        title: "Plan first, then solve",
        visual: {
          prompt: "A class has 24 students. Each table seats 4 students. 3 tables are already full. Draw the tables, shade the full ones, and show how many tables the rest of the students need.",
          lookFors: ["represents 24 students in groups of 4", "marks 3 full tables", "counts 3 more tables"],
        },
        written: {
          prompt: "A class has 24 students. Each table seats 4 students. Three tables are already full. How many more tables are needed? Explain each step you take, in order.",
          lookFors: ["names the total and the group size", "finds 6 tables", "subtracts the 3 full tables", "connects the steps with because or so"],
        },
        separates:
          "A correct drawing with an incomplete written chain suggests the plan exists and the sequencing language is the barrier.",
      },
      scaffolds: ["three-box plan (know / found / still need)", "numbered steps with a word bank", "oral rehearsal with a partner before writing"],
      fadeWhen: "The student writes the plan unprompted and keeps the steps in order in a new context.",
    }),
    D({
      id: "math-justification",
      label: "Mathematical justification",
      plain: "Defend a claim with a property, an example or a counterexample, and say why it is enough.",
      blueprint: "reasoning",
      klu: ["Argue"],
      standards: ["WIDA ELD Standard 3"],
      modes: ["expressive", "interactive"],
      loads: { Listening: 2, Speaking: 2, Reading: 2, Writing: 3 },
      needs: { level: 4.0, domains: ["Writing", "Speaking"], why: "Justification is almost entirely produced language, and MSTAR writes 8 of 34 points here." },
      functions: ["state a claim", "give evidence from a property, example or counterexample", "explain why the evidence supports the claim"],
      vocabulary: ["claim", "because", "for example", "counterexample", "always", "never", "sometimes", "property"],
      frames: ["This is true because ___.", "A counterexample is ___, because ___.", "The property ___ means ___."],
      classroomTask: {
        title: "True, false, or sometimes",
        steps: [
          "Post three statements: one always true, one false, one true only sometimes.",
          "Groups sort them and must produce one example or counterexample for each.",
          "Each group writes one justification with claim, evidence and why.",
        ],
      },
      diagnostic: {
        title: "Critique a claim",
        visual: {
          prompt: "A student says: “If you multiply a number by 0.5, the answer is always smaller.” Show this on a number line with 4, 0, and -4. Mark each product. Is the claim true? Circle the case that proves your answer.",
          lookFors: ["places the products correctly", "finds that -4 × 0.5 = -2 is larger", "circles the negative case"],
        },
        written: {
          prompt: "A student says: “If you multiply a number by 0.5, the answer is always smaller.” Is this true? Explain with a counterexample and say why your example proves the claim is false.",
          lookFors: ["names a negative number", "states the product is greater", "explains the role of the counterexample"],
        },
        separates:
          "If the number line shows the counterexample and the paragraph does not, the reasoning is present and the argument language is the barrier.",
      },
      scaffolds: ["claim-evidence-why organizer", "sentence frames with a counterexample bank", "oral argument rehearsal, then written"],
      fadeWhen: "The student writes claim, evidence and why unprompted when the claim is false.",
    }),
    D({
      id: "math-representation",
      label: "Reading and using representations",
      plain: "Read a graph, table, diagram or expression as a statement about a situation, and move between representations.",
      blueprint: "modeling",
      klu: ["Inform", "Explain"],
      standards: ["WIDA ELD Standard 3"],
      modes: ["interpretive"],
      loads: { Listening: 1, Speaking: 0, Reading: 3, Writing: 1 },
      needs: { level: 2.5, domains: ["Reading"], why: "Labels, axis titles and keys carry most of the meaning; they are short but dense." },
      functions: ["describe what a graph shows", "connect a feature to a quantity", "translate between table, graph and equation"],
      vocabulary: ["axis", "label", "scale", "key", "constant", "increasing", "decreasing", "intersection"],
      frames: ["The ___ axis shows ___.", "As ___ increases, ___ ___.", "The point ___ means ___."],
      classroomTask: {
        title: "Say what the graph says",
        steps: ["Give a graph with unlabelled axes.", "Students write what each axis shows and one sentence about the pattern.", "Students match the graph to one of three equations and justify the match."],
      },
      diagnostic: {
        title: "Graph to words",
        visual: {
          prompt: "Here is a line graph of a car's distance over time. Label the axes. Mark the part where the car stops. Draw a second line that shows a faster car.",
          lookFors: ["labels distance and time", "marks the flat section as stopped", "draws a steeper line"],
        },
        written: {
          prompt: "A graph shows a car's distance over time. Describe the motion in three sentences: the start, the pause, and the end. Use the words distance, time, speed and constant.",
          lookFors: ["describes increasing distance", "describes the flat part as no motion", "uses speed and constant correctly"],
        },
        separates:
          "Accurate marks with incomplete description points to vocabulary and sentence control, not graph reading.",
      },
      scaffolds: ["labelled reference graph", "word bank for change words", "sentence frames", "paired reading of the graph aloud"],
      fadeWhen: "The student describes a new graph without a word bank and marks the key features first.",
    }),
    D({
      id: "math-modeling-context",
      label: "Modeling a real context",
      plain: "Decide what to measure, choose a model, use it, and say what the answer means in the situation.",
      blueprint: "modeling",
      klu: ["Explain", "Argue"],
      standards: ["WIDA ELD Standard 3"],
      modes: ["interpretive", "expressive", "interactive"],
      loads: { Listening: 1, Speaking: 1, Reading: 3, Writing: 3 },
      needs: { level: 3.5, domains: ["Reading", "Writing"], why: "Modelling asks for assumptions in writing and an interpretation back in the context." },
      functions: ["state assumptions", "define a variable in words", "interpret a result in context", "name a limitation of the model"],
      vocabulary: ["assume", "variable", "constraint", "model", "predict", "estimate", "reasonable", "limitation"],
      frames: ["I assume ___, because ___.", "Let ___ be ___.", "This means ___ in the situation.", "The model may not work when ___."],
      classroomTask: {
        title: "Set up the problem",
        steps: ["Give a context with missing information (a field trip budget).", "Students list what they must know and what they will assume.", "Students write the variable definitions and one limitation."],
      },
      diagnostic: {
        title: "What do we need to know?",
        visual: {
          prompt: "A class plans a field trip for 32 students. A bus holds 24. Draw the buses needed and mark the empty seats. Label each number you used.",
          lookFors: ["draws two buses", "marks 16 empty seats", "labels students, capacity, buses"],
        },
        written: {
          prompt: "A class plans a field trip for 32 students. Each bus holds 24. How many buses are needed? State one assumption you made, define your variable, and explain what the leftover seats mean for the plan.",
          lookFors: ["states an assumption about adults or returning", "defines the variable", "interprets leftover seats in the plan", "answers 2 buses"],
        },
        separates:
          "Correct counts with missing assumptions and interpretation show the modelling language is the barrier.",
      },
      scaffolds: ["assumption bank", "variable definition frame", "context glossary", "oral plan before writing"],
      fadeWhen: "The student states assumptions and interprets the result in a new context without frames.",
    }),
  ]),

  ela: Object.freeze([
    D({
      id: "ela-inference",
      label: "Inference from text",
      plain: "Combine details in a text to state an idea the author does not say directly, and point to the details.",
      blueprint: "reading",
      klu: ["Explain", "Argue"],
      standards: ["WIDA ELD Standard 2"],
      modes: ["interpretive"],
      loads: { Listening: 1, Speaking: 0, Reading: 3, Writing: 2 },
      needs: { level: 3.5, domains: ["Reading"], why: "Inference items depend on connecting clauses across a paragraph." },
      functions: ["state an inference", "cite the detail that supports it", "explain the connection"],
      vocabulary: ["infer", "suggest", "imply", "detail", "evidence", "support"],
      frames: ["The text suggests ___ because it says ___.", "This detail shows ___."],
      classroomTask: {
        title: "Two details, one idea",
        steps: ["Read a short paragraph aloud while students follow.", "Students underline two details and write one idea both details support.", "Pairs compare and add one detail the other pair found."],
      },
      diagnostic: {
        title: "What the text suggests",
        visual: {
          prompt: "Read the paragraph. Draw a two-column chart. In column one, copy two details. In column two, write what each detail makes you think.",
          lookFors: ["copies accurate details", "connects details to an idea", "keeps quotation separate from inference"],
        },
        written: {
          prompt: "Read the paragraph. What does the author suggest about the character's feelings? Write one sentence that states your inference, one sentence that quotes a detail, and one sentence that explains the connection.",
          lookFors: ["names a feeling", "quotes a detail", "explains the link with because"],
        },
        separates: "A filled chart with a thin paragraph points to written explanation, not comprehension.",
      },
      scaffolds: ["two-column detail/idea chart", "sentence frames", "paragraph with numbered sentences", "oral think-aloud"],
      fadeWhen: "The student states and supports an inference without the chart.",
    }),
    D({
      id: "ela-text-structure",
      label: "Text structure and vocabulary in context",
      plain: "Use how a text is built and what a word means in this sentence to find the main idea.",
      blueprint: "reading",
      klu: ["Inform"],
      standards: ["WIDA ELD Standard 2"],
      modes: ["interpretive"],
      loads: { Listening: 0, Speaking: 0, Reading: 3, Writing: 1 },
      needs: { level: 3.0, domains: ["Reading"], why: "Structure words (however, therefore, for example) are frequent and carry the argument." },
      functions: ["identify the main idea", "use signal words", "work out word meaning from context"],
      vocabulary: ["however", "therefore", "for example", "in contrast", "main idea", "section", "heading"],
      frames: ["The section is mostly about ___.", "The word ___ here means ___, because ___."],
      classroomTask: {
        title: "Structure map",
        steps: ["Give a three-section informational text with headings removed.", "Groups write a heading for each section and one signal word that connects it to the next.", "Class agrees on a main-idea sentence."],
      },
      diagnostic: {
        title: "Heading and meaning",
        visual: {
          prompt: "Read the text. It has three parts. Write a short heading for each part and draw an arrow between parts that contrast.",
          lookFors: ["headings match content", "finds the contrast", "marks the example section"],
        },
        written: {
          prompt: "Read the text. Write the main idea in one sentence. Then explain how the word “scarce” is used in this text, using the sentence around it.",
          lookFors: ["main idea covers all sections", "infers scarce from context", "quotes the sentence"],
        },
        separates: "Good headings with a weak main-idea sentence suggests summary language is the barrier.",
      },
      scaffolds: ["section cards to sort", "signal-word bank", "context clue routine (read around the word)", "bilingual glossary"],
      fadeWhen: "The student writes a main idea that covers the whole text without the map.",
    }),
    D({
      id: "ela-evidence",
      label: "Using textual evidence",
      plain: "Choose the best evidence for a claim and explain how it supports the claim.",
      blueprint: "writing",
      klu: ["Argue", "Explain"],
      standards: ["WIDA ELD Standard 2"],
      modes: ["expressive", "interpretive"],
      loads: { Listening: 0, Speaking: 1, Reading: 3, Writing: 3 },
      needs: { level: 4.0, domains: ["Writing", "Reading"], why: "The writing claim is 17% of the form and needs quotation plus explanation." },
      functions: ["select relevant evidence", "introduce a quotation", "explain the link"],
      vocabulary: ["evidence", "quotation", "relevant", "supports", "according to", "this shows"],
      frames: ["According to the text, “___”.", "This evidence supports ___ because ___."],
      classroomTask: {
        title: "Three candidates, one claim",
        steps: ["Give a claim and three quotations, one irrelevant.", "Groups rank the quotations and reject one with a reason.", "Each student writes a claim-evidence-explanation paragraph."],
      },
      diagnostic: {
        title: "Choose and explain",
        visual: {
          prompt: "Here is a claim and three quotations. Draw a line from the claim to the quotation that supports it best. Cross out the quotation that does not belong and write one word why.",
          lookFors: ["chooses a relevant quotation", "rejects the irrelevant one", "gives a reason word"],
        },
        written: {
          prompt: "Write a paragraph that supports the claim with one quotation from the text. Introduce the quotation and explain how it supports the claim.",
          lookFors: ["introduces the quotation", "quotes accurately", "explains the link"],
        },
        separates: "Correct selection with a missing explanation points to explanation language, not reading.",
      },
      scaffolds: ["claim-evidence-explanation organizer", "quotation starters", "model paragraph", "oral rehearsal"],
      fadeWhen: "The student selects and explains evidence in a new text without the organizer.",
    }),
    D({
      id: "ela-argument",
      label: "Argument and counterclaim",
      plain: "State a position, support it, answer the other side, and keep the reasoning clear.",
      blueprint: "writing",
      klu: ["Argue"],
      standards: ["WIDA ELD Standard 2"],
      modes: ["expressive", "interactive"],
      loads: { Listening: 2, Speaking: 2, Reading: 2, Writing: 3 },
      needs: { level: 4.5, domains: ["Writing", "Speaking"], why: "Counterclaim language (some may argue, however) is dense and abstract." },
      functions: ["state a claim", "give reasons", "acknowledge a counterclaim", "rebut with evidence"],
      vocabulary: ["claim", "reasons", "counterclaim", "rebut", "however", "therefore", "although"],
      frames: ["Some people argue ___. However, ___.", "Although ___, the evidence shows ___."],
      classroomTask: {
        title: "Two sides, one paragraph",
        steps: ["Post a debatable question from the unit.", "Pairs list one reason for each side.", "Each student writes claim, one reason, counterclaim, rebuttal."],
      },
      diagnostic: {
        title: "Answer the other side",
        visual: {
          prompt: "Draw a T-chart. Put two reasons for the claim on the left and two reasons against on the right. Star the strongest reason on each side.",
          lookFors: ["gives reasons for both sides", "distinguishes strong from weak", "keeps reasons relevant"],
        },
        written: {
          prompt: "Write a paragraph that states your claim, gives one reason with evidence, names a counterclaim, and answers it.",
          lookFors: ["clear claim", "evidence used", "names the counterclaim", "answers it"],
        },
        separates: "Strong T-chart with no counterclaim paragraph suggests argument language is the barrier.",
      },
      scaffolds: ["T-chart", "counterclaim starters", "debate rehearsal in pairs", "paragraph frame"],
      fadeWhen: "The student includes and answers a counterclaim in a new prompt without frames.",
    }),
  ]),

  science: Object.freeze([
    D({
      id: "sci-cause-effect",
      label: "Cause and effect in systems",
      plain: "Explain how one change in a system produces another, and which evidence shows it.",
      blueprint: "content",
      klu: ["Explain"],
      standards: ["WIDA ELD Standard 4"],
      modes: ["interpretive", "expressive"],
      loads: { Listening: 1, Speaking: 1, Reading: 3, Writing: 2 },
      needs: { level: 3.5, domains: ["Reading", "Writing"], why: "Causal language is conditional (if…then, as a result, leads to) and often passive." },
      functions: ["state a cause and effect", "use conditional language", "support with data"],
      vocabulary: ["cause", "effect", "result", "because of", "leads to", "as a result", "increase", "decrease"],
      frames: ["When ___ increases, ___ ___.", "This happens because ___.", "The data show ___, which means ___."],
      classroomTask: {
        title: "Chain of events",
        steps: ["Give a data table from a system (temperature and dissolved oxygen).", "Students draw an arrow chain and label each arrow with a cause word.", "Students write two if-then sentences with data."],
      },
      diagnostic: {
        title: "Arrows and sentences",
        visual: {
          prompt: "Here is a data table. Draw a chain: temperature, oxygen, fish. Put an arrow between each pair and write one cause word on each arrow.",
          lookFors: ["correct direction", "cause words on arrows", "names the data"],
        },
        written: {
          prompt: "Use the data table to explain what happens to fish when water temperature rises. Write two sentences: one for the pattern and one for the reason.",
          lookFors: ["states the pattern with numbers", "gives a mechanism", "uses because or as a result"],
        },
        separates: "Correct arrows with thin explanation points to causal language, not the science idea.",
      },
      scaffolds: ["arrow chain template", "cause word bank", "data talk routine", "bilingual glossary"],
      fadeWhen: "The student explains a new system's effect with data and a cause word in one attempt.",
    }),
    D({
      id: "sci-data",
      label: "Data and graph interpretation",
      plain: "Read a graph or table, describe the pattern with numbers, and say what the data do not show.",
      blueprint: "content",
      klu: ["Inform", "Explain"],
      standards: ["WIDA ELD Standard 4"],
      modes: ["interpretive", "expressive"],
      loads: { Listening: 0, Speaking: 0, Reading: 3, Writing: 2 },
      needs: { level: 2.5, domains: ["Reading"], why: "Axis labels, units and captions carry the evidence in short, dense phrases." },
      functions: ["read values", "describe a trend", "compare conditions", "state a limitation"],
      vocabulary: ["axis", "trend", "increase", "decrease", "constant", "outlier", "trial", "condition"],
      frames: ["As ___ increased, ___ ___.", "The highest value was ___ at ___.", "The data do not show ___."],
      classroomTask: {
        title: "Two conditions",
        steps: ["Give two lines on one graph (with and without light).", "Students describe each line, then compare.", "Students name one question the data cannot answer."],
      },
      diagnostic: {
        title: "Describe and compare",
        visual: {
          prompt: "Label the axes. Circle the highest point in each line. Draw one line showing no change. Write the value at day 3 for each condition.",
          lookFors: ["labels axes", "finds extremes", "reads day 3 correctly"],
        },
        written: {
          prompt: "Describe the two lines on the graph. Compare the conditions, then name one question this data cannot answer.",
          lookFors: ["describes both lines", "compares with numbers", "states a limitation"],
        },
        separates: "Accurate reading with a thin description points to trend language.",
      },
      scaffolds: ["labelled reference graph", "sentence frames for trends", "number reading practice", "paired data talk"],
      fadeWhen: "The student describes and compares a new graph with numbers, without frames.",
    }),
    D({
      id: "sci-cer",
      label: "Claim, evidence, reasoning",
      plain: "Make a claim, give the data that support it, and explain why the science says so.",
      blueprint: "writing",
      klu: ["Argue", "Explain"],
      standards: ["WIDA ELD Standard 4"],
      modes: ["expressive", "interactive"],
      loads: { Listening: 1, Speaking: 2, Reading: 2, Writing: 3 },
      needs: { level: 4.0, domains: ["Writing"], why: "Reasoning links a principle to data in one paragraph; the principle is usually nominalised." },
      functions: ["state a claim", "cite data", "link principle to data", "qualify with uncertainty"],
      vocabulary: ["claim", "evidence", "reasoning", "principle", "supports", "suggests", "therefore"],
      frames: ["My claim is ___.", "The data show ___.", "This supports the claim because the principle of ___ says ___."],
      classroomTask: {
        title: "CER with a principle card",
        steps: ["Give data and three principle cards, one relevant.", "Students choose the principle and write claim, evidence, reasoning.", "Pairs check that the reasoning names the principle."],
      },
      diagnostic: {
        title: "Claim, data, principle",
        visual: {
          prompt: "Draw a three-box CER chart. Put the data in the evidence box as a short table, not a sentence.",
          lookFors: ["data recorded accurately", "claim matches data", "reasoning box names a principle"],
        },
        written: {
          prompt: "Write a claim about which condition produced more growth. Support it with two data points and explain the reasoning using a scientific principle.",
          lookFors: ["claim", "two data points", "names the principle", "links them"],
        },
        separates: "A correct chart with generic reasoning suggests reasoning language, not the science idea.",
      },
      scaffolds: ["CER organizer", "principle cards", "data sentence stems", "oral CER rehearsal"],
      fadeWhen: "The student writes CER for a new investigation with a principle named from memory.",
    }),
  ]),

  social: Object.freeze([
    D({
      id: "soc-chronology",
      label: "Chronology and sequence",
      plain: "Place events in order and explain what one event made possible for the next.",
      blueprint: "content",
      klu: ["Narrate", "Explain"],
      standards: ["WIDA ELD Standard 5"],
      modes: ["interpretive", "expressive"],
      loads: { Listening: 1, Speaking: 0, Reading: 3, Writing: 1 },
      needs: { level: 2.5, domains: ["Reading"], why: "Dates and sequence words carry the logic of the passage." },
      functions: ["sequence events", "use time markers", "connect cause and result across time"],
      vocabulary: ["before", "after", "during", "decade", "century", "following", "led to"],
      frames: ["Before ___, ___.", "After ___, ___ happened, which led to ___."],
      classroomTask: {
        title: "Timeline sentences",
        steps: ["Give five event cards with dates.", "Groups order them, then write one sentence per link with a time word.", "Class tests one link against the reading."],
      },
      diagnostic: {
        title: "Order and link",
        visual: {
          prompt: "Cut the five events into cards and put them on a timeline. Draw an arrow between the two events that are most connected and label the arrow.",
          lookFors: ["correct order", "dates used", "arrow with a connection word"],
        },
        written: {
          prompt: "Put these five events in order. Then explain in two sentences how the second event helped cause the fourth.",
          lookFors: ["correct order", "uses before/after", "explains the link, not just the order"],
        },
        separates: "Correct timeline with a weak explanation points to chronological reasoning language.",
      },
      scaffolds: ["blank timeline", "time word bank", "event cards", "read-aloud of the passage"],
      fadeWhen: "The student orders and links new events without cards.",
    }),
    D({
      id: "soc-source",
      label: "Source analysis",
      plain: "Ask who made a source, when, for whom, and what that means for how much to trust it.",
      blueprint: "content",
      klu: ["Explain", "Argue"],
      standards: ["WIDA ELD Standard 5"],
      modes: ["interpretive", "expressive", "interactive"],
      loads: { Listening: 1, Speaking: 1, Reading: 3, Writing: 2 },
      needs: { level: 3.5, domains: ["Reading", "Writing"], why: "Sourcing asks for abstract judgement about purpose and audience." },
      functions: ["identify author and audience", "state purpose", "evaluate reliability"],
      vocabulary: ["author", "audience", "purpose", "reliable", "bias", "primary source", "point of view"],
      frames: ["This source was made by ___ for ___.", "It may be less reliable because ___.", "It is still useful because ___."],
      classroomTask: {
        title: "Three questions",
        steps: ["Give two short sources about one event.", "Students answer who, when, why for each.", "Students choose which source to trust for a specific question and say why."],
      },
      diagnostic: {
        title: "Who, when, why",
        visual: {
          prompt: "Fill a three-column table for each source: who made it, when, who it was for. Circle the source you would use for a question about daily life.",
          lookFors: ["accurate who/when/audience", "justified choice", "distinguishes the two purposes"],
        },
        written: {
          prompt: "Which of these two sources would you trust more for a question about working conditions? Explain using the author, the audience and the purpose.",
          lookFors: ["names author and audience", "states purpose", "explains the judgement"],
        },
        separates: "Correct tables with a thin judgement point to evaluation language.",
      },
      scaffolds: ["sourcing table", "evaluation frames", "source cards with glossary", "pair discussion before writing"],
      fadeWhen: "The student evaluates a new source without the table.",
    }),
    D({
      id: "soc-argument",
      label: "Historical argument",
      plain: "Make a claim about why something happened and support it with evidence from more than one source.",
      blueprint: "writing",
      klu: ["Argue"],
      standards: ["WIDA ELD Standard 5"],
      modes: ["expressive", "interactive"],
      loads: { Listening: 1, Speaking: 2, Reading: 2, Writing: 3 },
      needs: { level: 4.0, domains: ["Writing"], why: "Historical argument needs abstract causation words and evidence citation." },
      functions: ["state a claim about causation", "cite two sources", "weigh evidence"],
      vocabulary: ["cause", "factor", "evidence", "however", "therefore", "most important", "led to"],
      frames: ["The most important cause was ___.", "Source A shows ___, while Source B ___.", "This matters because ___."],
      classroomTask: {
        title: "Weigh two causes",
        steps: ["Give two causes with one source each.", "Students rank them and defend the ranking.", "Students write one paragraph with a claim and evidence from both sources."],
      },
      diagnostic: {
        title: "Rank and defend",
        visual: {
          prompt: "Draw a balance scale. Put the two causes on the pans. Add a weight (evidence) to each side and label it.",
          lookFors: ["names both causes", "attaches evidence", "shows a judgement"],
        },
        written: {
          prompt: "Which cause mattered more? Write a paragraph with a claim, evidence from each source, and a sentence explaining your judgement.",
          lookFors: ["claim", "evidence from both", "explains the judgement", "uses a causation word"],
        },
        separates: "A clear scale with a thin paragraph points to argument language.",
      },
      scaffolds: ["balance scale organizer", "cause word bank", "paragraph frame", "debate rehearsal"],
      fadeWhen: "The student writes a claim with evidence from two sources without the frame.",
    }),
  ]),
});

/** Demands for a subject at a grade; grade decides the WIDA cluster, which decides nothing else here yet. */
export function demandsFor(subject, grade = 7) {
  const cluster = grade === "HS" || Number(grade) >= 9 ? "9-12" : "6-8";
  return (DEMANDS[subject] || []).filter((d) => d.clusters.includes(cluster));
}

export const demandById = (id) =>
  Object.values(DEMANDS).flat().find((d) => d.id === id) || null;

/** Ordinal comparison only. Returns "may-limit", "not-limiting" or "unknown" for one demand and one profile. */
export function demandPressure(demand, widaLevels) {
  const levels = demand.needs.domains.map((d) => widaLevels?.[d]).filter((x) => x != null);
  if (!levels.length) return { status: "unknown", basis: "No WIDA domain level on file for the domains this demand loads." };
  const low = Math.min(...levels);
  if (low < demand.needs.level)
    return {
      status: "may-limit",
      basis: `The lowest level among ${demand.needs.domains.join(" and ")} is ${low.toFixed(1)}; this demand usually needs about ${demand.needs.level.toFixed(1)}. ${demand.needs.why}`,
      low,
    };
  return {
    status: "not-limiting",
    basis: `Every domain this demand loads is at ${demand.needs.level.toFixed(1)} or above (lowest ${low.toFixed(1)}).`,
    low,
  };
}

/**
 * The language-content matrix for one subject: each demand is marked as loading language only, content only, or
 * both. Used to show the teacher which demands to test twice (visual and written) before drawing a conclusion.
 */
export function languageContentClass(demand) {
  const languageTotal = demand.loads.Reading + demand.loads.Writing + demand.loads.Speaking + demand.loads.Listening;
  if (demand.blueprint === "reasoning" || demand.blueprint === "writing") return "language-heavy";
  if (demand.blueprint === "modeling") return "both";
  return languageTotal >= 6 ? "both" : "content-heavy";
}

export const subjectDemandSummary = (subject) => {
  const list = DEMANDS[subject] || [];
  return {
    subject,
    label: SUBJECTS[subject]?.label || subject,
    count: list.length,
    widaStandard: SUBJECTS[subject]?.widaStandard || "",
    languageHeavy: list.filter((d) => languageContentClass(d) === "language-heavy").length,
    both: list.filter((d) => languageContentClass(d) === "both").length,
  };
};
