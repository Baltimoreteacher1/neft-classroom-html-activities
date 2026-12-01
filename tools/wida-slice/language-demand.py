#!/usr/bin/env python3
"""Language-demand profile for one BCPSS Language Studio unit (default: g3-ela-u4).

Reads a corpus.json of {src, path, text} rows (made by tools/wida-slice/dump-unit-corpus.mjs), groups the
student-facing text of each activity, and reports syntactic and lexical demand with spaCy.

Signals, in order of weight (readability is secondary and only printed beside them):
  clause density   finite clauses per sentence (ROOT, ccomp, advcl, relcl, acl, conj of a verb)
  nominalization   share of nouns built with -tion/-sion/-ment/-ness/-ity/-ance/-ence/-ism (suffix test, so
                   "station" and "question" are false positives; see LIMITS)
  dependency depth mean of the deepest head-chain per sentence
  lexical band     share of content lemmas below Zipf 4.0 (wordfreq), the unit's own tier-2/3 terms, and
                   the terms a student sees in the unit's vocabulary list
  connectors       cause/effect markers (because, so, since, as a result, causes, leads to)

LIMITS (printed into the report): a parser trained on newswire reads short classroom sentences and fill-in
frames imperfectly; frames with blanks are excluded from the syntax metrics; no Coxhead AWL list is used;
there is no grade-level norm here, so values are for comparing activities inside the unit, not for placing
text at a grade level. Run with: python3 -I tools/wida-slice/language-demand.py <corpus.json> <outdir>
"""

import csv
import json
import re
import sys
from collections import defaultdict
from statistics import mean

import spacy
import textstat
from wordfreq import zipf_frequency

NOMINAL = re.compile(r"(tion|sion|ment|ness|ity|ance|ence|ism)s?$")
CONNECT = [
    "because",
    "so",
    "since",
    "as a result",
    "causes",
    "cause",
    "leads to",
    "lead to",
    "therefore",
    "effect",
]
BLANK = re.compile(r"_{2,}|\[[^\]]+\]")
FINITE_DEPS = {"ROOT", "ccomp", "advcl", "relcl", "acl", "csubj", "parataxis"}


def depth(tok):
    d = 0
    while tok.head.i != tok.i:
        tok = tok.head
        d += 1
    return d


def clauses(sent):
    n = 0
    for t in sent:
        if t.pos_ in ("VERB", "AUX") and (
            t.dep_ in FINITE_DEPS
            or (t.dep_ == "conj" and t.head.pos_ in ("VERB", "AUX"))
        ):
            if (
                "Fin" in t.morph.get("VerbForm")
                or t.dep_ == "ROOT"
                or any(c.dep_ in ("nsubj", "nsubjpass") for c in t.children)
            ):
                n += 1
    return max(n, 1)


