# Family content source pilot: lesson 6-6

`data/family-practice-source/6-6.json` is the first structured source for original Family Practice material. Its mosaic context and expressions were authored for this pilot and are not copied from publisher material. The source carries the lesson standard checked against `lessons/6-6/config.json`, one named story world, bilingual teaching text, a worked expression chain, typed practice choices with misconception tags, and a family discussion prompt.

`npm run validate:family-content-compiler` checks the authored source before it can be treated as ready:

- Uses the existing exact polynomial normalizer to verify every adjacent worked step, the final answer, the keyed answer, and every distractor.
- Requires English and Spanish text pairs, a register tag on every bilingual text object, and `esStatus: "needs_review"` for each new Spanish string. It also checks student/family Spanish against the tú/ustedes rules.
- Rejects repeated prompts after case, punctuation, and accent normalization.
- Requires every story-bearing item to name the source's single story-world id.
- Runs ten intentionally broken fixtures first, covering the math, parity, register tags/status and both roles, duplicate prompt, and mixed-world gates.

This is the validation and source slice for lesson 6-6. It does not yet generate the homework HTML, print files, answer sheet, or QR from this source; the existing lesson routes and outputs continue to use their current generators.
