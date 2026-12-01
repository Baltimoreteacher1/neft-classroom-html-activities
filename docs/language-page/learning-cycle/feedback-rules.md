# Learning Cycle feedback rules

Checker version `cycle-rules-1` (`access-practice-lab/src/cycle/feedback.js`, matching in `match.js`). Rule-based,
runs in the browser, no AI model, nothing sent anywhere.

## What is checked

| Group    | Dimension                    | "Shown" means                                                                                               | Not checked when                 |
| -------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Ideas    | The idea is accurate         | Every required content idea of the task is found and no named misconception is                              | Empty answer                     |
| Ideas    | Reasoning                    | Every required reasoning idea is found, with a cause, contrast, sequence or evidence link the task asks for | Empty answer                     |
| Language | Language job                 | A linking phrase for the task's Key Language Use is present                                                 | Empty answer                     |
| Language | Organization                 | Each named part (for example claim, evidence, reasoning) is present                                         | Empty answer                     |
| Language | Precise words                | At least the task's number of subject words                                                                 | Empty answer                     |
| Language | Sentences that connect ideas | At least one joined or complex sentence, or a cause or contrast link                                        | Spanish answer                   |
| Language | English patterns to check    | The lab analyser finds no high-confidence pattern                                                           | Spanish answer, or spoken answer |
| Language | A reader can follow it       | Enough words and no empty blank                                                                             | Empty answer                     |

## One next step

Priority: a misconception, an empty blank, the missing content idea, the missing reason, organization, the language
job, communication, vocabulary, sentences, grammar. Only one is highlighted.

Help follows the support level: "More help" adds a frame and words to the next step; "A little help" gives the
question; "On my own" gives the question only.

## Fairness rules

- Content and reasoning are matched in English and Spanish. A Spanish explanation counts for the subject; English
  patterns are not judged on it, and English production is reported as not yet observed.
- Spoken answers are never checked for grammar. Accent and dialect are never judged.
- A sentence that rejects a wrong idea ("3x + 2 is not equivalent") is not counted as that misconception.
- "Not shown" means the check did not find it. The screen says so and says the teacher decides.
- No score, percentage or proficiency level is produced.

## Matching

An idea is found when any listed phrase appears, or when every group in a list of groups has a hit. Phrases are whole
words with an optional trailing wildcard; accents are ignored. Mathematical phrases ignore spacing and treat
"3 × x", "3 times x" and "3x" as the same; "6" does not match "16" or "6.5".

## How it is tested

`tools/cycle/fixtures.json` holds synthetic strong and weak answers for all twelve writing tasks. Every strong one
must be recognised for content and reasoning, and no weak one may pass both. The gate also proves that no sentence
frame, word bank or example answer completes its own task. These tests show the rules behave as written. They do not
show the rules agree with teachers; that comparison is part of the efficacy protocol and has not been done.
