/* Curriculum Hub — extracted from curriculum/index.html.
 * Loaded with defer at the same document position: defer scripts execute
 * after parsing in document order, so this keeps its relative order with
 * the other hub scripts and still runs before /assets/curriculum-*.js.
 * Keep the ?v= stamp in the hub in sync with this file's content hash;
 * tools/curriculum-hub-assets.test.mjs enforces that.
 */
(function () {
  var box = document.getElementById("curr-search");
  var noResults = document.getElementById("no-results");
  // LESSON_BONUS_ACTIVITIES is generated — see curriculum/lesson-bonus-activities.js
  // (loaded via <script src="/curriculum/lesson-bonus-activities.js">; regenerate with `npm run generate-lesson-bonus-map`)
  var LESSON_BONUS_ACTIVITIES = window.LESSON_BONUS_ACTIVITIES || {};
  // LESSON_FAMILY_HOMEWORK is generated — see curriculum/lesson-family-homework.js
  // (loaded via <script src="/curriculum/lesson-family-homework.js">; regenerate with `npm run generate-lesson-family-homework-map`)
  var LESSON_FAMILY_HOMEWORK = window.LESSON_FAMILY_HOMEWORK || {};
  // LESSON_MSTAR_WORKSHEETS is generated — see curriculum/lesson-mstar-worksheets.js
  // (loaded via <script src="/curriculum/lesson-mstar-worksheets.js">; regenerate with `npm run generate-lesson-mstar-worksheet-map`)
  var LESSON_MSTAR_WORKSHEETS = window.LESSON_MSTAR_WORKSHEETS || {};

  // Neft City Living School chapters (/living-school/) — one full simulation game
  // per chapter, offered on the lesson whose skill the chapter exercises. Titles
  // all start "Living School Game · Ch N" so searching "living school", "neft
  // city" or "game" finds them and they sort together in a lesson's dropdown.
  // Held by tools/validate-living-school-lessons.mjs (chapter exists, lesson
  // exists, the /living-school/ landing page names the same lesson).
  var LESSON_LIVING_SCHOOL = {
    "2-8": [
      {
        text: "🏙️ Living School Game · Ch 1 Data Crisis (mean, median, mode, range)",
        href: "/living-school/neft-city-data-crisis/",
        isBonus: true,
      },
    ],
    "2-10": [
      {
        text: "💧 Living School Game · Ch 2 Water Watch (mean vs. median, outliers)",
        href: "/living-school/neft-city-water-watch/",
        isBonus: true,
      },
    ],
    "2-5": [
      {
        text: "📦 Living School Game · Ch 5 Two Neighborhoods (quartiles, IQR, box plots)",
        href: "/living-school/neft-city-two-neighborhoods/",
        isBonus: true,
      },
    ],
    "3-8": [
      {
        text: "🌮 Living School Game · Ch 3 Food Truck Face-Off (unit rates, best value)",
        href: "/living-school/neft-city-food-trucks/",
        isBonus: true,
      },
    ],
    "7-9": [
      {
        text: "🌊 Living School Game · Ch 4 Flood Grid (integers, coordinate plane)",
        href: "/living-school/neft-city-flood-grid/",
        isBonus: true,
      },
    ],
  };

  // Specific lesson-to-projects mapping
  // Print-ready resources (paper game, color-by-number, word search,
  // MCAP packet) attached to each lesson card. Surfaced in the activity
  // dropdown. Generated from each lesson's config.json printables[].
  var LESSON_PRINTABLES = {
    "2-1": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-1/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-1/downloads/2-1-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-1/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-1/downloads/2-1-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-1/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-1/downloads/2-1-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Statistical Question Sort",
        href: "/lessons/2-1/downloads/printables/8-1-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Understand Statistical Questions — Color by Number",
        href: "/lessons/2-1/downloads/printables/8-1-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Understand Statistical Questions — Vocabulary Word Search",
        href: "/lessons/2-1/downloads/printables/8-1-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Understand Statistical Questions — MCAP-Style Practice",
        href: "/lessons/2-1/downloads/printables/8-1-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "2-2": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-2/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-2/downloads/2-2-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-2/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-2/downloads/2-2-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-2/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-2/downloads/2-2-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Histogram Interval Builder",
        href: "/lessons/2-2/downloads/printables/8-6-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Represent and Describe Data in a Histogram — Color by Number",
        href: "/lessons/2-2/downloads/printables/8-6-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Represent and Describe Data in a Histogram — Vocabulary Word Search",
        href: "/lessons/2-2/downloads/printables/8-6-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Represent and Describe Data in a Histogram — MCAP-Style Practice",
        href: "/lessons/2-2/downloads/printables/8-6-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "2-3": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-3/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-3/downloads/2-3-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-3/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-3/downloads/2-3-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-3/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-3/downloads/2-3-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Center Measure Card Game",
        href: "/lessons/2-3/downloads/printables/8-2-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Describe the Data Using the Median — Color by Number",
        href: "/lessons/2-3/downloads/printables/8-2-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Describe the Data Using the Median — Vocabulary Word Search",
        href: "/lessons/2-3/downloads/printables/8-2-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Describe the Data Using the Median — MCAP-Style Practice",
        href: "/lessons/2-3/downloads/printables/8-2-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "2-4": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-4/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-4/downloads/2-4-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-4/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-4/downloads/2-4-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-4/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-4/downloads/2-4-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Five-Number Summary Box Plot",
        href: "/lessons/2-4/downloads/printables/8-5-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Represent and Describe Data in a Box Plot — Color by Number",
        href: "/lessons/2-4/downloads/printables/8-5-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Represent and Describe Data in a Box Plot — Vocabulary Word Search",
        href: "/lessons/2-4/downloads/printables/8-5-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Represent and Describe Data in a Box Plot — MCAP-Style Practice",
        href: "/lessons/2-4/downloads/printables/8-5-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "2-5": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-5/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-5/downloads/2-5-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-5/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-5/downloads/2-5-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-5/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-5/downloads/2-5-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Distribution Shape Gallery",
        href: "/lessons/2-5/downloads/printables/8-7-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Describe Data by Range and Interquartile Range — Color by Number",
        href: "/lessons/2-5/downloads/printables/8-7-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Describe Data by Range and Interquartile Range — Vocabulary Word Search",
        href: "/lessons/2-5/downloads/printables/8-7-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Describe Data by Range and Interquartile Range — MCAP-Style Practice",
        href: "/lessons/2-5/downloads/printables/8-7-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "2-6": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-6/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-6/downloads/2-6-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-6/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-6/downloads/2-6-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-6/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-6/downloads/2-6-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Division Detective Case Files",
        href: "/lessons/2-6/downloads/printables/1-4-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Divide Multi-Digit Numbers Using an Algorithm — Color by Number",
        href: "/lessons/2-6/downloads/printables/1-4-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Divide Multi-Digit Numbers Using an Algorithm — Vocabulary Word Search",
        href: "/lessons/2-6/downloads/printables/1-4-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Divide Multi-Digit Numbers Using an Algorithm — MCAP-Style Practice",
        href: "/lessons/2-6/downloads/printables/1-4-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "2-7": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-7/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-7/downloads/2-7-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-7/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-7/downloads/2-7-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-7/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-7/downloads/2-7-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Decimal Division Road Trip",
        href: "/lessons/2-7/downloads/printables/1-7-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Divide Decimals Using an Algorithm — Color by Number",
        href: "/lessons/2-7/downloads/printables/1-7-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Divide Decimals Using an Algorithm — Vocabulary Word Search",
        href: "/lessons/2-7/downloads/printables/1-7-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Divide Decimals Using an Algorithm — MCAP-Style Practice",
        href: "/lessons/2-7/downloads/printables/1-7-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "2-9": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-9/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-9/downloads/2-9-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-9/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-9/downloads/2-9-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-9/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-9/downloads/2-9-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 MAD Step-Strip Lab",
        href: "/lessons/2-9/downloads/printables/8-3-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Describe Data by Mean Absolute Deviation — Color by Number",
        href: "/lessons/2-9/downloads/printables/8-3-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Describe Data by Mean Absolute Deviation — Vocabulary Word Search",
        href: "/lessons/2-9/downloads/printables/8-3-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Describe Data by Mean Absolute Deviation — MCAP-Style Practice",
        href: "/lessons/2-9/downloads/printables/8-3-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "2-10": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-10/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-10/downloads/2-10-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-10/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-10/downloads/2-10-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-10/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-10/downloads/2-10-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Best Measure of Center Court",
        href: "/lessons/2-10/downloads/printables/8-4-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Choose Appropriate Measures — Color by Number",
        href: "/lessons/2-10/downloads/printables/8-4-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Choose Appropriate Measures — Vocabulary Word Search",
        href: "/lessons/2-10/downloads/printables/8-4-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Choose Appropriate Measures — MCAP-Style Practice",
        href: "/lessons/2-10/downloads/printables/8-4-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "2-11": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-11/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-11/downloads/2-11-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-11/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-11/downloads/2-11-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-11/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-11/downloads/2-11-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Decimal Bank Ledger",
        href: "/lessons/2-11/downloads/printables/1-5-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Add and Subtract Decimals — Color by Number",
        href: "/lessons/2-11/downloads/printables/1-5-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "2-12": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/2-12/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/2-12/downloads/2-12-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/2-12/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/2-12/downloads/2-12-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/2-12/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/2-12/downloads/2-12-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Decimal Product Shop",
        href: "/lessons/2-12/downloads/printables/1-6-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Multiply Decimals — Color by Number",
        href: "/lessons/2-12/downloads/printables/1-6-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "3-1": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/3-1/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/3-1/downloads/3-1-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/3-1/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/3-1/downloads/3-1-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/3-1/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/3-1/downloads/3-1-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Ratio Recipe Sort",
        href: "/lessons/3-1/downloads/printables/3-1-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Understand Ratios — Color by Number",
        href: "/lessons/3-1/downloads/printables/3-1-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Understand Ratios — Vocabulary Word Search",
        href: "/lessons/3-1/downloads/printables/3-1-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Understand Ratios — MCAP-Style Practice",
        href: "/lessons/3-1/downloads/printables/3-1-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "3-2": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/3-2/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/3-2/downloads/3-2-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/3-2/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/3-2/downloads/3-2-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/3-2/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/3-2/downloads/3-2-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Unit Rate Shopping War",
        href: "/lessons/3-2/downloads/printables/4-1-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Understand Rates and Unit Rates — Color by Number",
        href: "/lessons/3-2/downloads/printables/4-1-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Understand Rates and Unit Rates — Vocabulary Word Search",
        href: "/lessons/3-2/downloads/printables/4-1-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Understand Rates and Unit Rates — MCAP-Style Practice",
        href: "/lessons/3-2/downloads/printables/4-1-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "3-3": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/3-3/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/3-3/downloads/3-3-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/3-3/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/3-3/downloads/3-3-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/3-3/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/3-3/downloads/3-3-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Ratio Table Bingo",
        href: "/lessons/3-3/downloads/printables/3-2-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Determine Equivalent Ratios Using Tables — Color by Number",
        href: "/lessons/3-3/downloads/printables/3-2-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Determine Equivalent Ratios Using Tables — Vocabulary Word Search",
        href: "/lessons/3-3/downloads/printables/3-2-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Determine Equivalent Ratios Using Tables — MCAP-Style Practice",
        href: "/lessons/3-3/downloads/printables/3-2-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "3-4": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/3-4/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/3-4/downloads/3-4-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/3-4/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/3-4/downloads/3-4-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/3-4/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/3-4/downloads/3-4-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Coordinate Recipe Plot",
        href: "/lessons/3-4/downloads/printables/3-3-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Determine Equivalent Ratios Using Graphs — Color by Number",
        href: "/lessons/3-4/downloads/printables/3-3-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Determine Equivalent Ratios Using Graphs — Vocabulary Word Search",
        href: "/lessons/3-4/downloads/printables/3-3-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Determine Equivalent Ratios Using Graphs — MCAP-Style Practice",
        href: "/lessons/3-4/downloads/printables/3-3-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "3-5": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/3-5/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/3-5/downloads/3-5-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/3-5/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/3-5/downloads/3-5-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/3-5/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/3-5/downloads/3-5-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Better Mix Debate Cards",
        href: "/lessons/3-5/downloads/printables/3-5-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Compare Ratio Relationships — Color by Number",
        href: "/lessons/3-5/downloads/printables/3-5-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Compare Ratio Relationships — Vocabulary Word Search",
        href: "/lessons/3-5/downloads/printables/3-5-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Compare Ratio Relationships — MCAP-Style Practice",
        href: "/lessons/3-5/downloads/printables/3-5-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "3-6": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/3-6/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/3-6/downloads/3-6-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/3-6/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/3-6/downloads/3-6-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/3-6/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/3-6/downloads/3-6-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Scale-It-Up Blueprint",
        href: "/lessons/3-6/downloads/printables/3-6-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Ratio Reasoning: Convert Measurements within the Same System — Color by Number",
        href: "/lessons/3-6/downloads/printables/3-6-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "3-7": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/3-7/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/3-7/downloads/3-7-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/3-7/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/3-7/downloads/3-7-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/3-7/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/3-7/downloads/3-7-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Unit Rate Market Dash",
        href: "/lessons/3-7/downloads/printables/3-7-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Ratio Reasoning: Convert Measurements Between Systems — Color by Number",
        href: "/lessons/3-7/downloads/printables/3-7-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "3-8": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/3-8/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/3-8/downloads/3-8-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/3-8/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/3-8/downloads/3-8-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/3-8/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/3-8/downloads/3-8-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Unit Rate Decision Tournament",
        href: "/lessons/3-8/downloads/printables/4-7-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Solve Problems with Unit Rates — Color by Number",
        href: "/lessons/3-8/downloads/printables/4-7-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "3-9": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/3-9/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/3-9/downloads/3-9-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/3-9/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/3-9/downloads/3-9-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/3-9/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/3-9/downloads/3-9-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Equivalent Ratio Card Capture",
        href: "/lessons/3-9/downloads/printables/3-4-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Equivalent Ratios — Color by Number",
        href: "/lessons/3-9/downloads/printables/3-4-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "3-10": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/3-10/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/3-10/downloads/3-10-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/3-10/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/3-10/downloads/3-10-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/3-10/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/3-10/downloads/3-10-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Measurement Conversion Ladder",
        href: "/lessons/3-10/downloads/printables/4-6-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Convert Measurement Units — Color by Number",
        href: "/lessons/3-10/downloads/printables/4-6-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Convert Measurement Units — Vocabulary Word Search",
        href: "/lessons/3-10/downloads/printables/4-6-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Convert Measurement Units — MCAP-Style Practice",
        href: "/lessons/3-10/downloads/printables/4-6-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "4-1": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/4-1/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/4-1/downloads/4-1-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/4-1/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/4-1/downloads/4-1-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/4-1/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/4-1/downloads/4-1-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Extreme Percent Headline Sort",
        href: "/lessons/4-1/downloads/printables/4-3-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Understand Percent — Color by Number",
        href: "/lessons/4-1/downloads/printables/4-3-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "4-2": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/4-2/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/4-2/downloads/4-2-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/4-2/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/4-2/downloads/4-2-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/4-2/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/4-2/downloads/4-2-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Fraction–Decimal–Percent Dominoes",
        href: "/lessons/4-2/downloads/printables/4-2-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Relate Fractions, Decimals, and Percentages — Color by Number",
        href: "/lessons/4-2/downloads/printables/4-2-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Relate Fractions, Decimals, and Percentages — Vocabulary Word Search",
        href: "/lessons/4-2/downloads/printables/4-2-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Relate Fractions, Decimals, and Percentages — MCAP-Style Practice",
        href: "/lessons/4-2/downloads/printables/4-2-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "4-4": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/4-4/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/4-4/downloads/4-4-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/4-4/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/4-4/downloads/4-4-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/4-4/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/4-4/downloads/4-4-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Percent Target Grid",
        href: "/lessons/4-4/downloads/printables/4-4-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Find and Compare with Percentages — Color by Number",
        href: "/lessons/4-4/downloads/printables/4-4-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Find and Compare with Percentages — Vocabulary Word Search",
        href: "/lessons/4-4/downloads/printables/4-4-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Find and Compare with Percentages — MCAP-Style Practice",
        href: "/lessons/4-4/downloads/printables/4-4-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "4-5": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/4-5/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/4-5/downloads/4-5-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/4-5/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/4-5/downloads/4-5-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/4-5/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/4-5/downloads/4-5-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Sale Rack Task Cards",
        href: "/lessons/4-5/downloads/printables/4-5-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Determine the Whole Given the Part and Percent — Color by Number",
        href: "/lessons/4-5/downloads/printables/4-5-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Determine the Whole Given the Part and Percent — Vocabulary Word Search",
        href: "/lessons/4-5/downloads/printables/4-5-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Determine the Whole Given the Part and Percent — MCAP-Style Practice",
        href: "/lessons/4-5/downloads/printables/4-5-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "5-1": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/5-1/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/5-1/downloads/5-1-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/5-1/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/5-1/downloads/5-1-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/5-1/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/5-1/downloads/5-1-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Parallelogram Cut-and-Slide Lab",
        href: "/lessons/5-1/downloads/printables/5-1-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Determine the Area of Parallelograms and Rhombuses — Color by Number",
        href: "/lessons/5-1/downloads/printables/5-1-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Determine the Area of Parallelograms and Rhombuses — Vocabulary Word Search",
        href: "/lessons/5-1/downloads/printables/5-1-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Determine the Area of Parallelograms and Rhombuses — MCAP-Style Practice",
        href: "/lessons/5-1/downloads/printables/5-1-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "5-2": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/5-2/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/5-2/downloads/5-2-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/5-2/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/5-2/downloads/5-2-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/5-2/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/5-2/downloads/5-2-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Triangle Half-Rectangle Match",
        href: "/lessons/5-2/downloads/printables/5-3-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Determine the Area of Triangles — Color by Number",
        href: "/lessons/5-2/downloads/printables/5-3-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Determine the Area of Triangles — Vocabulary Word Search",
        href: "/lessons/5-2/downloads/printables/5-3-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Determine the Area of Triangles — MCAP-Style Practice",
        href: "/lessons/5-2/downloads/printables/5-3-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "5-3": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/5-3/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/5-3/downloads/5-3-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/5-3/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/5-3/downloads/5-3-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/5-3/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/5-3/downloads/5-3-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Trapezoid Formula Builder Puzzle",
        href: "/lessons/5-3/downloads/printables/5-2-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Determine the Area of Trapezoids — Color by Number",
        href: "/lessons/5-3/downloads/printables/5-2-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Determine the Area of Trapezoids — Vocabulary Word Search",
        href: "/lessons/5-3/downloads/printables/5-2-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Determine the Area of Trapezoids — MCAP-Style Practice",
        href: "/lessons/5-3/downloads/printables/5-2-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "5-4": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/5-4/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/5-4/downloads/5-4-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/5-4/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/5-4/downloads/5-4-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/5-4/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/5-4/downloads/5-4-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Composite Figure Area Rescue",
        href: "/lessons/5-4/downloads/printables/5-5-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Apply Area Concepts to Solve Problems — Color by Number",
        href: "/lessons/5-4/downloads/printables/5-5-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Apply Area Concepts to Solve Problems — Vocabulary Word Search",
        href: "/lessons/5-4/downloads/printables/5-5-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Apply Area Concepts to Solve Problems — MCAP-Style Practice",
        href: "/lessons/5-4/downloads/printables/5-5-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "5-5": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/5-5/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/5-5/downloads/5-5-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/5-5/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/5-5/downloads/5-5-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/5-5/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/5-5/downloads/5-5-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Volume Cube Stack Task Cards",
        href: "/lessons/5-5/downloads/printables/10-1-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Determine the Volume of Rectangular Prisms — Color by Number",
        href: "/lessons/5-5/downloads/printables/10-1-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "5-6": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/5-6/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/5-6/downloads/5-6-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/5-6/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/5-6/downloads/5-6-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/5-6/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/5-6/downloads/5-6-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Net Detective",
        href: "/lessons/5-6/downloads/printables/10-3-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Represent Three-Dimensional Figures in Two Dimensions — Color by Number",
        href: "/lessons/5-6/downloads/printables/10-3-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Represent Three-Dimensional Figures in Two Dimensions — Vocabulary Word Search",
        href: "/lessons/5-6/downloads/printables/10-3-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Represent Three-Dimensional Figures in Two Dimensions — MCAP-Style Practice",
        href: "/lessons/5-6/downloads/printables/10-3-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "5-7": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/5-7/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/5-7/downloads/5-7-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/5-7/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/5-7/downloads/5-7-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/5-7/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/5-7/downloads/5-7-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Prism Surface Area Wrap",
        href: "/lessons/5-7/downloads/printables/10-4-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Determine Surface Area of Prisms — Color by Number",
        href: "/lessons/5-7/downloads/printables/10-4-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Determine Surface Area of Prisms — Vocabulary Word Search",
        href: "/lessons/5-7/downloads/printables/10-4-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Determine Surface Area of Prisms — MCAP-Style Practice",
        href: "/lessons/5-7/downloads/printables/10-4-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "5-8": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/5-8/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/5-8/downloads/5-8-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/5-8/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/5-8/downloads/5-8-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/5-8/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/5-8/downloads/5-8-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Pyramid Surface Area Build",
        href: "/lessons/5-8/downloads/printables/10-5-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Determine Surface Area of Pyramids — Color by Number",
        href: "/lessons/5-8/downloads/printables/10-5-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Determine Surface Area of Pyramids — Vocabulary Word Search",
        href: "/lessons/5-8/downloads/printables/10-5-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Determine Surface Area of Pyramids — MCAP-Style Practice",
        href: "/lessons/5-8/downloads/printables/10-5-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "5-9": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/5-9/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/5-9/downloads/5-9-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/5-9/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/5-9/downloads/5-9-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/5-9/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/5-9/downloads/5-9-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Polygon Decompose Gallery",
        href: "/lessons/5-9/downloads/printables/5-4-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Area of Regular Polygons — Color by Number",
        href: "/lessons/5-9/downloads/printables/5-4-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "5-10": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/5-10/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/5-10/downloads/5-10-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/5-10/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/5-10/downloads/5-10-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/5-10/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/5-10/downloads/5-10-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Fractional Edge Volume Boxes",
        href: "/lessons/5-10/downloads/printables/10-2-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Volume of Rectangular Prisms — Color by Number",
        href: "/lessons/5-10/downloads/printables/10-2-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Volume of Rectangular Prisms — Vocabulary Word Search",
        href: "/lessons/5-10/downloads/printables/10-2-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Volume of Rectangular Prisms — MCAP-Style Practice",
        href: "/lessons/5-10/downloads/printables/10-2-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "6-1": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-1/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-1/downloads/6-1-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-1/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-1/downloads/6-1-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-1/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-1/downloads/6-1-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Fraction Division Model Match",
        href: "/lessons/6-1/downloads/printables/2-1-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Division Expressions with Fractions and Whole Numbers — Color by Number",
        href: "/lessons/6-1/downloads/printables/2-1-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "6-2": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-2/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-2/downloads/6-2-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-2/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-2/downloads/6-2-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-2/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-2/downloads/6-2-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Reciprocal Card Duel",
        href: "/lessons/6-2/downloads/printables/2-3-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Division Expressions with Fractions and Mixed Numbers — Color by Number",
        href: "/lessons/6-2/downloads/printables/2-3-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "6-3": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-3/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-3/downloads/6-3-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-3/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-3/downloads/6-3-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-3/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-3/downloads/6-3-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Exponent Card Stack",
        href: "/lessons/6-3/downloads/printables/6-1-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Explore Numerical Expressions with Exponents — Color by Number",
        href: "/lessons/6-3/downloads/printables/6-1-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Explore Numerical Expressions with Exponents — Vocabulary Word Search",
        href: "/lessons/6-3/downloads/printables/6-1-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Explore Numerical Expressions with Exponents — MCAP-Style Practice",
        href: "/lessons/6-3/downloads/printables/6-1-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "6-4": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-4/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-4/downloads/6-4-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-4/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-4/downloads/6-4-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-4/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-4/downloads/6-4-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Expression Substitution Menu",
        href: "/lessons/6-4/downloads/printables/6-2-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Write and Evaluate Numerical Expressions with Exponents — Color by Number",
        href: "/lessons/6-4/downloads/printables/6-2-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Write and Evaluate Numerical Expressions with Exponents — Vocabulary Word Search",
        href: "/lessons/6-4/downloads/printables/6-2-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Write and Evaluate Numerical Expressions with Exponents — MCAP-Style Practice",
        href: "/lessons/6-4/downloads/printables/6-2-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "6-5": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-5/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-5/downloads/6-5-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-5/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-5/downloads/6-5-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-5/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-5/downloads/6-5-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Words-to-Expression Match",
        href: "/lessons/6-5/downloads/printables/6-3-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Write and Evaluate Algebraic Expressions — Color by Number",
        href: "/lessons/6-5/downloads/printables/6-3-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Write and Evaluate Algebraic Expressions — Vocabulary Word Search",
        href: "/lessons/6-5/downloads/printables/6-3-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Write and Evaluate Algebraic Expressions — MCAP-Style Practice",
        href: "/lessons/6-5/downloads/printables/6-3-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "6-6": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-6/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-6/downloads/6-6-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-6/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-6/downloads/6-6-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-6/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-6/downloads/6-6-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Equivalent Expression Maze",
        href: "/lessons/6-6/downloads/printables/6-6-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Identify Equivalent Algebraic Expressions — Color by Number",
        href: "/lessons/6-6/downloads/printables/6-6-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Identify Equivalent Algebraic Expressions — Vocabulary Word Search",
        href: "/lessons/6-6/downloads/printables/6-6-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Identify Equivalent Algebraic Expressions — MCAP-Style Practice",
        href: "/lessons/6-6/downloads/printables/6-6-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "6-7": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-7/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-7/downloads/6-7-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-7/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-7/downloads/6-7-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-7/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-7/downloads/6-7-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 GCF Factor Grid Challenge",
        href: "/lessons/6-7/downloads/printables/1-2-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Find Factors and Multiples — Color by Number",
        href: "/lessons/6-7/downloads/printables/1-2-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Find Factors and Multiples — Vocabulary Word Search",
        href: "/lessons/6-7/downloads/printables/1-2-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Find Factors and Multiples — MCAP-Style Practice",
        href: "/lessons/6-7/downloads/printables/1-2-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "6-8": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-8/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-8/downloads/6-8-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-8/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-8/downloads/6-8-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-8/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-8/downloads/6-8-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Property Sorting Court",
        href: "/lessons/6-8/downloads/printables/6-4-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Generate Equivalent Expressions — Color by Number",
        href: "/lessons/6-8/downloads/printables/6-4-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "6-9": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-9/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-9/downloads/6-9-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-9/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-9/downloads/6-9-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-9/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-9/downloads/6-9-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Serving Size Scoops",
        href: "/lessons/6-9/downloads/printables/2-2-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Divide Whole Numbers by Fractions — Color by Number",
        href: "/lessons/6-9/downloads/printables/2-2-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Divide Whole Numbers by Fractions — Vocabulary Word Search",
        href: "/lessons/6-9/downloads/printables/2-2-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Divide Whole Numbers by Fractions — MCAP-Style Practice",
        href: "/lessons/6-9/downloads/printables/2-2-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "6-10": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-10/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-10/downloads/6-10-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-10/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-10/downloads/6-10-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-10/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-10/downloads/6-10-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Mixed Number Conversion Trail",
        href: "/lessons/6-10/downloads/printables/2-4-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Divide Mixed Numbers — Color by Number",
        href: "/lessons/6-10/downloads/printables/2-4-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Divide Mixed Numbers — Vocabulary Word Search",
        href: "/lessons/6-10/downloads/printables/2-4-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Divide Mixed Numbers — MCAP-Style Practice",
        href: "/lessons/6-10/downloads/printables/2-4-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "6-11": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-11/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-11/downloads/6-11-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-11/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-11/downloads/6-11-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-11/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-11/downloads/6-11-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Fraction Division Story Court",
        href: "/lessons/6-11/downloads/printables/2-5-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Fraction Division Problem Solving — Color by Number",
        href: "/lessons/6-11/downloads/printables/2-5-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "6-12": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-12/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-12/downloads/6-12-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-12/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-12/downloads/6-12-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-12/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-12/downloads/6-12-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Multiple Race Track",
        href: "/lessons/6-12/downloads/printables/1-3-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Least Common Multiple — Color by Number",
        href: "/lessons/6-12/downloads/printables/1-3-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "6-13": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-13/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-13/downloads/6-13-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-13/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-13/downloads/6-13-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-13/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-13/downloads/6-13-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Factor Tree Relay",
        href: "/lessons/6-13/downloads/printables/1-1-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Prime Factorization — Color by Number",
        href: "/lessons/6-13/downloads/printables/1-1-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "6-14": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-14/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-14/downloads/6-14-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-14/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-14/downloads/6-14-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-14/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-14/downloads/6-14-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Distributive Area Model Tiles",
        href: "/lessons/6-14/downloads/printables/6-5-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 The Distributive Property — Color by Number",
        href: "/lessons/6-14/downloads/printables/6-5-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 The Distributive Property — Vocabulary Word Search",
        href: "/lessons/6-14/downloads/printables/6-5-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 The Distributive Property — MCAP-Style Practice",
        href: "/lessons/6-14/downloads/printables/6-5-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "6-15": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/6-15/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/6-15/downloads/6-15-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/6-15/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/6-15/downloads/6-15-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/6-15/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/6-15/downloads/6-15-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Like Terms Color Sort",
        href: "/lessons/6-15/downloads/printables/6-7-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Simplify Algebraic Expressions — Color by Number",
        href: "/lessons/6-15/downloads/printables/6-7-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "7-2": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/7-2/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/7-2/downloads/7-2-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/7-2/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/7-2/downloads/7-2-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/7-2/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/7-2/downloads/7-2-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Rational Number Clothesline",
        href: "/lessons/7-2/downloads/printables/9-4-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Represent Rational Numbers and Their Opposites on the Number Line — Color by Number",
        href: "/lessons/7-2/downloads/printables/9-4-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Represent Rational Numbers and Their Opposites on the Number Line — Vocabulary Word Search",
        href: "/lessons/7-2/downloads/printables/9-4-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Represent Rational Numbers and Their Opposites on the Number Line — MCAP-Style Practice",
        href: "/lessons/7-2/downloads/printables/9-4-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "7-3": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/7-3/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/7-3/downloads/7-3-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/7-3/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/7-3/downloads/7-3-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/7-3/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/7-3/downloads/7-3-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Integer & Absolute Value Battle",
        href: "/lessons/7-3/downloads/printables/9-2-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Understand Absolute Value of Rational Numbers — Color by Number",
        href: "/lessons/7-3/downloads/printables/9-2-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Understand Absolute Value of Rational Numbers — Vocabulary Word Search",
        href: "/lessons/7-3/downloads/printables/9-2-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Understand Absolute Value of Rational Numbers — MCAP-Style Practice",
        href: "/lessons/7-3/downloads/printables/9-2-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "7-4": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/7-4/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/7-4/downloads/7-4-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/7-4/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/7-4/downloads/7-4-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/7-4/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/7-4/downloads/7-4-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Integer Order Relay",
        href: "/lessons/7-4/downloads/printables/9-3-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Compare and Order Integers and Rational Numbers — Color by Number",
        href: "/lessons/7-4/downloads/printables/9-3-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Compare and Order Integers and Rational Numbers — Vocabulary Word Search",
        href: "/lessons/7-4/downloads/printables/9-3-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Compare and Order Integers and Rational Numbers — MCAP-Style Practice",
        href: "/lessons/7-4/downloads/printables/9-3-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "7-5": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/7-5/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/7-5/downloads/7-5-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/7-5/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/7-5/downloads/7-5-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/7-5/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/7-5/downloads/7-5-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Coordinate Treasure Hunt",
        href: "/lessons/7-5/downloads/printables/9-1-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Represent Rational Numbers on the Coordinate Plane — Color by Number",
        href: "/lessons/7-5/downloads/printables/9-1-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Represent Rational Numbers on the Coordinate Plane — Vocabulary Word Search",
        href: "/lessons/7-5/downloads/printables/9-1-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Represent Rational Numbers on the Coordinate Plane — MCAP-Style Practice",
        href: "/lessons/7-5/downloads/printables/9-1-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "7-6": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/7-6/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/7-6/downloads/7-6-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/7-6/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/7-6/downloads/7-6-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/7-6/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/7-6/downloads/7-6-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Coordinate Taxi Routes",
        href: "/lessons/7-6/downloads/printables/9-6-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Determine Distance on the Coordinate Plane — Color by Number",
        href: "/lessons/7-6/downloads/printables/9-6-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Determine Distance on the Coordinate Plane — Vocabulary Word Search",
        href: "/lessons/7-6/downloads/printables/9-6-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Determine Distance on the Coordinate Plane — MCAP-Style Practice",
        href: "/lessons/7-6/downloads/printables/9-6-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "7-8": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/7-8/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/7-8/downloads/7-8-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/7-8/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/7-8/downloads/7-8-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/7-8/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/7-8/downloads/7-8-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Four-Quadrant Battleship",
        href: "/lessons/7-8/downloads/printables/9-5-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Ordered Pairs in All Four Quadrants — Color by Number",
        href: "/lessons/7-8/downloads/printables/9-5-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "7-9": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/7-9/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/7-9/downloads/7-9-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/7-9/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/7-9/downloads/7-9-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/7-9/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/7-9/downloads/7-9-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Reflection Mirror Map",
        href: "/lessons/7-9/downloads/printables/9-7-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Reflect Points Across Axes — Color by Number",
        href: "/lessons/7-9/downloads/printables/9-7-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "8-1": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/8-1/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/8-1/downloads/8-1-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/8-1/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/8-1/downloads/8-1-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/8-1/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/8-1/downloads/8-1-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Equation Story Match",
        href: "/lessons/8-1/downloads/printables/7-1-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Understand Equations and Their Solutions — Color by Number",
        href: "/lessons/8-1/downloads/printables/7-1-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Understand Equations and Their Solutions — Vocabulary Word Search",
        href: "/lessons/8-1/downloads/printables/7-1-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Understand Equations and Their Solutions — MCAP-Style Practice",
        href: "/lessons/8-1/downloads/printables/7-1-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "8-2": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/8-2/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/8-2/downloads/8-2-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/8-2/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/8-2/downloads/8-2-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/8-2/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/8-2/downloads/8-2-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Balance Scale Inverse Cards",
        href: "/lessons/8-2/downloads/printables/7-2-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Write and Solve Equations Using Addition or Subtraction — Color by Number",
        href: "/lessons/8-2/downloads/printables/7-2-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Write and Solve Equations Using Addition or Subtraction — Vocabulary Word Search",
        href: "/lessons/8-2/downloads/printables/7-2-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Write and Solve Equations Using Addition or Subtraction — MCAP-Style Practice",
        href: "/lessons/8-2/downloads/printables/7-2-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "8-3": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/8-3/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/8-3/downloads/8-3-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/8-3/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/8-3/downloads/8-3-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/8-3/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/8-3/downloads/8-3-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Equation Match Sprint",
        href: "/lessons/8-3/downloads/printables/7-3-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Write and Solve Equations Using Multiplication or Division — Color by Number",
        href: "/lessons/8-3/downloads/printables/7-3-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Write and Solve Equations Using Multiplication or Division — Vocabulary Word Search",
        href: "/lessons/8-3/downloads/printables/7-3-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Write and Solve Equations Using Multiplication or Division — MCAP-Style Practice",
        href: "/lessons/8-3/downloads/printables/7-3-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "8-4": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/8-4/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/8-4/downloads/8-4-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/8-4/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/8-4/downloads/8-4-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/8-4/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/8-4/downloads/8-4-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Inequality Statement Sort",
        href: "/lessons/8-4/downloads/printables/7-4-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Write and Represent Inequalities — Color by Number",
        href: "/lessons/8-4/downloads/printables/7-4-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Write and Represent Inequalities — Vocabulary Word Search",
        href: "/lessons/8-4/downloads/printables/7-4-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Write and Represent Inequalities — MCAP-Style Practice",
        href: "/lessons/8-4/downloads/printables/7-4-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "8-5": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/8-5/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/8-5/downloads/8-5-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/8-5/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/8-5/downloads/8-5-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/8-5/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/8-5/downloads/8-5-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Number Line Gallery Walk",
        href: "/lessons/8-5/downloads/printables/7-5-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Understand Inequalities and Their Solutions — Color by Number",
        href: "/lessons/8-5/downloads/printables/7-5-color-by-number.pdf",
        isPrintable: true,
      },
      {
        text: "🔎 Understand Inequalities and Their Solutions — Vocabulary Word Search",
        href: "/lessons/8-5/downloads/printables/7-5-word-search.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Understand Inequalities and Their Solutions — MCAP-Style Practice",
        href: "/lessons/8-5/downloads/printables/7-5-mcap-practice.docx",
        isPrintable: true,
      },
    ],
    "8-6": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/8-6/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/8-6/downloads/8-6-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/8-6/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/8-6/downloads/8-6-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/8-6/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/8-6/downloads/8-6-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Solve-and-Graph Relay",
        href: "/lessons/8-6/downloads/printables/7-6-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Solve and Graph Inequalities — Color by Number",
        href: "/lessons/8-6/downloads/printables/7-6-color-by-number.pdf",
        isPrintable: true,
      },
    ],
    "8-7": [
      {
        text: "📝 Practice Worksheet — Set A",
        href: "/lessons/8-7/worksheet.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set A · PDF",
        href: "/lessons/8-7/downloads/8-7-worksheet.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B",
        href: "/lessons/8-7/worksheet-2.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Set B · PDF",
        href: "/lessons/8-7/downloads/8-7-worksheet-2.pdf",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support)",
        href: "/lessons/8-7/worksheet-level-0.html",
        isPrintable: true,
      },
      {
        text: "📝 Practice Worksheet — Level 0 (most support) · PDF",
        href: "/lessons/8-7/downloads/8-7-worksheet-level-0.pdf",
        isPrintable: true,
      },
      {
        text: "🎲 Model-It Choice Board",
        href: "/lessons/8-7/downloads/printables/7-7-activity.pdf",
        isPrintable: true,
      },
      {
        text: "🎨 Equations and Inequalities Problem Solving — Color by Number",
        href: "/lessons/8-7/downloads/printables/7-7-color-by-number.pdf",
        isPrintable: true,
      },
    ],
  };

  // Current lesson-owned recommendations, generated from config.projects.
  var LESSON_PROJECTS = window.LESSON_PROJECTS || {};

  // 1. Scrape Curriculum Data from existing DOM
  var unitsData = [];

  // Render an activity outline as 4 labeled, ordered sections.
  // Organization only — same items, same hrefs/icons/order within a
  // group; no items added or removed. Categorize by visible label text
  // (case-insensitive substring): check Lesson&Slides / Notes&Handouts /
  // Homework&Family first, else fall back to Practice & Games.
  var OUTLINE_GROUPS = [
    {
      title: "Learn",
      keywords: [
        "open the lesson",
        "interactive lesson",
        "reveal math",
        "editable slides",
        "google slides",
        "google drive copy",
        "present",
        "slides",
      ],
    },
    {
      title: "Supports",
      keywords: ["notes", "handout"],
    },
    {
      title: "Interactive learning labs",
      keywords: ["interactive learning lab"],
    },
    {
      title: "Graphic novels",
      keywords: ["graphic novel"],
    },
    {
      title: "At home",
      keywords: ["homework", "family", "forms"],
    },
    // Practice & Games is the catch-all; rendered last regardless of
    // position here (see buildGroupedOutline ordering).
  ];

  // Authored labels still carry a leading pictograph in places ("👪 Family
  // Page"). Icons as text leak into aria-labels ("Mark complete: 💻 …") and
  // read as clutter; the row's kind tag now says what the link opens.
  var LEADING_SYMBOL =
    /^(?:[☀-➿⬀-⯿]|[\uD83C-\uDBFF][\uDC00-\uDFFF])(?:️|‍(?:[\uD83C-\uDBFF][\uDC00-\uDFFF]|[☀-➿]))*\s*/;
  function cleanLabel(text) {
    var out = String(text || "");
    var guard = 0;
    while (LEADING_SYMBOL.test(out) && guard++ < 4) out = out.replace(LEADING_SYMBOL, "");
    return out.trim();
  }
  window.NeftCleanLabel = cleanLabel;

  // A graphic novel, wherever its link was written; several older links do not say so in their name.
  function isNovel(act) {
    return /^\/(?:graphic-novels|lumen-harbor)\//.test(
      (act.getAttribute ? act.getAttribute("href") : act.href) || "",
    );
  }

  // What a row opens, as a short tag beside its name. Order matters: a
  // "Practice Arcade Game" is a game before it is practice; a PDF is a
  // printable whatever it is called.
  function outlineItemKind(act, isProject) {
    var name = cleanLabel(act.text).toLowerCase();
    var href = (act.href || "").toLowerCase();
    if (isNovel(act)) return "Novel";
    if (isProject) return "Project";
    if (/\.(pdf)([?#]|$)/.test(href)) return "PDF";
    if (/\.(docx?)([?#]|$)/.test(href)) return "Word";
    if (/\.(pptx?)([?#]|$)/.test(href)) return "Slides";
    if (/\/api\/scorm/.test(href)) return "Canvas";
    if (/\bgame\b|arcade|\/games?\//.test(name + " " + href)) return "Game";
    if (/slides|present/.test(name)) return "Slides";
    if (/learning lab/.test(name) || /\/learning-labs\//.test(href)) return "Lab";
    if (/mode=tools/.test(href) || /interactive tools|manipulative/.test(name)) return "Tools";
    if (/forms?\b|exit ticket|final check|quiz|readiness/.test(name) || /post-forms/.test(href))
      return "Check";
    if (/family/.test(name) || /\/family\//.test(href)) return "Family";
    if (/homework/.test(name) || /homework/.test(href)) return "Homework";
    if (/teacher notes/.test(name) || /teacher-notes/.test(href)) return "Teacher";
    if (/notes|handout|worksheet|packet|printable|study guide/.test(name)) return "Printable";
    if (/student help/.test(name) || /student-help/.test(href)) return "Help";
    if (act.isBonus) return "Bonus";
    if (/lesson|html/.test(name) || /^\/lessons\/[^/]+\/?(\?|$)/.test(href)) return "Interactive";
    return "Link";
  }

  function outlineCategoryIndex(act) {
    if (act.isRevealDocument) return OUTLINE_GROUPS.length;
    var name = isNovel(act) ? "graphic novel" : (act.text || "").toLowerCase();
    for (var g = 0; g < OUTLINE_GROUPS.length; g++) {
      var kw = OUTLINE_GROUPS[g].keywords;
      for (var k = 0; k < kw.length; k++) {
        if (name.indexOf(kw[k]) > -1) return g;
      }
    }
    // No match → Practice & Games (catch-all bucket index).
    return OUTLINE_GROUPS.length;
  }

  // Canvas (SCORM) one-click downloads. /api/scorm wraps the LIVE page
  // in a ready-to-upload SCORM 1.2 zip (functions/api/scorm.js), so a
  // download link only needs the target path + a Canvas-facing title.
  // Only same-site targets can be packaged (also enforced server-side).
  // File downloads (printables: PDF/DOCX/etc.) are excluded — a SCORM
  // package that iframes a file can never report a grade to Canvas.
  function canPackageForScorm(href) {
    href = String(href || "");
    if (/\.(pdf|docx?|pptx?|xlsx?|zip|png|jpe?g|gif|svg|mp[34])([?#]|$)/i.test(href)) {
      return false;
    }
    if (href.charAt(0) === "/") return true;
    return /^https?:\/\/(www\.)?eduwonderlab\.com\//i.test(href);
  }
  function scormDownloadHref(target, title) {
    return (
      "/api/scorm?activity=" +
      encodeURIComponent(target) +
      (title ? "&title=" + encodeURIComponent(title) : "")
    );
  }
  // `hrefTitle` splits the two jobs the title used to do at once: what the
  // tooltip SHOWS, and what the URL ASKS FOR. Pass "" to send no title at all,
  // so functions/_lib/scorm-catalog.js names the package canonically — that is
  // the only way a chip and a hand-typed /api/scorm URL can be guaranteed to
  // produce the same Canvas title. Omit it entirely and the old behaviour
  // (tooltip and URL share one string) is unchanged.
  function makeScormLink(target, title, label, className, hrefTitle) {
    var a = document.createElement("a");
    a.className = className;
    a.href = scormDownloadHref(target, hrefTitle === undefined ? title : hrefTitle);
    // Unmistakable wording. "Export" / "Download package" / "LMS file" all
    // leave a teacher guessing which of several formats they just got; this
    // names the destination and the format, and the second line is the
    // pre-upload confidence check (§ download summary in docs/scorm-runtime.md):
    // what it is, what it targets, and that it plays the live lesson.
    a.title =
      "Download Canvas SCORM — “" +
      title +
      "”\nSCORM 1.2 · EduWonderLab Runtime v2 · plays the live lesson" +
      "\nUpload the .zip to Canvas without unzipping it, then publish the assignment.";
    a.setAttribute("aria-label", a.title);
    a.textContent = label;
    return a;
  }
  // Shared with the deferred enhancement layers so search results carry
  // the same one-click downloads (assets/curriculum-enhancements.js).
  window.NeftScorm = {
    canPackage: canPackageForScorm,
    downloadHref: scormDownloadHref,
    makeLink: makeScormLink,
  };

  // Static differentiated cards (small-group / catch-up) are hand-spliced
  // HTML that never flows through makeOutlineItem — give their launch
  // links the same one-click Canvas chip the core outline rows get.
  document
    .querySelectorAll(".lesson-smallgroup .res-row .res, .lesson-catchup .res-row .res")
    .forEach(function (link) {
      var href = link.getAttribute("href");
      if (!canPackageForScorm(href)) return;
      if (link.parentElement.querySelector(".scorm-dl")) return;
      var head = link.closest("details");
      var title =
        (head && head.querySelector(".lesson-head")
          ? head.querySelector(".lesson-head").textContent.replace(/\s+/g, " ").trim()
          : link.textContent) || "Small Group";
      var moreBody = ensureOutlineMore(link.parentElement);
      moreBody.appendChild(makeScormLink(href, title, "Canvas", "scorm-dl"));
    });

  // Apply Day (Part II). These rows are static anchors on /curriculum/units/:
  // Part 2 is deliberately outside LESSON_ROUTES and the launch manifest's
  // HUB_TOTAL, so it never flows through makeOutlineItem or the lesson picker —
  // which made it the one student lesson surface on the site with no Canvas
  // package at all. Chipped here, next to the link a teacher already clicks.
  //
  // No title is sent with the request: the server names it "Lesson 6-1 · Part
  // II: Apply" from the route itself, so this chip, the /teacher-tools/
  // scorm-builder and a hand-typed /api/scorm URL cannot drift apart.
  document.querySelectorAll('.res-row a.res[href*="-part2/"]').forEach(function (link) {
    var href = link.getAttribute("href") || "";
    var m = /^\/lessons\/(\d+-\d+)-part2\/$/.exec(href);
    // The lesson page only. Its two worksheets are printables that live at
    // the same prefix, and a SCORM package that iframes a worksheet can never
    // report a grade — the same reason canPackageForScorm drops file targets.
    if (!m) return;
    if (!canPackageForScorm(href)) return;
    if (link.parentElement.querySelector(".scorm-dl-part2")) return;
    var chip = makeScormLink(
      href,
      "Lesson " + m[1] + " \u00b7 Part II: Apply",
      "Canvas (SCORM)",
      "res scorm-dl scorm-dl-part2",
      "",
    );
    link.parentElement.insertBefore(chip, link.nextSibling);
  });

  function ensureOutlineMore(li) {
    if (!li) return null;
    var more = li.querySelector(".outline-more");
    if (!more) {
      more = document.createElement("details");
      more.className = "outline-more";
      var sum = document.createElement("summary");
      sum.textContent = "More";
      sum.setAttribute("aria-label", "More actions");
      var body = document.createElement("div");
      body.className = "outline-more-body";
      more.appendChild(sum);
      more.appendChild(body);
      li.appendChild(more);
    }
    var bodyEl = more.querySelector(".outline-more-body");
    Array.prototype.slice.call(li.children).forEach(function (node) {
      if (
        node.classList &&
        (node.classList.contains("scorm-dl") || node.classList.contains("lesson-print-activity"))
      ) {
        bodyEl.appendChild(node);
      }
    });
    return bodyEl;
  }

  function openFamilyHwQrModal(href, title) {
    var modal = document.getElementById("hw_quick_qr_modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "hw_quick_qr_modal";
      modal.className = "hw-quick-qr-modal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,0.65);display:flex;align-items:center;justify-content:center;z-index:99999;padding:16px;";
      modal.addEventListener("click", function (e) {
        if (e.target === modal || e.target.classList.contains("hw-qr-close")) {
          modal.hidden = true;
        }
      });
      document.body.appendChild(modal);
    }
    var fullUrl = location.origin + href;
    var qrApi =
      "https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=" +
      encodeURIComponent(fullUrl);
    modal.innerHTML =
      '<div class="hw-qr-sheet" style="background:#fff;border-radius:16px;max-width:380px;width:100%;padding:20px;box-shadow:0 12px 32px rgba(0,0,0,0.2);position:relative;text-align:center;">' +
      '<div class="hw-qr-head" style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:10px;margin-bottom:14px;">' +
      '<h3 style="margin:0;font-size:16px;color:#0f172a;">📱 ' +
      (title || "Family Homework") +
      "</h3>" +
      '<button type="button" class="hw-qr-close" aria-label="Close" style="background:none;border:none;font-size:18px;cursor:pointer;color:#64748b;padding:4px;">✕</button>' +
      "</div>" +
      '<div class="hw-qr-body">' +
      '<p style="font-size:13px;color:#475569;margin:0 0 12px;">Scan with your phone camera or project for families:</p>' +
      '<div style="background:#f8fafc;border-radius:12px;padding:12px;display:inline-block;border:1px solid #e2e8f0;margin-bottom:12px;">' +
      '<img src="' +
      qrApi +
      '" alt="QR Code" width="220" height="220" style="display:block;border-radius:8px;" />' +
      "</div>" +
      '<p style="font-size:11.5px;color:#64748b;word-break:break-all;margin:0 0 14px;"><a href="' +
      href +
      '" target="_blank" style="color:#0284c7;">' +
      fullUrl +
      "</a></p>" +
      '<div style="display:flex;gap:8px;justify-content:center;">' +
      '<button type="button" class="btn btn-sm btn-primary hw-qr-copy-btn" style="padding:6px 14px;border-radius:8px;font-weight:700;font-size:12.5px;background:#0284c7;color:#fff;border:none;cursor:pointer;">📋 Copy Link</button>' +
      '<a href="' +
      href +
      '" target="_blank" class="btn btn-sm btn-outline-secondary" style="padding:6px 14px;border-radius:8px;font-weight:700;font-size:12.5px;border:1px solid #cbd5e1;color:#334155;text-decoration:none;background:#f8fafc;">🚀 Open Homework</a>' +
      "</div>" +
      "</div>" +
      "</div>";
    var copyBtn = modal.querySelector(".hw-qr-copy-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(fullUrl).then(function () {
            copyBtn.textContent = "✅ Copied!";
            setTimeout(function () {
              copyBtn.textContent = "📋 Copy Link";
            }, 2000);
          });
        }
      });
    }
    modal.hidden = false;
  }
  window.openFamilyHwQrModal = openFamilyHwQrModal;

  function makeOutlineItem(act, isProject, scormTitlePrefix) {
    var li = document.createElement("li");
    li.className = "lesson-outline-item";
    var a = document.createElement("a");
    a.href = act.href;
    a.target = "_blank";
    if (act.download != null) {
      a.download = act.download;
      a.removeAttribute("target");
    }
    if (isProject) {
      a.className = "res-project";
    } else if (act.isBonus) {
      a.className = "res-bonus";
    }
    a.textContent = cleanLabel(act.text);
    a.dataset.kind = outlineItemKind(act, isProject);
    li.appendChild(a);
    if (act.isFamilyHomework) {
      var qrBtn = document.createElement("button");
      qrBtn.type = "button";
      qrBtn.className = "btn-hw-quick-qr";
      qrBtn.style.cssText =
        "margin-left:6px;padding:1px 6px;font-size:11px;font-weight:700;border-radius:6px;background:#f1f5f9;border:1px solid #cbd5e1;color:#334155;cursor:pointer;vertical-align:middle;";
      qrBtn.title = "Show QR Code for families";
      qrBtn.setAttribute("aria-label", "Show QR Code for " + act.text);
      qrBtn.textContent = "QR";
      qrBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        openFamilyHwQrModal(act.href, act.text);
      });
      li.appendChild(qrBtn);
    }
    if (canPackageForScorm(act.href)) {
      ensureOutlineMore(li).appendChild(
        makeScormLink(
          act.href,
          (scormTitlePrefix ? scormTitlePrefix + " — " : "") + act.text,
          "Canvas",
          "scorm-dl",
        ),
      );
    }
    return li;
  }

  // Populate `listEl` (a .lesson-outline-list <ul>) with grouped
  // sections. Each non-empty group gets a sub-header; items keep their
  // original relative order. `projects` is the lesson's projects array
  // (used to flag project items), may be undefined.
  function buildGroupedOutline(listEl, allActs, projects, scormTitlePrefix) {
    // Buckets: one per defined group, plus a final Practice & Games
    // catch-all.
    var buckets = [];
    for (var i = 0; i <= OUTLINE_GROUPS.length; i++) buckets.push([]);
    allActs.forEach(function (act) {
      buckets[outlineCategoryIndex(act)].push(act);
    });

    var sections = OUTLINE_GROUPS.map(function (grp, idx) {
      return { title: grp.title, items: buckets[idx] };
    });
    // Insert Practice & Games (catch-all) in 3rd position so display
    // order is: Lesson & Slides, Notes & Handouts, Practice & Games,
    // Homework & Family.
    sections.splice(2, 0, {
      title: "Practice & games",
      items: buckets[OUTLINE_GROUPS.length],
    });

    sections.forEach(function (section) {
      if (!section.items.length) return;
      var groupEl = document.createElement("li");
      groupEl.className = "lesson-outline-group";

      var titleEl = document.createElement("span");
      titleEl.className = "lesson-outline-group-title";
      titleEl.textContent = section.title;
      groupEl.appendChild(titleEl);

      var subList = document.createElement("ul");
      subList.className = "lesson-outline-list";
      section.items.forEach(function (act) {
        var isProject = projects && projects.indexOf(act) > -1;
        subList.appendChild(makeOutlineItem(act, isProject, scormTitlePrefix));
      });
      groupEl.appendChild(subList);
      listEl.appendChild(groupEl);
    });
  }
  // Sort an activity into its lesson dropdown:
  //   0 = Pre-Lesson  — readiness warm-up / vocabulary (before the lesson)
  //   1 = Lesson      — the lesson work: interactive HTML, slides, notes
  //   2 = Post-Lesson — homework, family homework, forms, games,
  //                     bonus activities, printables, projects
  //   3 = Games
  //   4 = Graphic Novels — every book for the lesson, best match first
  function lessonPhaseIndex(act, isProject) {
    // Explicit override wins (e.g. the Interactive Tools activity pins to
    // the Lesson phase regardless of its label).
    if (typeof act.phaseIndex === "number") return act.phaseIndex;
    var name = (act.text || "").toLowerCase();
    var href = (act.href || "").toLowerCase();

    if (isNovel(act)) return 4;

    // Separate games bucket (index 3)
    if (
      /game|games|play|arcade|escape|relay|hunt|puzzle|maze|alchemy|forge|odyssey|coordinate defender|scoring engine|pricing engine|aquarium build|room designer|package design/.test(
        name,
      ) ||
      /\/games\/|\/game\//.test(href)
    ) {
      return 3;
    }

    if (
      /get ready|readiness|pre-?lesson|pre-?test|vocab|warm[- ]?up/.test(name) ||
      /\/readiness\//.test(href)
    ) {
      return 0;
    }
    if (
      isProject ||
      act.isBonus ||
      act.isFamilyHomework ||
      act.isPrintable ||
      /homework|family|forms|quiz|assessment|project|practice|printable|word search|color by|paper|challenge/.test(
        name,
      )
    ) {
      return 2;
    }
    if (
      /interactive lesson|open the lesson|reveal math|editable slides|google slides|google drive|present|slides|notes|handout|packet|guided/.test(
        name,
      )
    ) {
      return 1;
    }
    // Unrecognized extras default to Post-Lesson activities.
    return 2;
  }

  // Sort key for a lessonId like "1-5", "1-5-group1", or
  // "1-1-flagship": unit, lesson, guided groups, then flagship variant.
  function lessonRank(lessonId) {
    var m = String(lessonId || "").match(/(\d+)\s*-\s*(\d+)/);
    if (!m) return 9999999;
    var variant = 0;
    if (/group1/i.test(lessonId)) variant = 1;
    if (/group2/i.test(lessonId)) variant = 2;
    if (/flagship/i.test(lessonId)) variant = 3;
    return parseInt(m[1], 10) * 10000 + parseInt(m[2], 10) * 100 + variant;
  }

  var units = Array.prototype.slice.call(document.querySelectorAll("details.unit"));

  units.forEach(function (u, uIdx) {
    var unitNumEl = u.querySelector(".unit-num");
    var unitNameEl = u.querySelector(".unit-name");
    var unitBlurbEl = u.querySelector(".unit-blurb");
    var unitClusterEl = u.querySelector(".badge-cluster");

    var unitNum = unitNumEl ? unitNumEl.textContent.trim() : "Unit " + (uIdx + 1);
    var unitName = unitNameEl ? unitNameEl.textContent.trim() : "";
    var unitBlurb = unitBlurbEl ? unitBlurbEl.textContent.trim() : "";
    var unitCluster = unitClusterEl ? unitClusterEl.textContent.trim() : "";

    var unitInteger = parseInt(unitNum.replace(/\D/g, ""), 10);

    // Scrape unit resources. Each `.unit-res` block is labeled either
    // "Unit resources" (unit-wide tools, shown as buttons on the card)
    // or "End of Unit" (culminating novels/project/tests). The latter
    // are collected separately so they can be surfaced as a dedicated
    // "End-of-Unit" entry at the bottom of the lesson dropdown.
    var unitRes = [];
    var endOfUnitRes = [];
    var resBlocks = Array.prototype.slice.call(u.querySelectorAll(".unit-res"));
    resBlocks.forEach(function (block) {
      var labelEl = block.querySelector(".unit-res-label");
      var isEndOfUnit = labelEl && /end of unit/i.test(labelEl.textContent || "");
      var target = isEndOfUnit ? endOfUnitRes : unitRes;
      Array.prototype.slice.call(block.querySelectorAll(".res")).forEach(function (r) {
        target.push({
          text: r.textContent.trim(),
          href: r.getAttribute("href"),
        });
      });
    });

    // Lesson-band games ("Play: Factor Frenzy") are spliced into the
    // static unit-body directly above the first lesson of their band.
    // The hub render drops non-lesson nodes, so scrape them here and
    // attach each to its band's first lesson as a game activity —
    // keeping the unit games visible AND one-click Canvas-packagable
    // (makeOutlineItem adds the SCORM chip automatically).
    var bandGamesByLesson = {};
    Array.prototype.slice.call(u.querySelectorAll(".band-game")).forEach(function (bg) {
      var link = bg.querySelector(".band-game-link");
      if (!link) return;
      var next = bg.nextElementSibling;
      while (next && !(next.matches && next.matches("details.lesson"))) {
        next = next.nextElementSibling;
      }
      var bandHead = next && next.querySelector(".lesson-head");
      var m = bandHead && (bandHead.textContent || "").match(/Lesson\s+([0-9\-a-zA-Z]+)/);
      var key = m ? m[1].replace("-flagship", "") : "__unit__";
      var titleEl = bg.querySelector(".band-game-title");
      var subEl = bg.querySelector(".band-game-sub");
      var gameTitle = ((titleEl && titleEl.textContent) || "Unit Game").replace(/^Play:\s*/, "");
      var gameSub = (subEl && subEl.textContent) || "";
      (bandGamesByLesson[key] = bandGamesByLesson[key] || []).push({
        text: "🎮 " + gameTitle + (gameSub ? " — " + gameSub : ""),
        href: link.getAttribute("href"),
      });
    });
    // A band game whose band start can't be resolved still surfaces as
    // a unit-wide resource button rather than disappearing.
    (bandGamesByLesson.__unit__ || []).forEach(function (g) {
      unitRes.push(g);
    });

    // Scrape lessons
    var lessonsData = [];
    var lessons = Array.prototype.slice.call(u.querySelectorAll("details.lesson"));
    lessons.forEach(function (l, lIdx) {
      var headEl = l.querySelector(".lesson-head");
      var head = headEl ? headEl.textContent.trim() : "Lesson " + (lIdx + 1);
      head = head.replace(/\s+/g, " "); // Clean whitespaces

      var headHTML = headEl ? headEl.innerHTML.trim() : "Lesson " + (lIdx + 1);
      // What people read: the hub's "Lesson 3.1" numbering, without the
      // standard badge's text run onto the title (the standard has its own
      // chip). `title` stays the raw text because SCORM names and lookups use it.
      var displayTitle = head;
      if (headEl) {
        var plain = headEl.cloneNode(true);
        plain.querySelectorAll(".badge-std").forEach(function (badge) {
          badge.remove();
        });
        displayTitle = plain.textContent.replace(/\s+/g, " ").trim() || head;
      }
      displayTitle = displayTitle.replace(/^Lesson\s+(\d+)-(\d+)\b/, "Lesson $1.$2");

      var objEl = l.querySelector(".lesson-obj");
      var obj = objEl ? objEl.textContent.trim() : "";

      var activities = [];
      var actLinks = Array.prototype.slice.call(l.querySelectorAll(".lesson-body .res"));
      actLinks.forEach(function (a) {
        activities.push({
          text: (isNovel(a) && a.querySelector(".res-sub")
            ? a.textContent.replace(a.querySelector(".res-sub").textContent, "— $&")
            : a.textContent
          ).trim(),
          href: a.getAttribute("href"),
          download: a.getAttribute("download"),
          isRevealDocument: a.hasAttribute("data-reveal-document"),
          phaseIndex: a.hasAttribute("data-reveal-document") ? 1 : undefined,
        });
      });

      var dataSearch = l.getAttribute("data-search") || "";
      var lessonPath = activities
        .map(function (activity) {
          return activity.href || "";
        })
        .find(function (href) {
          return /^\/lessons\/\d+-\d+(?:-(?:group[12]|flagship))?\/$/i.test(href);
        });
      var lessonIdMatch = lessonPath
        ? lessonPath.match(/^\/lessons\/([^/]+)\/$/)
        : head.match(/Lesson\s+([0-9\-a-zA-Z]+)/);
      var lessonId = lessonIdMatch ? lessonIdMatch[1] : "";
      var baseLessonId = lessonId.replace(/-(?:flagship|group[12]|catchup)$/, "");

      // TPT bonus activity — appears in the curriculum activity dropdown.
      var bonus = LESSON_BONUS_ACTIVITIES[lessonId] || LESSON_BONUS_ACTIVITIES[baseLessonId];
      if (bonus) {
        activities.push(bonus);
      }

      // Living School game chapters — resolved like the other catalogues so the
      // group1/group2 twins inherit the parent lesson's game.
      var livingSchool = LESSON_LIVING_SCHOOL[lessonId] || LESSON_LIVING_SCHOOL[baseLessonId];
      if (livingSchool) {
        livingSchool.forEach(function (g) {
          activities.push(g);
        });
      }

      // Family homework — interactive take-home practice per lesson.
      var familyHw = LESSON_FAMILY_HOMEWORK[lessonId] || LESSON_FAMILY_HOMEWORK[baseLessonId];
      if (familyHw) {
        activities.push(familyHw);
      }
      // Practice / Family / Assignments pages (rendered by functions/_lib/pfa; one set per core
      // lesson, shared by its group and catch-up rows). The answer key is teacher-gated and lives in
      // the /practice-hub/ teacher view, so it is not offered on this student-facing row.
      if (/^\d{1,2}-\d{1,2}$/.test(baseLessonId)) {
        [
          ["🏠 Homework practice (EN/ES)", "practice"],
          ["👪 Family guide (EN/ES)", "family-guide"],
          ["🗒️ Assignment (printable)", "assignment"],
        ].forEach(function (pair) {
          activities.push({ text: pair[0], href: "/lessons/" + baseLessonId + "/" + pair[1] });
        });
      }
      // A lesson taught over more than one session sends a night of practice
      // home for each, keyed on its own `-part2` / `-part3` id. There is no
      // separate hub row for those sessions — the row already links
      // /lessons/<id>-part2/ as "Part 2 · Apply" — so each extra tile is looked
      // up explicitly and sits beside the first. Falls back through
      // baseLessonId the same way, so the group1/group2 twins inherit every
      // night rather than only the first. `-part3` exists for lesson 3-2 alone;
      // a lesson without one simply has no key here and adds no tile.
      ["-part2", "-part3"].forEach(function (suffix) {
        var extra =
          LESSON_FAMILY_HOMEWORK[lessonId + suffix] ||
          LESSON_FAMILY_HOMEWORK[baseLessonId + suffix];
        if (extra && extra !== familyHw && activities.indexOf(extra) === -1) {
          activities.push(extra);
        }
      });

      // Printables — paper game, color-by-number, word search, MCAP packet.
      var printables = LESSON_PRINTABLES[lessonId] || LESSON_PRINTABLES[baseLessonId];
      if (printables) {
        printables.forEach(function (p) {
          activities.push(p);
        });
      }

      // MSTAR practice worksheet — printable per-lesson rehearsal of the state
      // test's question formats (generated, see lesson-mstar-worksheets.js).
      var mstarWs = LESSON_MSTAR_WORKSHEETS[lessonId] || LESSON_MSTAR_WORKSHEETS[baseLessonId];
      if (mstarWs) {
        activities.push(mstarWs);
      }

      // Lesson-band game — the bespoke unit game whose band starts at
      // this lesson (see bandGamesByLesson scrape above). Flagship
      // twins inherit it like bonus/homework activities do.
      var bandGames = bandGamesByLesson[lessonId] || bandGamesByLesson[baseLessonId];
      if (bandGames) {
        bandGames.forEach(function (g) {
          activities.push(g);
        });
      }

      // Resolve projects
      var projects = LESSON_PROJECTS[lessonId] || LESSON_PROJECTS[baseLessonId];
      if (!projects || projects.length === 0) {
        // The unit card already records current ownership; path numbers are legacy.
        var culminatingResource = endOfUnitRes.concat(unitRes).find(function (resource) {
          return /\/projects\/(?:[?#].*)?$/.test(resource.href || "");
        });
        var culminatingHref = culminatingResource && culminatingResource.href;
        if (culminatingHref) {
          projects = [
            {
              text: "Unit Project",
              href: culminatingHref,
              isPlaceholder: true,
            },
          ];
        } else {
          projects = [];
        }
      }

      var dataSearchLower = dataSearch.toLowerCase();
      if (bonus) {
        dataSearchLower += " " + bonus.text.toLowerCase();
      }
      if (familyHw) {
        dataSearchLower += " " + familyHw.text.toLowerCase();
      }
      if (livingSchool) {
        livingSchool.forEach(function (g) {
          dataSearchLower += " " + g.text.toLowerCase() + " neft city";
        });
      }
      projects.forEach(function (proj) {
        dataSearchLower += " " + proj.text.toLowerCase();
      });
      if (printables) {
        printables.forEach(function (p) {
          dataSearchLower += " " + p.text.toLowerCase();
        });
      }
      if (mstarWs) {
        dataSearchLower += " " + mstarWs.text.toLowerCase() + " mstar";
      }

      lessonsData.push({
        id: uIdx + "-" + lIdx,
        lessonId: lessonId,
        title: head,
        displayTitle: displayTitle,
        titleHTML: headHTML,
        objective: obj,
        activities: activities,
        projects: projects,
        dataSearch: dataSearchLower,
      });
    });

    // Order lessons by lesson number, with Group 1 and Group 2 directly
    // below their base lesson. Flagship variants follow the guided groups.
    lessonsData.sort(function (a, b) {
      return lessonRank(a.lessonId) - lessonRank(b.lessonId);
    });

    // Append an "End-of-Unit" entry at the bottom of the lesson
    // dropdown. Selecting it surfaces the unit's culminating resources
    // (graphic novels, project, pre/post-tests) through the same phase
    // dropdowns + Launch flow used by lessons.
    if (endOfUnitRes.length) {
      lessonsData.push({
        id: uIdx + "-eou",
        lessonId: "",
        title: "End-of-Unit",
        titleHTML: "End-of-Unit",
        objective:
          "Culminating resources for " +
          unitNum +
          ": graphic novels, the unit project, and pre/post assessments.",
        activities: endOfUnitRes,
        projects: [],
        dataSearch:
          "end of unit " +
          unitNum.toLowerCase() +
          " " +
          endOfUnitRes
            .map(function (r) {
              return r.text.toLowerCase();
            })
            .join(" "),
        isEndOfUnit: true,
        unitInteger: unitInteger,
      });
    }

    unitsData.push({
      num: unitNum,
      name: unitName,
      blurb: unitBlurb,
      cluster: unitCluster,
      unitIndex: unitInteger,
      resources: unitRes,
      projectResources: endOfUnitRes.concat(unitRes).filter(function (resource) {
        return /\/projects\/(?:[?#].*)?$/.test(resource.href || "");
      }),
      lessons: lessonsData,
    });
  });

  // Expose the canonical scrape so additive cards (Pacing & Scope Map,
  // Close the Loop) can read units/lessons/standards without re-scraping
  // the static details.unit DOM, which this render consumes.
  window.NTHubUnits = unitsData;

  function syncHubUrl(unit, lessonId, actHref) {
    var params = new URLSearchParams(location.search);
    if (unit && unit.unitIndex) {
      params.set("u", String(unit.unitIndex));
    } else {
      params.delete("u");
    }
    if (lessonId) {
      params.set("l", lessonId);
    } else {
      params.delete("l");
    }
    if (actHref) {
      params.set("a", actHref);
    } else {
      params.delete("a");
    }
    var qs = params.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  function applyDeepLink() {
    var params = new URLSearchParams(location.search);
    var uNum = parseInt(params.get("u") || "", 10);
    var lessonId = params.get("l");
    var actHref = params.get("a");
    if (!uNum && !lessonId) return;

    var uIdx = -1;
    unitsData.forEach(function (u, i) {
      if (u.unitIndex === uNum) uIdx = i;
    });
    if (uIdx < 0) return;

    var cards = hub.querySelectorAll(".unit-card");
    var card = cards[uIdx];
    if (!card) return;

    var lessonSelect = /** @type {HTMLSelectElement} */ (card.querySelector(".lesson-select"));
    if (lessonSelect && lessonId) {
      var targetIdx = 0;
      unitsData[uIdx].lessons.forEach(function (l, i) {
        if (l.lessonId === lessonId) targetIdx = i;
      });
      lessonSelect.value = String(targetIdx);
      lessonSelect.dispatchEvent(new Event("change"));
    }

    if (actHref) {
      requestAnimationFrame(function () {
        var actSelects = card.querySelectorAll(".activity-select");
        var matched = false;
        Array.prototype.forEach.call(actSelects, function (actSelect) {
          if (matched) return;
          for (var i = 0; i < actSelect.options.length; i++) {
            if (actSelect.options[i].value === actHref) {
              actSelect.selectedIndex = i;
              actSelect.dispatchEvent(new Event("change"));
              matched = true;
              break;
            }
          }
        });
      });
    }

    // Land at the top of the page (the hero) rather than jumping the
    // deep-linked card into view. Briefly highlight the linked unit so
    // it's still easy to find as you scroll down.
    card.classList.add("is-linked");
    window.scrollTo({ top: 0 });
  }

  // 2. Create Mount Point
  var hub = document.getElementById("interactive-hub");
  if (!hub) {
    hub = document.createElement("div");
    hub.id = "interactive-hub";
    var firstUnit = document.querySelector("details.unit");
    if (firstUnit) {
      firstUnit.parentNode.insertBefore(hub, firstUnit);
    }
  }

  // 3. Render Normal Dashboard View (Dropdown Selector Form)
  function renderHub() {
    hub.innerHTML = "";
    noResults.classList.remove("show");

    var grid = document.createElement("div");
    grid.className = "units-grid";

    unitsData.forEach(function (u) {
      var card = document.createElement("div");
      card.className = "unit-card";

      // Header
      var header = document.createElement("div");
      header.className = "unit-card-header";
      header.innerHTML =
        '<div class="unit-card-title">' +
        '<span class="unit-card-num">' +
        u.num +
        "</span>" +
        '<h2 class="unit-card-name">' +
        u.name +
        "</h2>" +
        "</div>" +
        '<div class="unit-card-meta">' +
        '<span class="unit-card-blurb">' +
        u.blurb +
        "</span>" +
        (u.cluster
          ? '<span class="badge badge-cluster" style="margin-top:4px;">' + u.cluster + "</span>"
          : "") +
        "</div>";
      card.appendChild(header);

      // Unit-wide Resources + the unit-level Canvas (SCORM) package.
      // The unit package wraps the unit-cumulative review game — the
      // one graded page that spans the whole unit.
      var resRow = document.createElement("div");
      resRow.className = "unit-resources-row";
      u.resources.forEach(function (r) {
        var a = document.createElement("a");
        a.className = "unit-resource-btn";
        a.href = r.href;
        a.textContent = r.text;
        resRow.appendChild(a);
      });
      if (u.unitIndex) {
        var projectResource = u.projectResources[0];
        if (projectResource) {
          var projPath = projectResource.href;
          var openProjBtn = document.createElement("a");
          openProjBtn.className = "unit-resource-btn";
          openProjBtn.href = projPath;
          openProjBtn.innerHTML = "🚀 " + (u.num ? u.num + " Project" : "Unit Project");
          openProjBtn.style.background = "#1a6fb5";
          openProjBtn.style.color = "#ffffff";
          openProjBtn.style.fontWeight = "700";
          resRow.appendChild(openProjBtn);
        }

        resRow.appendChild(
          makeScormLink(
            "/math/games/practice-arcade/?unit=" + u.unitIndex,
            u.num + " Review Game",
            "🎓 Download Canvas SCORM",
            "unit-resource-btn scorm-dl",
          ),
        );
        // Unit project packet. This used to point at a static
        // /scorm-packages/neft-lesson-math-unit-N-projects.zip that was
        // never generated — all 10 buttons 404'd. Build it on demand from
        // the live unit projects page, the same path the review-game chip
        // above uses, so there is nothing to keep in sync.
        if (projectResource) {
          var zipBtn = makeScormLink(
            projPath,
            u.num + " Project",
            "📦 Unit Project — Canvas SCORM",
            "unit-resource-btn scorm-dl",
          );
          zipBtn.style.background = "#256b5b";
          zipBtn.style.color = "#ffffff";
          zipBtn.style.fontWeight = "700";
          resRow.appendChild(zipBtn);
        }
      }
      if (resRow.children.length > 0) {
        card.appendChild(resRow);
      }

      // Lesson Selector — picks which lesson in the unit.
      var selectorGroup = document.createElement("div");
      selectorGroup.className = "selector-group selector-group--lesson";

      var lessonField = document.createElement("div");
      lessonField.className = "selector-field";
      lessonField.innerHTML = '<span class="selector-label">Lesson</span>';

      var lessonWrapper = document.createElement("div");
      lessonWrapper.className = "select-wrapper";

      var lessonSelect = document.createElement("select");
      lessonSelect.className = "select-control lesson-select";
      lessonSelect.setAttribute("aria-label", "Choose a lesson");

      u.lessons.forEach(function (l, lIdx) {
        var opt = document.createElement("option");
        opt.value = lIdx;
        opt.textContent = l.displayTitle || l.title;
        lessonSelect.appendChild(opt);
      });
      lessonWrapper.appendChild(lessonSelect);
      lessonField.appendChild(lessonWrapper);
      selectorGroup.appendChild(lessonField);
      card.appendChild(selectorGroup);

      // Phase Selectors — one dropdown per phase of the selected lesson,
      // then its games and its graphic novels (see lessonPhaseIndex).
      var PHASE_LABELS = ["Pre-Lesson", "Lesson", "Post-Lesson", "Games", "Graphic Novels"];
      var phaseGroup = document.createElement("div");
      phaseGroup.className = "phase-selectors";
      var phaseSelects = [];
      PHASE_LABELS.forEach(function (label, pIdx) {
        var field = document.createElement("div");
        field.className = "selector-field";
        var lab = document.createElement("span");
        lab.className = "selector-label";
        lab.textContent = label;
        field.appendChild(lab);

        var wrap = document.createElement("div");
        wrap.className = "select-wrapper";
        var sel = document.createElement("select");
        sel.className = "select-control activity-select phase-select";
        sel.setAttribute("data-phase", String(pIdx));
        sel.setAttribute("aria-label", label + " activities");
        wrap.appendChild(sel);
        field.appendChild(wrap);
        phaseGroup.appendChild(field);
        phaseSelects.push(sel);
      });
      card.appendChild(phaseGroup);

      // Dynamic details block
      var infoBlock = document.createElement("div");
      infoBlock.className = "lesson-info";

      var objText = document.createElement("p");
      objText.className = "lesson-info-obj";
      infoBlock.appendChild(objText);

      var outline = document.createElement("div");
      outline.className = "lesson-outline";
      outline.innerHTML = '<span class="lesson-outline-title">Lesson resources</span>';
      var outlineList = document.createElement("ul");
      outlineList.className = "lesson-outline-list";
      outline.appendChild(outlineList);
      infoBlock.appendChild(outline);

      var launchBtn = document.createElement("a");
      launchBtn.className = "btn-launch";
      launchBtn.setAttribute("href", "/curriculum/");
      launchBtn.textContent = "Launch Activity";
      launchBtn.target = "_blank";
      infoBlock.appendChild(launchBtn);

      // One-click Canvas package for the selected lesson (End-of-Unit
      // rows package the unit-cumulative review game instead).
      var scormLessonBtn = document.createElement("a");
      scormLessonBtn.className = "scorm-lesson-btn";
      infoBlock.appendChild(scormLessonBtn);

      card.appendChild(infoBlock);

      // Update details depending on the selected lesson
      function updateCardState(fromUser) {
        var selectedLessonIdx = parseInt(lessonSelect.value) || 0;
        var lesson = u.lessons[selectedLessonIdx];
        if (!lesson) {
          infoBlock.style.display = "none";
          return;
        }
        infoBlock.style.display = "flex";

        // Update Objective
        objText.textContent = lesson.objective || "No objective specified.";
        objText.style.display = lesson.objective ? "" : "none";

        // Combine activities and projects
        var allActs = lesson.activities.concat(lesson.projects || []);

        // Universal review-game link. Added once, centrally, so it shows
        // in BOTH the visible outline list and the phase dropdowns.
        // End-of-Unit → unit-cumulative review (?unit=N, "Unit Review
        // Game"); a regular lesson → that lesson's arcade (?lesson=ID).
        // "Arcade" is the per-lesson name, so end-of-unit avoids it.
        var hasArcade = allActs.some(function (it) {
          return (it.href || "").indexOf("practice-arcade") > -1;
        });
        if (!hasArcade) {
          if (lesson.isEndOfUnit && lesson.unitInteger) {
            allActs.push({
              text: "Unit Review Game",
              href: "/math/games/practice-arcade/?unit=" + lesson.unitInteger,
            });
          } else if (lesson.lessonId) {
            allActs.push({
              text: "Practice Arcade Game",
              href: "/math/games/practice-arcade/?lesson=" + lesson.lessonId,
            });
          }
        }

        // Interactive Tools: every real lesson gets a standalone,
        // ungraded manipulatives page (?mode=tools). Added centrally so it
        // shows in the Lesson-phase dropdown AND the outline for all
        // lessons the hub renders (base, flagship, small-group, catch-up).
        // Catch-up reviews carry no lessonId, so fall back to their own
        // /lessons/<id>/ launch link (avoids widening lessonId, which would
        // also add arcade/SCORM entries those pages don't have).
        var toolsId = lesson.lessonId;
        if (!toolsId) {
          var launchHref = (lesson.activities || [])
            .map(function (a) {
              return a.href || "";
            })
            .find(function (h) {
              return /^\/lessons\/[\w-]+\/$/.test(h);
            });
          var toolsMatch = launchHref && launchHref.match(/^\/lessons\/([^/]+)\/$/);
          if (toolsMatch) toolsId = toolsMatch[1];
        }
        if (toolsId) {
          allActs.push({
            text: "Interactive Tools",
            href: "/lessons/" + toolsId + "/?mode=tools",
            phaseIndex: 1,
          });
        }

        // Graphic novels: a small group reads the same books as its lesson,
        // the illustrated library comes before the earlier novels, and a
        // book linked from two sources is listed once.
        var baseId = String(lesson.lessonId || "").replace(/-group[12]$/, "");
        var baseLesson = u.lessons.find(function (l) {
          return baseId && l.lessonId === baseId;
        });
        var shelf = (baseLesson ? baseLesson.activities : []).concat(allActs).filter(isNovel);
        var illustrated = function (act) {
          return act.href.indexOf("/graphic-novels/axiom-city/") === 0;
        };
        var novels = [];
        shelf
          .filter(illustrated)
          .concat(shelf)
          .forEach(function (act) {
            var listed = novels.some(function (n) {
              return n.href === act.href;
            });
            if (!listed) novels.push(act);
          });
        allActs = allActs
          .filter(function (act) {
            return !isNovel(act);
          })
          .concat(novels);

        // Sort each activity into its dropdown (see lessonPhaseIndex).
        var phaseBuckets = PHASE_LABELS.map(function () {
          return [];
        });
        allActs.forEach(function (act) {
          var isProject = (lesson.projects || []).indexOf(act) > -1;
          phaseBuckets[lessonPhaseIndex(act, isProject)].push(act);
        });

        // Populate the phase dropdowns. Each starts on a blank
        // placeholder so choosing ANY activity fires a change event and
        // opens it. Empty phases are disabled with a "— None —" label.
        phaseSelects.forEach(function (sel, pIdx) {
          var items = phaseBuckets[pIdx];

          sel.innerHTML = "";
          var placeholder = document.createElement("option");
          placeholder.value = "";
          placeholder.textContent = items.length ? "— Choose —" : "— None —";
          placeholder.selected = true;
          sel.appendChild(placeholder);
          sel.disabled = items.length === 0;
          items.forEach(function (act) {
            var opt = document.createElement("option");
            opt.value = act.href;
            // the field's own label already says "Graphic Novels"
            opt.textContent = isNovel(act)
              ? cleanLabel(act.text).replace(/^Graphic Novel:\s*/, "")
              : act.text;
            sel.appendChild(opt);
          });
        });

        // Update Outline list — grouped into labeled sections
        // (appearance/organization only; same items, no data changed).
        outlineList.innerHTML = "";
        buildGroupedOutline(outlineList, allActs, lesson.projects, lesson.title);

        // Lesson-level Canvas (SCORM) package: the lesson page itself,
        // or the unit review game for the End-of-Unit pseudo-lesson.
        var scormTarget = "";
        var scormTitle = "";
        if (lesson.lessonId) {
          scormTarget = lesson.lessonId;
          scormTitle = lesson.title;
        } else if (lesson.isEndOfUnit && lesson.unitInteger) {
          scormTarget = "/math/games/practice-arcade/?unit=" + lesson.unitInteger;
          scormTitle = u.num + " Review Game";
        }
        if (scormTarget) {
          scormLessonBtn.href = scormDownloadHref(scormTarget, scormTitle);
          scormLessonBtn.textContent = "Canvas package (SCORM)";
          scormLessonBtn.title = "Download “" + scormTitle + "” as a Canvas-ready SCORM package";
          scormLessonBtn.setAttribute("aria-label", scormLessonBtn.title);
          scormLessonBtn.style.display = "";
        } else {
          scormLessonBtn.style.display = "none";
        }

        // Launch from whichever phase dropdown changed. Selecting an
        // activity in one phase resets the other two to their
        // placeholders so the active choice is unambiguous.
        function launchFromSelect(sel) {
          var href = sel.value;
          if (!href) {
            launchBtn.style.display = "none";
            syncHubUrl(u, lesson.lessonId, "");
            return;
          }
          var selectedActText = sel.options[sel.selectedIndex].textContent;
          launchBtn.href = href;
          launchBtn.style.display = "";

          var cleanText = selectedActText;
          if (cleanText.indexOf("Lesson ") === 0 && cleanText.indexOf(":") > -1) {
            cleanText = cleanText.substring(cleanText.indexOf(":") + 1).trim();
          }
          if (cleanText.length > 28) {
            cleanText = cleanText.substring(0, 25) + "...";
          }

          launchBtn.textContent = "Launch: " + cleanText + " →";
          syncHubUrl(u, lesson.lessonId, href);
          var isMobile = window.matchMedia("(max-width: 640px)").matches;
          if (!isMobile) {
            showLaunchModal(selectedActText, href);
          }
        }

        phaseSelects.forEach(function (sel) {
          sel.onchange = function () {
            phaseSelects.forEach(function (other) {
              if (other !== sel) other.selectedIndex = 0;
            });
            launchFromSelect(sel);
          };
        });

        launchBtn.style.display = "none";
        if (fromUser) syncHubUrl(u, lesson.lessonId, "");
      }

      lessonSelect.onchange = function () {
        updateCardState(true);
      };
      updateCardState(false);

      grid.appendChild(card);
    });

    hub.appendChild(grid);
  }

  // 4. Render Search Results View (Lists items directly)
  function renderSearchResults(q) {
    hub.innerHTML = "";

    var panel = document.createElement("div");
    panel.className = "search-results-panel";

    var title = document.createElement("h2");
    title.style.fontSize = "18px";
    title.style.color = "var(--navy)";
    title.style.marginBottom = "12px";
    title.textContent = 'Search Results for "' + q + '"';
    panel.appendChild(title);

    var anyVisible = false;

    unitsData.forEach(function (u) {
      u.lessons.forEach(function (l) {
        if (l.dataSearch.indexOf(q) > -1) {
          anyVisible = true;
          var item = document.createElement("div");
          item.className = "search-result-item";

          var unitLabel = document.createElement("span");
          unitLabel.className = "search-result-unit";
          unitLabel.textContent = u.num + " · " + u.name;
          item.appendChild(unitLabel);

          var header = document.createElement("div");
          header.className = "search-result-header";
          header.textContent = l.displayTitle || l.title;
          item.appendChild(header);

          if (l.objective) {
            var obj = document.createElement("p");
            obj.className = "lesson-info-obj";
            obj.style.marginBottom = "12px";
            obj.textContent = l.objective;
            item.appendChild(obj);
          }

          var outlineList = document.createElement("ul");
          outlineList.className = "lesson-outline-list";

          var allActs = l.activities.concat(l.projects || []);
          buildGroupedOutline(outlineList, allActs, l.projects);
          item.appendChild(outlineList);

          panel.appendChild(item);
        }
      });
    });

    noResults.classList.toggle("show", !anyVisible);
    if (!anyVisible) {
      var noRes = document.createElement("p");
      noRes.style.color = "var(--muted)";
      noRes.style.fontSize = "15px";
      noRes.style.textAlign = "center";
      noRes.style.padding = "24px";
      noRes.textContent = "No matching lessons found.";
      panel.appendChild(noRes);
    } else {
      hub.appendChild(panel);
    }
  }

  // 5. Search input is wired by /assets/curriculum-enhancements.js, which calls
  // renderSearchResults()/renderHub() through the CurriculumHub handle below.
  // (A local handleSearch() lived here until the wiring moved out; it had been
  // unreachable ever since, and was only visible once this block stopped being
  // inline HTML that no linter could read.)

  window.CurriculumHub = {
    unitsData: unitsData,
    renderHub: renderHub,
    renderSearchResults: renderSearchResults,
    searchBox: box,
    hubEl: hub,
    noResultsEl: noResults,
  };

  // 6. Launch Modal Logic
  var modal = document.getElementById("launch-modal");
  var modalTitle = document.getElementById("modal-title-text");
  var modalLaunchLink = /** @type {HTMLAnchorElement} */ (
    document.getElementById("modal-launch-link")
  );
  var modalCloseBtn = document.getElementById("modal-close-btn");

  var modalKeyHandler = null;

  function showLaunchModal(title, href) {
    if (!modal || !modalTitle || !modalLaunchLink) return;
    modalTitle.textContent = title;
    modalLaunchLink.href = href;
    modal.style.display = "flex";
    modal.setAttribute("aria-hidden", "false");
    modal.offsetHeight;
    modal.classList.add("show");
    modalLaunchLink.focus();
    if (modalKeyHandler) {
      document.removeEventListener("keydown", modalKeyHandler);
    }
    modalKeyHandler = function (e) {
      if (e.key === "Escape") hideLaunchModal();
    };
    document.addEventListener("keydown", modalKeyHandler);
  }

  function hideLaunchModal() {
    if (!modal) return;
    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");
    if (modalKeyHandler) {
      document.removeEventListener("keydown", modalKeyHandler);
      modalKeyHandler = null;
    }
    setTimeout(function () {
      if (!modal.classList.contains("show")) {
        modal.style.display = "none";
      }
    }, 300);
  }

  if (modalCloseBtn) {
    modalCloseBtn.onclick = hideLaunchModal;
  }
  if (modal) {
    modal.onclick = function (e) {
      if (e.target === modal) {
        hideLaunchModal();
      }
    };
  }
  if (modalLaunchLink) {
    modalLaunchLink.onclick = function () {
      setTimeout(hideLaunchModal, 200);
    };
  }

  // Always open at the top of the page, even when a deep link (?u=&l=)
  // is present and even if the browser would restore a prior scroll.
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }

  // Initial Hub Render
  renderHub();
  applyDeepLink();
  window.scrollTo(0, 0);
})();
