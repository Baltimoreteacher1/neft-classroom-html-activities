// Ways a Zero Point answer could leak into a hint. Short whole numbers are matched with their context, because a hint
// may name an axis or count sides without giving the answer away.
import { text } from "../../curriculum/unit-7-museum/src/i18n/i18n.mjs";
import { formatPt, formatQ } from "../../curriculum/unit-7-museum/src/math/rational.mjs";

export function answerKeyText(item) {
  if (item.type === "pair" || item.type === "plot") return [formatPt(item.answer)];
  if (item.type === "number" || item.type === "place")
    return [
      ` ${formatQ(item.answer)}.`,
      `is ${formatQ(item.answer)} `,
      `= ${formatQ(item.answer)}`,
    ];
  if (item.type === "choice") {
    const right = text(item.options.find((o) => o.id === item.answer).text, "en");
    return right.length > 3 ? [right] : [];
  }
  return [];
}
