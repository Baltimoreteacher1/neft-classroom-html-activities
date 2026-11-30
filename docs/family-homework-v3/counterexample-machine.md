# Family Math Studio: Counterexample Machine and Step Checker

The Math Studio (`/curriculum/family-connections/math-studio/`) checks what a family types with the exact algebra engine in `engine/core/algebra/`, the same engine the build-time CAS gate, the Misconception Radar and the mini-practice generator use. There is one implementation; the earlier one-variable engine was removed.

- **Counterexample Machine.** Two expressions, or two equations or inequalities, are compared symbolically with exact rationals, then with exact-value tests. A difference always names a concrete value in the page language: "At x = 2, yours is 7 and the target is 10, so they're not equivalent." / "Con x = 2, la tuya da 7 y la meta da 10, así que no son equivalentes." No score, nothing leaves the device.
- **Step Checker.** One step per line (2–12 lines, expressions or equations). Each line is checked against the one before it; the first line that changes the meaning is flagged with its counterexample. It never marks a correct step wrong; a line it cannot read is explained, not judged.
- **Typing.** 3x, 3*x, x*3, 3·x, 3×x and 3(x) all work; so do powers (x^2, x²), fractions, decimals (a comma in Spanish), percents (50%), and several variables. A keypad inserts x, y, + − × ÷ ( ) ^ = < > % at the caret.
- **Tests.** `npm run test:algebra` (fixture matrix and page contract), `npm run verify:math-studio-checker-browser` (Chromium, opt-in).

Spanish strings are `needs_review` for a bilingual educator. Not yet in scope: functions, roots, negative exponents.
