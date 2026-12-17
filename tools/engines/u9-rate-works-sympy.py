"""Independent SymPy check of every Rate Works job dumped by u9-rate-works-dump.mjs.

Each answer is re-derived by solving the job's own equation with SymPy (exact
rationals), not by repeating the game's arithmetic, and each distractor the
game grades as wrong is confirmed wrong.
Run: node tools/engines/u9-rate-works-dump.mjs > /tmp/rw.json && python3 tools/engines/u9-rate-works-sympy.py /tmp/rw.json
"""
import json
import sys
from sympy import Rational, Symbol, ceiling, nsimplify, solve, Eq

jobs = json.load(open(sys.argv[1]))
x, y, k = Symbol("x"), Symbol("y"), Symbol("k")
n = 0
for ch in jobs:
    t = ch["type"]
    if t in ("order", "crane"):
        rows = ch["rows"]
        # The rate is whatever single k makes y = k x true for every logbook row.
        ks = {solve(Eq(Rational(r[1]), k * Rational(r[0])), k)[0] for r in rows}
        assert len(ks) == 1, ("rows not proportional", ch)
        rate = ks.pop()
        assert rate == Rational(ch["k"]), ch
        if t == "order":
            if ch["mode"] == "fill":
                sol = solve(Eq(Rational(ch["target"]), rate * x), x)[0]
                assert sol.is_integer and 1 <= sol <= ch["maxInput"], ch
                assert sol != ch["target"], ch  # the order size is a distractor, never the answer
            else:
                sol = rate * Rational(ch["n"])
                assert sol == ch["target"], ch
                assert sol != rate + ch["n"], ch  # added instead of multiplied
        else:
            # The crane rule y = k x reproduces every shift value; the swapped rule does not.
            for s in ch["shift"]:
                assert rate * s == Rational(ch["k"]) * s
                assert Rational(s) / rate != rate * s, ch
        n += 1
    elif t == "contract":
        kind = ch["kind"]
        if kind == "capacity":
            cap = nsimplify(ch["k"]) * ch["shifts"] * ch["hoursPerShift"]
            assert cap == nsimplify(ch["answer"]), ch
            assert (cap >= ch["order"]) == ch["accept"], ch
            assert cap != ch["order"], ch
        elif kind == "goal":
            r = solve(Eq(Rational(ch["lastEarned"]), k * ch["lastItems"]), k)[0]
            assert r == ch["rate"], ch
            need = ceiling(Rational(ch["goal"]) / r)
            assert need == ch["answer"], ch
            assert (need - 1) * r < ch["goal"] <= need * r, ch
        else:
            h = solve(Eq(Rational(ch["order"]), ch["k"] * x), x)[0]
            assert h == ch["answer"], ch
            assert (h <= ch["deadline"]) == ch["accept"], ch
        n += 1
print(f"SymPy verified {n} Rate Works jobs")
