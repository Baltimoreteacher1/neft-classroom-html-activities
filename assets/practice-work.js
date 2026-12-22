/* ==========================================================================
 * practice-work.js — Interactive client layer for small-group practice sets
 *
 * Turns generated static practice pages into interactive, autosaving,
 * multimodal digital practice sets without altering printed geometry.
 *
 * Excludes Unit 1 and Unit 10 per instructional design directives.
 * ========================================================================== */

(() => {
  "use strict";

  // Only run on student practice sets with .sp-page
  if (
    document.documentElement.dataset.supportAudience === "teacher" ||
    !document.querySelector(".sp-page") ||
    document.querySelector("[data-practice-work-mounted]")
  ) {
    return;
  }

  // Strict exclusion of Unit 1 and Unit 10 per user requirement
  const lessonId = document.documentElement.getAttribute("data-ewl-supports-lesson") || "";
  const unitMatch = lessonId.match(/^(\d+)-/);
  if (unitMatch) {
    const unitNum = parseInt(unitMatch[1], 10);
    if (unitNum === 1 || unitNum === 10) {
      return; // Leave Unit 1 and Unit 10 completely untouched
    }
  }

  document.documentElement.setAttribute("data-practice-work-mounted", "true");

  const STORAGE_KEY = `ewl_practice_${lessonId || "anon"}`;
  let store = { answers: {}, choices: {}, ratings: {}, cloze: {}, sort: {}, canvas: null, part: 0 };

  function getSaveStatus() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) store = { ...store, ...JSON.parse(raw) };
      const probe = STORAGE_KEY + "_check";
      localStorage.setItem(probe, "1");
      localStorage.removeItem(probe);
      return raw ? "Saved work restored" : "Work saves on this device";
    } catch (_e) {
      return "Saving is off on this device";
    }
  }
  const initialSaveStatus = getSaveStatus();

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      updateStatus(wasComplete ? "All answered · saved on this device" : "Saved on this device");
    } catch (_e) {
      updateStatus("Could not save on this device");
    }
    updateProgress();
  }

  function updateStatus(text) {
    const el = document.getElementById("sp-save-indicator");
    if (el && el.textContent !== text) el.textContent = text;
  }

  function handleReset() {
    if (window.confirm("Are you sure you want to clear your saved answers on this sheet?")) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_e) {}
      window.location.reload();
    }
  }

  /* ---- 1. Top Classroom Toolbar ---- */
  function mountToolbar() {
    const existing = document.querySelector(".sp-work-toolbar");
    if (existing) {
      const printBtn = existing.querySelector(".sp-tool-btn--accent");
      if (printBtn) printBtn.textContent = "Print my work";
      const scratchBtn = existing.querySelector("#sp-scratchpad-btn");
      if (scratchBtn) {
        scratchBtn.textContent = "Scratchpad";
        configureScratchpadButton(scratchBtn);
      }
      const toolsBtn = existing.querySelector("#sp-tools-btn");
      if (toolsBtn) configureReferenceButton(toolsBtn);
      const resetBtn = existing.querySelector("#sp-reset-btn");
      if (resetBtn) {
        resetBtn.textContent = "Reset";
        resetBtn.onclick = handleReset;
      }
      // The printed toolbar carries a "✏️ Interactive Practice Lab ·" title; the progress meter takes its place.
      const title = existing.querySelector(".sp-toolbar-title");
      const indicator = title?.querySelector("#sp-save-indicator");
      if (title && indicator) title.replaceChildren(indicator);
      mountProgress(title);
      return;
    }

    const firstPage = document.querySelector(".sp-page");
    if (!firstPage) return;

    const toolbar = document.createElement("aside");
    toolbar.className = "sp-work-toolbar";
    toolbar.setAttribute("aria-label", "Practice sheet tools");

    const left = document.createElement("div");
    left.className = "sp-toolbar-title";
    left.innerHTML = `<span id="sp-save-indicator" class="sp-save-status">Saved locally</span>`;

    const actions = document.createElement("div");
    actions.className = "sp-toolbar-actions";

    // Print Completed Work button
    const printBtn = document.createElement("button");
    printBtn.type = "button";
    printBtn.className = "sp-tool-btn sp-tool-btn--accent";
    printBtn.textContent = "Print my work";
    printBtn.title = "Print sheet with your typed answers included";
    printBtn.addEventListener("click", () => window.print());

    // Scratchpad button
    const scratchBtn = document.createElement("button");
    scratchBtn.type = "button";
    scratchBtn.className = "sp-tool-btn";
    scratchBtn.id = "sp-scratchpad-btn";
    scratchBtn.textContent = "Scratchpad";
    configureScratchpadButton(scratchBtn);

    // Math Reference Tools button
    const toolsBtn = document.createElement("button");
    toolsBtn.type = "button";
    toolsBtn.className = "sp-tool-btn";
    toolsBtn.id = "sp-tools-btn";
    configureReferenceButton(toolsBtn);

    // Reset button
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "sp-tool-btn";
    resetBtn.id = "sp-reset-btn";
    resetBtn.textContent = "Reset";
    resetBtn.title = "Clear saved work and start fresh";
    resetBtn.addEventListener("click", handleReset);

    actions.append(printBtn, scratchBtn, toolsBtn, resetBtn);
    toolbar.append(left, actions);
    firstPage.parentNode.insertBefore(toolbar, firstPage);
    mountProgress(left);
  }

  /* ---- 1b. Progress: problems with an answer, and a jump to the next open one ---- */
  // A problem counts as answered when every part of it has something in it (a choice and its explanation).
  // This is completion, never correctness: the sheet has no answer key on screen.
  let progressBtn = null;
  let wasComplete = null;

  function openParts(task) {
    const parts = [];
    const group = task.querySelector(".sp-opts");
    if (group && !group.querySelector(".sp-choice-input:checked")) {
      parts.push(group.querySelector(".sp-choice-input"));
    }
    task.querySelectorAll("textarea.sp-digital-input").forEach((field) => {
      if (!field.value.trim()) parts.push(field);
    });
    return parts.filter(Boolean);
  }

  function answerableTasks() {
    return Array.from(document.querySelectorAll(".sp-task")).filter((task) =>
      task.querySelector(".sp-opts .sp-choice-input, textarea.sp-digital-input"),
    );
  }

  function mountProgress(host) {
    if (!host || progressBtn) return;
    progressBtn = document.createElement("button");
    progressBtn.type = "button";
    progressBtn.className = "sp-progress";
    progressBtn.innerHTML =
      '<span class="sp-progress-ring" aria-hidden="true"></span><span class="sp-progress-text"></span> <span class="sp-progress-next"></span>';
    progressBtn.addEventListener("click", goToNextOpen);
    host.prepend(progressBtn);
  }

  function updateProgress() {
    if (!progressBtn) return;
    const tasks = answerableTasks();
    let done = 0;
    for (const task of tasks) {
      const answered = openParts(task).length === 0;
      task.classList.toggle("is-answered", answered);
      if (answered) done++;
    }
    const total = tasks.length;
    updatePartCounts(tasks);
    progressBtn.hidden = total === 0;
    const complete = total > 0 && done === total;
    const hasCheck = Boolean(document.querySelector(".sp-check table"));
    progressBtn.style.setProperty("--sp-progress", String(total ? done / total : 0));
    progressBtn.classList.toggle("is-complete", complete);
    progressBtn.querySelector(".sp-progress-text").textContent = complete
      ? `All ${total} done`
      : `${done} of ${total} answered`;
    progressBtn.querySelector(".sp-progress-next").textContent = complete
      ? hasCheck
        ? "Rate yourself"
        : ""
      : "Next";
    // The visible words are the button's name ("3 of 9 answered Next"); the title adds where it goes.
    progressBtn.title = complete
      ? hasCheck
        ? "Go to the self-check"
        : ""
      : "Go to the next problem without an answer";
    progressBtn.disabled = complete && !hasCheck;
    // Say it once when the last problem gets an answer, not on every keystroke after.
    if (complete && wasComplete === false) updateStatus("Every problem has an answer. Nice work!");
    wasComplete = complete;
  }

  function goToNextOpen() {
    const behavior = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
    const task = answerableTasks().find((candidate) => openParts(candidate).length > 0);
    const target = task || document.querySelector(".sp-check");
    if (!target) return;
    selectPart(partOf(target));
    target.scrollIntoView({ block: "start", behavior });
    const control = task ? openParts(task)[0] : target.querySelector(".sp-rating-check-btn");
    control?.focus({ preventScroll: true });
  }

  /* ---- 1c. The sheet's Parts as tabs: one Part on screen at a time; print still shows all four ---- */
  let partTabs = [];
  let partPages = [];

  function partOf(el) {
    const index = partPages.findIndex((page) => page.contains(el));
    return index < 0 ? 0 : index;
  }

  function updatePartCounts(tasks) {
    partTabs.forEach((tab, index) => {
      const mine = tasks.filter((task) => partPages[index].contains(task));
      const done = mine.filter((task) => task.classList.contains("is-answered")).length;
      tab.querySelector(".sp-part-count").textContent = mine.length
        ? done === mine.length
          ? "✓ done"
          : `${done} of ${mine.length}`
        : "";
      tab.classList.toggle("is-done", mine.length > 0 && done === mine.length);
    });
  }

  function selectPart(index, { focus = false, remember = false } = {}) {
    if (!partTabs.length) return;
    const next = Math.max(0, Math.min(partTabs.length - 1, index));
    partTabs.forEach((tab, i) => {
      const on = i === next;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      partPages[i].classList.toggle("is-part-hidden", !on);
    });
    if (focus) partTabs[next].focus();
    if (remember && store.part !== next) {
      store.part = next;
      saveStore();
    }
  }

  function setupPartTabs() {
    partPages = Array.from(document.querySelectorAll(".sp-page"));
    if (partPages.length < 2) {
      partPages = [];
      return;
    }
    const list = document.createElement("div");
    list.className = "sp-part-tabs";
    list.setAttribute("role", "tablist");
    list.setAttribute("aria-label", "Parts of this practice set");
    partPages.forEach((page, i) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.id = `sp-part-tab-${i + 1}`;
      tab.className = "sp-part-tab";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", `sp-part-${i + 1}`);
      tab.innerHTML = `<span class="sp-part-name">Part ${i + 1}</span> <span class="sp-part-count"></span>`;
      tab.addEventListener("click", () => selectPart(i, { remember: true }));
      tab.addEventListener("keydown", (event) => {
        const last = partTabs.length - 1;
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: last }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        selectPart(to > last ? 0 : to < 0 ? last : to, { focus: true, remember: true });
      });
      partTabs.push(tab);
      list.append(tab);
      page.id = `sp-part-${i + 1}`;
      page.setAttribute("role", "tabpanel");
      page.setAttribute("aria-labelledby", tab.id);
      if (i < partPages.length - 1) {
        const more = document.createElement("button");
        more.type = "button";
        more.className = "sp-tool-btn sp-tool-btn--accent sp-next-part";
        more.textContent = `Next: Part ${i + 2}`;
        more.addEventListener("click", () => {
          selectPart(i + 1, { focus: false, remember: true });
          list.scrollIntoView({ block: "start" });
        });
        page.append(more);
      }
    });
    partPages[0].parentNode.insertBefore(list, partPages[0]);
    selectPart(Number.isInteger(store.part) ? store.part : 0);
  }

  /* ---- 2. Audio Read-Aloud (Text-to-Speech) ---- */
  function promptText(el) {
    const source = el.cloneNode(true);
    source.querySelectorAll("button, .sp-tag").forEach((node) => node.remove());
    return source.textContent.trim();
  }

  let speaking = null;
  function speakText(text, btn) {
    if (!("speechSynthesis" in window)) return;
    const previous = speaking;
    window.speechSynthesis.cancel();
    previous?.setAttribute("aria-pressed", "false");
    previous?.classList.remove("is-speaking");
    speaking = null;
    if (previous === btn) return;
    const clean = text.replace(/___+/g, "blank").trim();
    if (!clean) return;

    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "en-US";
    utter.rate = 0.92;
    const finished = () => {
      if (speaking !== btn) return;
      btn.setAttribute("aria-pressed", "false");
      btn.classList.remove("is-speaking");
      speaking = null;
    };
    utter.onend = finished;
    utter.onerror = finished;
    speaking = btn;
    btn.setAttribute("aria-pressed", "true");
    btn.classList.add("is-speaking");
    window.speechSynthesis.speak(utter);
  }

  function configureReadButton(btn, text, label) {
    btn.setAttribute("aria-label", label);
    btn.setAttribute("aria-pressed", "false");
    btn.hidden = !("speechSynthesis" in window);
    btn.onclick = () => speakText(text, btn);
  }

  /* ---- 3. Interactive Multiple Choice Options ---- */
  function setupMultipleChoice() {
    document.querySelectorAll(".sp-opts").forEach((list, listIndex) => {
      const task = list.closest(".sp-task");
      const number = task?.querySelector(".sp-num")?.textContent.trim() || listIndex + 1;
      list.setAttribute("role", "radiogroup");
      list.setAttribute("aria-label", `Answer to problem ${number}`);

      const opts = list.querySelectorAll(".sp-opt");
      opts.forEach((opt, optIndex) => {
        opt.removeAttribute("tabindex");
        opt.setAttribute("role", "presentation");
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = "radio";
        input.className = "sp-choice-input";
        input.name = `sp-choice-${listIndex}`;
        input.value = String(optIndex);
        input.checked = store.choices[listIndex] === optIndex;
        label.className = "sp-choice-label";
        label.append(input, ...opt.childNodes);
        opt.append(label);
        opt.classList.toggle("is-selected", input.checked);

        input.addEventListener("change", () => {
          if (!input.checked) return;
          opts.forEach((option) => option.classList.toggle("is-selected", option === opt));
          store.choices[listIndex] = optIndex;
          saveStore();
        });
      });
    });
  }

  /* ---- 4. Interactive Written Reasoning Fields ---- */
  function setupWrittenInputs() {
    const lineBlocks = document.querySelectorAll(".sp-lines");
    lineBlocks.forEach((lines, index) => {
      let wrap = lines.previousElementSibling;
      let textarea =
        wrap && wrap.classList && wrap.classList.contains("sp-digital-input-wrap")
          ? wrap.querySelector(".sp-digital-input")
          : null;

      if (!textarea) {
        wrap = document.createElement("div");
        wrap.className = "sp-digital-input-wrap";
        textarea = document.createElement("textarea");
        textarea.className = "sp-digital-input";
        textarea.rows = 2;
        textarea.placeholder = "Type your explanation or thinking here...";
        wrap.appendChild(textarea);
        lines.parentNode.insertBefore(wrap, lines);
      }

      const number = lines.closest(".sp-task")?.querySelector(".sp-num")?.textContent.trim();
      textarea.setAttribute(
        "aria-label",
        number ? `Explain your thinking for problem ${number}` : "One question to ask your group",
      );
      useFrameAsPlaceholder(textarea);
      textarea.value = store.answers[index] || "";
      textarea.addEventListener("input", () => {
        store.answers[index] = textarea.value;
        saveStore();
      });
    });

    // Also support "Show your work" boxes
    const workBoxes = document.querySelectorAll(".sp-work");
    workBoxes.forEach((box, index) => {
      const boxKey = `work_${index}`;
      let textarea = box.querySelector(".sp-digital-input");

      if (!textarea) {
        const wrap = document.createElement("div");
        wrap.className = "sp-digital-input-wrap";
        textarea = document.createElement("textarea");
        textarea.className = "sp-digital-input";
        textarea.rows = 3;
        textarea.placeholder =
          "Write your calculation steps or reasoning here (or use Scratchpad)...";
        wrap.appendChild(textarea);
        box.appendChild(wrap);
      }

      const number = box.closest(".sp-task")?.querySelector(".sp-num")?.textContent.trim();
      textarea.setAttribute(
        "aria-label",
        number ? `Show your work for problem ${number}` : "Show your work",
      );
      useFrameAsPlaceholder(textarea);
      textarea.value = store.answers[boxKey] || "";
      textarea.addEventListener("input", () => {
        store.answers[boxKey] = textarea.value;
        saveStore();
      });
    });
  }

  function useFrameAsPlaceholder(textarea) {
    const frame = textarea.closest(".sp-body")?.querySelector(".sp-frame")?.textContent.trim();
    if (frame) textarea.placeholder = `Start with: ${frame}`;
  }

  /* ---- 5. Type missing words and sort using the sheet’s own categories ---- */
  function setupCloze() {
    let index = 0;
    document.querySelectorAll(".sp-cloze > li").forEach((row) => {
      const sentence = row.textContent.trim();
      // A phrase like "unit rate" can span the printed "__ __" blanks.
      const blanks = /_{3,}(?:[ \t]+_{3,})*/g;
      const fragment = document.createDocumentFragment();
      let last = 0;
      for (const match of sentence.matchAll(blanks)) {
        const key = index++;
        const input = document.createElement("input");
        const print = document.createElement("span");
        input.type = "text";
        input.className = "sp-cloze-input";
        input.setAttribute("aria-label", `Blank ${key + 1}. ${sentence.replace(blanks, "blank")}`);
        input.value = store.cloze[key] || "";
        print.className = "sp-cloze-print";
        const fill = () => {
          print.textContent = input.value || match[0];
        };
        fill();
        input.addEventListener("input", () => {
          store.cloze[key] = input.value;
          fill();
          saveStore();
        });
        fragment.append(sentence.slice(last, match.index), input, print);
        last = match.index + match[0].length;
      }
      if (!last) return;
      fragment.append(sentence.slice(last));
      row.replaceChildren(fragment);
    });
  }

  /* ---- 5b. Guided steps: try the step first, then tap to see its answer (paper still prints it) ---- */
  // Each step ends with its answer in parentheses: "Find the IQR. (87 − 74 = 13)".
  function splitStepAnswer(text) {
    const line = text.trim();
    if (!line.endsWith(")")) return null;
    let depth = 0;
    for (let i = line.length - 1; i >= 0; i--) {
      if (line[i] === ")") depth++;
      else if (line[i] === "(" && --depth === 0) {
        const ask = line.slice(0, i).trim();
        return ask ? { ask, answer: line.slice(i + 1, -1).trim() } : null;
      }
    }
    return null;
  }

  function setupGuidedSteps() {
    document.querySelectorAll(".sp-westart li").forEach((step, index) => {
      const parts = splitStepAnswer(step.textContent);
      if (!parts) return;
      const answer = document.createElement("span");
      answer.className = "sp-step-answer";
      answer.id = `sp-step-answer-${index + 1}`;
      answer.textContent = `(${parts.answer})`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sp-step-btn";
      btn.setAttribute("aria-controls", answer.id);
      const show = (open) => {
        answer.classList.toggle("is-open", open);
        btn.textContent = open ? "Hide" : "Check this step";
        btn.setAttribute("aria-expanded", String(open));
        btn.setAttribute("aria-label", `${btn.textContent}: ${parts.ask}`);
      };
      show(false);
      btn.addEventListener("click", () => show(!answer.classList.contains("is-open")));
      step.replaceChildren(`${parts.ask} `, btn, " ", answer);
    });
  }

  /* ---- 5c. Word bank: tap a word to put it in the blank you are on, or the next empty one ---- */
  function setupWordBank() {
    const bank = document.querySelector(".sp-bank .sp-bankwords");
    const blanks = Array.from(document.querySelectorAll(".sp-cloze-input"));
    if (!bank || !blanks.length) return;
    const said = document.createElement("p");
    said.className = "sp-sr-only";
    said.setAttribute("role", "status");
    bank.after(said);

    let current = null;
    const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
    const chips = Array.from(bank.querySelectorAll(".sp-word"), (chip) => {
      const label = chip.cloneNode(true);
      label.querySelector(".sp-word-es")?.remove();
      const word = label.textContent.trim();
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sp-word sp-word-btn";
      btn.append(...chip.childNodes);
      btn.addEventListener("click", () => {
        const blank = current || blanks.find((input) => !input.value.trim());
        if (!blank) {
          said.textContent = "Every blank is full. Pick a blank to change it.";
          return;
        }
        blank.value = word;
        blank.dispatchEvent(new Event("input", { bubbles: true }));
        said.textContent = `${word} is in blank ${blanks.indexOf(blank) + 1}.`;
        current = null;
        mark();
      });
      chip.replaceWith(btn);
      return { btn, word };
    });
    function mark() {
      const target = current || blanks.find((input) => !input.value.trim());
      for (const input of blanks) input.classList.toggle("is-next", input === target);
      for (const { btn, word } of chips) {
        btn.classList.toggle(
          "is-used",
          blanks.some((input) => same(input.value, word)),
        );
      }
    }
    for (const input of blanks) {
      input.addEventListener("focus", () => {
        current = input;
        mark();
      });
      input.addEventListener("input", mark);
    }
    const note = document.querySelector(".sp-cloze")?.previousElementSibling;
    if (note?.classList.contains("sp-sec-note")) {
      const tip = document.createElement("p");
      tip.className = "sp-sec-note sp-screen-note";
      tip.textContent = "Tap a word in the bank to put it in a blank, or type it.";
      note.classList.add("sp-print-note");
      note.after(tip);
    }
    mark();
  }

  function setupSorting() {
    document.querySelectorAll(".sp-sort").forEach((list) => {
      const legend = list.previousElementSibling;
      if (!legend?.classList.contains("sp-bankwords")) return;
      const categories = Array.from(legend.querySelectorAll(".sp-word"), (chip) => ({
        letter: chip.querySelector("b")?.textContent.trim(),
        title: chip.textContent.trim(),
      })).filter(({ letter }) => letter);
      if (categories.length < 2) return;

      const note = legend.previousElementSibling;
      const heading = note?.previousElementSibling;
      if (heading?.classList.contains("sp-sec-h") && note.classList.contains("sp-sec-note")) {
        const screenHeading = document.createElement("h2");
        screenHeading.className = "sp-sec-h sp-sort-heading";
        screenHeading.textContent = "Sort it again";
        heading.before(screenHeading);
        heading.classList.add("sp-sort-print-directions");
        note.classList.add("sp-sort-print-directions");
      }
      list.querySelectorAll("li").forEach((row, index) => {
        const blank = row.querySelector(".sp-blank");
        if (!blank) return;
        const group = document.createElement("div");
        group.className = "sp-sort-group";
        group.setAttribute("role", "radiogroup");
        group.setAttribute("aria-label", `Choose a group for: ${row.textContent.trim()}`);
        blank.textContent = store.sort[index] || "";
        for (const { letter, title } of categories) {
          const label = document.createElement("label");
          label.className = "sp-sort-choice";
          const input = document.createElement("input");
          input.type = "radio";
          input.name = `sp-sort-${index}`;
          input.value = letter;
          input.checked = store.sort[index] === letter;
          input.addEventListener("change", () => {
            store.sort[index] = letter;
            blank.textContent = letter;
            saveStore();
          });
          const name = document.createElement("span");
          name.textContent = title.replace(/^\S+\s+—\s+/, "");
          label.append(input, name);
          group.append(label);
        }
        row.append(group);
      });
      list.classList.add("sp-sort-enhanced");
    });
  }

  /* ---- 6. Interactive Part 4 Self-Assessment Table ---- */
  function setupSelfCheckTable() {
    const table = document.querySelector(".sp-check table");
    if (!table) return;

    const columns = Array.from(table.querySelectorAll("thead th")).slice(1);
    const rows = table.querySelectorAll("tbody tr");
    rows.forEach((row, rowIndex) => {
      const cells = Array.from(row.querySelectorAll("td")).slice(1); // Not yet, Getting there, Got it
      const savedRating = store.ratings[rowIndex];

      cells.forEach((cell, cellIndex) => {
        const ratingVal = cellIndex + 1; // 1, 2, or 3
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sp-rating-check-btn";
        const skill = row.cells[0].textContent.trim();
        btn.setAttribute(
          "aria-label",
          `${columns[cellIndex]?.textContent.trim() || ratingVal}: ${skill}`,
        );
        btn.setAttribute("aria-pressed", String(savedRating === ratingVal));
        btn.textContent = "✓";
        if (savedRating === ratingVal) btn.classList.add("is-checked");

        const selectRating = () => {
          row.querySelectorAll(".sp-rating-check-btn").forEach((b) => {
            b.classList.toggle("is-checked", b === btn);
            b.setAttribute("aria-pressed", String(b === btn));
          });
          store.ratings[rowIndex] = ratingVal;
          saveStore();
          updateSelfCheckSummary();
        };

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          selectRating();
        });
        cell.replaceChildren(btn);
        cell.addEventListener("click", selectRating);
      });
    });

    // Create live summary indicator
    const summary = document.createElement("div");
    summary.id = "sp-self-check-summary";
    summary.className = "sp-check-summary";
    summary.setAttribute("role", "status");
    table.parentNode.appendChild(summary);
    updateSelfCheckSummary();
  }

  function updateSelfCheckSummary() {
    const summary = document.getElementById("sp-self-check-summary");
    if (!summary) return;
    const ratings = Object.values(store.ratings);
    if (!ratings.length) {
      summary.textContent = "Rate your confidence above to see your next steps.";
      return;
    }
    const gotIt = ratings.filter((r) => r === 3).length;
    const total = document.querySelectorAll(".sp-check table tbody tr").length || 3;
    if (gotIt === total) {
      summary.textContent = `You chose “Got it” for all ${total} skills. Try the challenge when you’re ready.`;
    } else {
      summary.textContent = `You chose “Got it” for ${gotIt} of ${total} skills. Pick one skill to talk about in your next small group.`;
    }
  }

  /* ---- 7. Read the problem or the worked example aloud ---- */
  function setupTtsButtons() {
    document.querySelectorAll(".sp-task").forEach((task) => {
      const stem = task.querySelector(".sp-stem");
      if (!stem) return;
      const btn = stem.querySelector(".sp-tts-btn") || document.createElement("button");
      btn.type = "button";
      btn.className = "sp-tts-btn";
      btn.textContent = "Listen";
      const options = Array.from(task.querySelectorAll(".sp-opt"), (option) => {
        const letter = option.querySelector(".sp-bub")?.textContent.trim() || "";
        const copy = option.cloneNode(true);
        copy.querySelector(".sp-bub")?.remove();
        return `Choice ${letter}. ${copy.textContent.trim()}`;
      });
      const number = task.querySelector(".sp-num")?.textContent.trim();
      configureReadButton(
        btn,
        [task.querySelector(".sp-story")?.textContent.trim(), promptText(stem), ...options]
          .filter(Boolean)
          .join(". "),
        `Listen to problem ${number}`,
      );
      stem.append(btn);
    });

    const heading = document.querySelector(".sp-model-h");
    if (!heading) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sp-tts-btn";
    btn.textContent = "Listen";
    const steps = Array.from(document.querySelectorAll(".sp-model-steps li"), (li, i) => {
      return `Step ${i + 1}. ${li.textContent}`;
    });
    configureReadButton(
      btn,
      [promptText(heading), ...steps].join(". "),
      "Listen to the worked example",
    );
    heading.append(btn);
  }

  /* ---- 8. Offer a starting move based on the assignment's own task label ---- */
  const startingMoves = {
    "Same steps":
      "Find the first move in the worked example. Write that move with the numbers in this problem.",
    "Back to the model":
      "Point to one part of the worked example. Explain how it helps with this question.",
    "Quick review":
      "Underline what you need to find on paper, or say it in your own words. Then check each option against that question.",
    "Think it through":
      "Try one option. Use a number, a drawing, or a rule from the problem to test it.",
    "Find the mistake":
      "Reread the work and find the first step that breaks a rule. Keep the correct steps and redo the one that needs fixing.",
    "Say more": "Make a claim, then point to a detail in the problem that supports it.",
    "Change one number":
      "Write your original and new number side by side. Circle the steps where the change matters.",
    "Write your own":
      "Choose two quantities and say what each measures. Then write a question someone can answer using them.",
    "Show what you know":
      "Try it first. Then check your answer against every condition in the question.",
  };
  function setupHintLadders() {
    document.querySelectorAll(".sp-task").forEach((task) => {
      const stem = task.querySelector(".sp-stem");
      if (!stem) return;
      const number = task.querySelector(".sp-num")?.textContent.trim();
      const tag = stem.querySelector(".sp-tag")?.textContent.trim();
      const btn = stem.querySelector(".sp-hint-btn") || document.createElement("button");
      const ladder = document.createElement("div");
      ladder.id = `sp-help-${number}`;
      ladder.className = "sp-hint-ladder";
      const move = document.createElement("p");
      move.textContent =
        startingMoves[tag] ||
        "Say what the problem asks. Choose one fact from the problem you can use to get started.";
      ladder.append(move);

      const hasModel = tag === "Same steps" || tag === "Back to the model";
      const frame = task.querySelector(".sp-frame")?.textContent.trim();
      if (frame) {
        const sentence = document.createElement("p");
        sentence.textContent = `Start your explanation with “${frame}”`;
        ladder.append(sentence);
      }
      if (hasModel && document.querySelector(".sp-model-steps li")) {
        const example = document.createElement("button");
        configureReferenceButton(example);
        example.className = "sp-hint-btn";
        ladder.append(example);
      }

      stem.after(ladder);
      btn.type = "button";
      btn.className = "sp-hint-btn";
      btn.setAttribute("aria-controls", ladder.id);
      btn.removeAttribute("title");
      const show = (open) => {
        ladder.classList.toggle("is-open", open);
        btn.textContent = open ? "Hide hint" : "Hint";
        btn.setAttribute("aria-expanded", String(open));
        btn.setAttribute("aria-label", `${btn.textContent} for problem ${number}`);
      };
      show(false);
      btn.onclick = () => show(!ladder.classList.contains("is-open"));
      stem.append(btn);
    });
  }

  /* ---- 9. Scratchpad for a sketch or a diagram ---- */
  function configureScratchpadButton(button) {
    button.setAttribute("aria-haspopup", "dialog");
    button.title = "Draw a sketch or show your work";
    button.onclick = openScratchpad;
  }

  function openScratchpad() {
    let dialog = document.getElementById("sp-scratchpad-modal");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "sp-scratchpad-modal";
      dialog.className = "sp-scratchpad-modal";
      dialog.setAttribute("aria-labelledby", "sp-scratch-title");
      dialog.innerHTML = `
        <div class="sp-scratchpad-header">
          <h2 id="sp-scratch-title" class="sp-scratchpad-title">Scratchpad</h2>
          <form method="dialog" class="sp-scratchpad-tools">
            <button type="button" class="sp-tool-btn" data-scratch-clear>Clear sketch</button>
            <button type="submit" class="sp-tool-btn">Close</button>
          </form>
        </div>
        <p class="sp-scratchpad-note">Draw with a finger or mouse. Use the worksheet’s answer boxes if you want to type your work.</p>
        <div class="sp-scratchpad-body">
          <canvas class="sp-scratchpad-canvas" width="560" height="320"></canvas>
        </div>
      `;
      const canvas = dialog.querySelector("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.strokeStyle = "#0369a1";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (store.canvas) {
        const saved = store.canvas;
        const img = new Image();
        img.onload = () => {
          if (!drew && store.canvas === saved)
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = saved;
      }
      let pointer = null;
      let drew = false;
      const point = (event) => {
        const rect = canvas.getBoundingClientRect();
        return [
          ((event.clientX - rect.left) * canvas.width) / rect.width,
          ((event.clientY - rect.top) * canvas.height) / rect.height,
        ];
      };
      canvas.onpointerdown = (event) => {
        if (pointer !== null || event.button !== 0) return;
        pointer = event.pointerId;
        drew = true;
        canvas.setPointerCapture(pointer);
        ctx.beginPath();
        ctx.moveTo(...point(event));
      };
      canvas.onpointermove = (event) => {
        if (event.pointerId !== pointer) return;
        ctx.lineTo(...point(event));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(...point(event));
      };
      const stop = () => {
        if (pointer === null) return;
        pointer = null;
        store.canvas = canvas.toDataURL();
        saveStore();
      };
      canvas.onlostpointercapture = stop;
      dialog.addEventListener("close", stop);
      dialog.querySelector("[data-scratch-clear]").onclick = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        store.canvas = null;
        saveStore();
      };
      document.body.append(dialog);
    }
    if (!dialog.open) dialog.showModal();
  }

  /* ---- 10. Revisit this worksheet's example, one step at a time ---- */
  function configureReferenceButton(button) {
    button.type = "button";
    button.textContent = "Review example";
    button.title = "Read the lesson’s worked example one step at a time";
    button.setAttribute("aria-haspopup", "dialog");
    button.hidden = !document.querySelector(".sp-model-steps li");
    button.onclick = openWorkedExample;
  }

  function openWorkedExample() {
    let dialog = document.getElementById("sp-reference-modal");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "sp-reference-modal";
      dialog.className = "sp-reference-modal";
      dialog.setAttribute("aria-labelledby", "sp-example-title");
      dialog.innerHTML = `
        <div class="sp-scratchpad-header">
          <h2 id="sp-example-title" class="sp-scratchpad-title">Worked example</h2>
          <form method="dialog"><button type="submit" class="sp-tool-btn">Close</button></form>
        </div>
        <div class="sp-reference-body">
          <h3></h3>
          <ol class="sp-example-steps"></ol>
          <p class="sp-example-count" role="status"></p>
          <div class="sp-example-actions">
            <button type="button" class="sp-tool-btn sp-tool-btn--accent" data-example-next>Show next step</button>
            <button type="button" class="sp-tool-btn" data-example-reset>Start over</button>
          </div>
        </div>
      `;

      const steps = Array.from(document.querySelectorAll(".sp-model-steps li"), (step) => {
        const line = document.createElement("li");
        line.textContent = step.textContent;
        return line;
      });
      dialog.querySelector("h3").textContent = promptText(document.querySelector(".sp-model-h"));
      dialog.querySelector(".sp-example-steps").append(...steps);
      const next = dialog.querySelector("[data-example-next]");
      const reset = dialog.querySelector("[data-example-reset]");
      const count = dialog.querySelector(".sp-example-count");
      let shown = 1;
      const draw = () => {
        steps.forEach((step, i) => {
          step.hidden = i >= shown;
        });
        count.textContent = `${shown} of ${steps.length} steps shown`;
        reset.disabled = shown === 1;
        if (shown === steps.length && document.activeElement === next && !reset.disabled)
          reset.focus();
        next.disabled = shown === steps.length;
      };
      next.onclick = () => {
        shown++;
        draw();
      };
      reset.onclick = () => {
        shown = 1;
        draw();
        next.focus();
      };
      draw();
      document.body.append(dialog);
    }
    if (!dialog.open) dialog.showModal();
  }

  /* ---- Initialize all enhancements ---- */
  function init() {
    mountToolbar();
    setupPartTabs();
    document.getElementById("sp-save-indicator")?.setAttribute("role", "status");
    updateStatus(initialSaveStatus);
    setupMultipleChoice();
    setupWrittenInputs();
    setupGuidedSteps();
    setupCloze();
    setupWordBank();
    setupSorting();
    setupSelfCheckTable();
    setupTtsButtons();
    setupHintLadders();
    updateProgress();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
