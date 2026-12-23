// The tape diagram and double number line, drawn as SVG.

// ---------------------------------------------------------------------------
// Dynamic SVG Tape Diagram Generator
// ---------------------------------------------------------------------------
export function renderTapeDiagram(recipeA, recipeB, currentA, currentB, targetA, targetB) {
  const multA = recipeA > 0 ? currentA / recipeA : 0;
  const multB = recipeB > 0 ? currentB / recipeB : 0;
  const isEquivalent = (multA === multB && Number.isInteger(multA) && multA > 0);

  let html = `
    <svg width="100%" height="150" viewBox="0 0 280 150" style="display: block; margin: 0 auto;">
      <!-- Strawberries Bar -->
      <text x="10" y="22" fill="#e0556b" font-weight="800" font-size="11" font-family="system-ui">🍓 Strawberries (${currentA} / ${targetA})</text>
  `;

  const maxBoxes = Math.max(recipeA, recipeB, 1);
  const boxWidth = 260 / maxBoxes;
  const startX = 10;

  for (let i = 0; i < recipeA; i++) {
    const x = startX + i * boxWidth;
    const val = Number.isInteger(multA) ? multA : multA.toFixed(1);
    const boxColor = isEquivalent ? "rgba(224, 85, 107, 0.9)" : (multA > 0 ? "rgba(182, 78, 47, 0.9)" : "rgba(255, 255, 255, 0.1)");
    html += `
      <rect x="${x}" y="30" width="${boxWidth - 4}" height="28" rx="5" fill="${boxColor}" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
      <text x="${x + (boxWidth - 4)/2}" y="48" fill="white" font-weight="bold" font-size="11" font-family="system-ui" text-anchor="middle">${currentA > 0 ? val : ""}</text>
    `;
  }

  // Bananas Bar
  html += `
      <text x="10" y="87" fill="#f2c15b" font-weight="800" font-size="11" font-family="system-ui">🍌 Bananas (${currentB} / ${targetB})</text>
  `;
  for (let i = 0; i < recipeB; i++) {
    const x = startX + i * boxWidth;
    const val = Number.isInteger(multB) ? multB : multB.toFixed(1);
    const boxColor = isEquivalent ? "rgba(242, 193, 91, 0.9)" : (multB > 0 ? "rgba(182, 78, 47, 0.9)" : "rgba(255, 255, 255, 0.1)");
    const textColor = isEquivalent ? "#12355b" : "white";
    html += `
      <rect x="${x}" y="95" width="${boxWidth - 4}" height="28" rx="5" fill="${boxColor}" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
      <text x="${x + (boxWidth - 4)/2}" y="113" fill="${textColor}" font-weight="bold" font-size="11" font-family="system-ui" text-anchor="middle">${currentB > 0 ? val : ""}</text>
    `;
  }

  html += `</svg>`;
  return { html, isEquivalent };
}

// ---------------------------------------------------------------------------
// Dynamic SVG Double Number Line Generator
// ---------------------------------------------------------------------------
// Until `solved`, only the pair given in the order (and zero) is labeled.
export function renderDoubleNumberLine({ total, count, unit }, currentGuess, solved) {
  const money = unit === "$";
  const unitRate = total / count;
  const maxSmoothies = Math.max(5, count + 1);
  const stepX = 240 / maxSmoothies;

  let html = `
    <svg width="100%" height="150" viewBox="0 0 280 150" style="display: block; margin: 0 auto;">
      <!-- Top Line: Cost -->
      <text x="10" y="20" fill="#2ecc71" font-weight="800" font-size="11" font-family="system-ui">${money ? "Cost ($)" : "Scoops"}</text>
      <line x1="20" y1="42" x2="260" y2="42" stroke="white" stroke-width="2"/>
      
      <!-- Bottom Line: Smoothies -->
      <text x="10" y="112" fill="#f2c15b" font-weight="800" font-size="11" font-family="system-ui">${money ? "Smoothies" : "Servings"}</text>
      <line x1="20" y1="88" x2="260" y2="88" stroke="white" stroke-width="2"/>
  `;

  for (let i = 0; i <= maxSmoothies; i++) {
    const x = 20 + i * stepX;
    const known = solved || i === 0 || i === count;
    const value = known ? `${money ? "$" : ""}${i * unitRate}` : i === 1 ? "?" : "";

    // Ticks
    html += `
      <line x1="${x}" y1="37" x2="${x}" y2="47" stroke="white" stroke-width="1.5"/>
      <line x1="${x}" y1="83" x2="${x}" y2="93" stroke="white" stroke-width="1.5"/>
      
      <!-- Cost Labels -->
      <text x="${x}" y="30" fill="#58d68d" font-size="9" font-family="system-ui" text-anchor="middle">${value}</text>
      <!-- Smoothie Labels -->
      <text x="${x}" y="105" fill="#f2c15b" font-size="9" font-family="system-ui" text-anchor="middle">${i}</text>
    `;

    // Highlight connection at count
    if (i === count) {
      html += `
        <line x1="${x}" y1="42" x2="${x}" y2="88" stroke="rgba(255, 213, 107, 0.4)" stroke-dasharray="3,3" stroke-width="1.5"/>
      `;
    }

    // Show current guess highlighter at 1 smoothie
    if (i === 1) {
      const guessX = 20 + 1 * stepX;
      html += `
        <circle cx="${guessX}" cy="42" r="4.5" fill="#e0556b" stroke="white" stroke-width="1"/>
        <circle cx="${guessX}" cy="88" r="4.5" fill="#e0556b" stroke="white" stroke-width="1"/>
        <line x1="${guessX}" y1="42" x2="${guessX}" y2="88" stroke="#e0556b" stroke-width="1.5"/>
        <rect x="${guessX - 20}" y="52" width="40" height="20" rx="4" fill="#e0556b" opacity="0.9"/>
        <text x="${guessX}" y="65" fill="white" font-weight="bold" font-size="9" font-family="system-ui" text-anchor="middle">${money ? "$" : ""}${currentGuess}</text>
      `;
    }
  }

  html += `</svg>`;
  return html;
}
