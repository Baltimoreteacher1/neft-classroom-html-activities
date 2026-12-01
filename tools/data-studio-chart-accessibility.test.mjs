import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const helper = readFileSync(
  new URL("../math/statistics/data-studio/chart-accessibility.js", import.meta.url),
  "utf8",
);
const context = { window: {} };
runInNewContext(helper, context);
const tableModel = context.window.DataStudioChartAccessibility.tableModel;
const local = (value) => JSON.parse(JSON.stringify(value));

assert.deepEqual(
  local(
    tableModel({
      data: {
        labels: ["0–49", "50–59"],
        datasets: [
          { label: "Records", data: [2, 5] },
          { label: "Comparison", data: [1] },
        ],
      },
    }),
  ),
  {
    headers: ["Category", "Records", "Comparison"],
    rows: [
      ["0–49", 2, 1],
      ["50–59", 5, "—"],
    ],
  },
  "categorical chart series become a complete table with an explicit blank value",
);

assert.deepEqual(
  local(
    tableModel(
      {
        data: {
          datasets: [
            {
              label: "Age vs Score",
              data: [
                { x: 10, y: 82 },
                { x: 11, y: 91 },
              ],
            },
          ],
        },
        options: { scales: { x: { title: { text: "Age" } }, y: { title: { text: "Score" } } } },
      },
      "en",
    ),
  ),
  {
    headers: ["Point", "Series", "Age", "Score"],
    rows: [
      ["Point 1", "Age vs Score", 10, 82],
      ["Point 2", "Age vs Score", 11, 91],
    ],
  },
  "scatter points expose their x and y coordinates as named columns",
);

assert.deepEqual(
  local(tableModel({ data: { labels: ["Lectura"], datasets: [{ data: [4] }] } }, "es")),
  { headers: ["Categoría", "Serie 1"], rows: [["Lectura", 4]] },
  "Spanish chart tables use Spanish structural labels",
);

const notice = readFileSync(
  new URL("../math/statistics/data-studio/vendor/LICENSE-chartjs-4.4.1.txt", import.meta.url),
  "utf8",
);
assert.match(notice, /Chart\.js 4\.4\.1/);
assert.match(notice, /Copyright \(c\) 2014-2022 Chart\.js Contributors/);
assert.match(notice, /Permission is hereby granted, free of charge/);

console.log("data-studio-chart-accessibility: 4 checks passed");
