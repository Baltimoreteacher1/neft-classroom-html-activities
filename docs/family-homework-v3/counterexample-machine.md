# Family Math Studio: Counterexample Machine

The Math Studio includes a local expression checker at `/curriculum/family-connections/math-studio/`. It compares normalized polynomials exactly and, when they differ, gives a concrete input and both results. It does not score or send expressions off the device.

Supported syntax: one-letter variables, addition, subtraction, multiplication, division by a nonzero constant, parentheses, implicit multiplication (`3x`, `x*3`) and integer powers through 3. Expressions whose expanded degree exceeds 3, multiple variables, and unsupported syntax are declined with a bilingual recovery message. A symbolic match is accepted only after exact rational coefficient normalization; a mismatch is accompanied by a counterexample.

The same section includes a line-by-line Step Checker. It treats each line as a complete expression, checks it against the line before it, and stops at the first change. The response names the first changed line and gives an exact counterexample with both values. It checks between two and 12 lines, retains no work, and awards no score. It does not yet accept equation statements containing `=` or multiple variables.

The focused tests are in `curriculum/family-connections/math-studio/counterexample-engine.test.mjs`. Before broadening the claim to all grade 6–8 equations, extend the grammar and test matrix, then arrange Spanish review with a bilingual educator.