def main(corpus_path, outdir):
    nlp = spacy.load("en_core_web_sm")
    rows = json.load(open(corpus_path))
    vocab_terms = {
        r["text"].lower()
        for r in rows
        if re.fullmatch(r"vocab\[\d+\]\.term", r["path"])
    }
    groups = defaultdict(lambda: {"meta": {}, "texts": [], "frames": 0})
    for r in rows:
        m = (
            re.match(r"activities\[(\d+)\]\.(.*)", r["path"])
            if r["src"] == "unit"
            else None
        )
        if m:
            g = groups[f"A{int(m.group(1)) + 1:02d}"]
            field = m.group(2)
            if field in ("kind", "domain", "title", "grouping"):
                g["meta"][field] = r["text"]
            elif field.startswith("support."):
                continue
            elif field.startswith("materials") or field.startswith("tip"):
                continue
            elif BLANK.search(r["text"]):
                g["frames"] += 1
            elif len(r["text"].split()) >= 4:
                g["texts"].append(r["text"])
        elif r["path"].startswith("mentor.text"):
            groups["mentor"]["meta"] = {
                "kind": "mentor",
                "domain": "Model text",
                "title": "Mentor sentence",
            }
            groups["mentor"]["texts"].append(r["text"])
        elif r["src"] == "writing" and re.match(r"model\[\d+\]", r["path"]):
            groups["writing-model"]["meta"] = {
                "kind": "model",
                "domain": "Writing",
                "title": "Writing models",
            }
            groups["writing-model"]["texts"].append(r["text"])

    out = []
    for gid, g in sorted(groups.items()):
        text = " ".join(g["texts"])
        if not text.strip():
            continue
        doc = nlp(text)
        sents = [s for s in doc.sents if sum(t.is_alpha for t in s) >= 3]
        if not sents:
            continue
        words = [t for t in doc if t.is_alpha]
        content = [
            t
            for t in words
            if t.pos_ in ("NOUN", "VERB", "ADJ", "ADV") and not t.is_stop
        ]
        nouns = [t for t in words if t.pos_ == "NOUN"]
        low = [t for t in content if zipf_frequency(t.lemma_.lower(), "en") < 4.0]
        low_set = sorted({t.lemma_.lower() for t in low})
        tier = sorted(
            {
                t.lemma_.lower()
                for t in words
                if t.lemma_.lower() in vocab_terms or t.text.lower() in vocab_terms
            }
        )
        lower = text.lower()
        conn = {c: len(re.findall(rf"\b{re.escape(c)}\b", lower)) for c in CONNECT}
        out.append(
            {
                "id": gid,
                **{
                    k: g["meta"].get(k, "")
                    for k in ("kind", "domain", "title", "grouping")
                },
                "sentences": len(sents),
                "words": len(words),
                "words_per_sentence": round(len(words) / len(sents), 1),
                "clauses_per_sentence": round(mean(clauses(s) for s in sents), 2),
                "max_depth_mean": round(
                    mean(max(depth(t) for t in s) for s in sents), 1
                ),
                "passive_sentences": sum(
                    1
                    for s in sents
                    if any(t.dep_ in ("nsubjpass", "auxpass") for t in s)
                ),
                "nominalization_share": round(
                    sum(
                        1
                        for t in nouns
                        if len(t.text) >= 7 and NOMINAL.search(t.lemma_.lower())
                    )
                    / max(len(nouns), 1),
                    3,
                ),
                "low_frequency_share": round(len(low) / max(len(content), 1), 3),
                "low_frequency_lemmas": ", ".join(low_set[:14]),
                "unit_vocab_in_text": ", ".join(tier),
                "connector_counts": {k: v for k, v in conn.items() if v},
                "frames_excluded": g["frames"],
                "fk_grade_secondary": round(textstat.flesch_kincaid_grade(text), 1),
            }
        )
    json.dump(out, open(f"{outdir}/language-demand.json", "w"), indent=1)
    cols = [c for c in out[0] if c != "connector_counts"]
    with open(f"{outdir}/language-demand.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols + ["connectors"])
        w.writeheader()
        for o in out:
            w.writerow(
                {
                    **{c: o[c] for c in cols},
                    "connectors": json.dumps(o["connector_counts"]),
                }
            )
    by = defaultdict(list)
    for o in out:
        by[o["domain"]].append(o)
    print(
        f"{len(out)} text groups; spaCy {spacy.__version__} en_core_web_sm {nlp.meta['version']}"
    )
    for d, os_ in sorted(by.items()):
        print(
            f"{d:12} n={len(os_)} wps={mean(o['words_per_sentence'] for o in os_):.1f} "
            f"clauses/sent={mean(o['clauses_per_sentence'] for o in os_):.2f} depth={mean(o['max_depth_mean'] for o in os_):.1f} "
            f"nominal={mean(o['nominalization_share'] for o in os_):.3f} lowfreq={mean(o['low_frequency_share'] for o in os_):.3f}"
        )


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
