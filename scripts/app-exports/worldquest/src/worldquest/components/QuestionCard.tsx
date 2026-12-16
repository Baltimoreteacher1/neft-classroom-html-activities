import React, { useMemo } from 'react';
import { CheckCircle2, RotateCcw, Volume2 } from 'lucide-react';
import type { MissionQuestion } from '../types';

/** A fixed shuffle for each question: the answer is not always in the same place, and it never moves between visits. */
export function shuffled<T extends { id: string }>(options: T[], seed: string): T[] {
  const rank = (s: string) => {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return (h ^ (h >>> 13)) >>> 0;
  };
  return [...options].sort((a, b) => rank(`${seed}:${a.id}`) - rank(`${seed}:${b.id}`));
}

/** One question, large answers, and a reply that says what to do next. A wrong answer can be tried again. */
export const QuestionCard: React.FC<{
  question: MissionQuestion;
  seed: string;
  chosen: string | null;
  onChoose: (id: string) => void;
  onSpeak: (text: string) => void;
  hint?: React.ReactNode;
}> = ({ question, seed, chosen, onChoose, onSpeak, hint }) => {
  const options = useMemo(() => shuffled(question.options, seed), [question, seed]);
  const picked = options.find((o) => o.id === chosen);
  return (
    <section className="wq-card" aria-label="Question">
      <div className="wq-ask">
        <h2 className="wq-h2">{question.prompt}</h2>
        <button type="button" className="wq-hear" onClick={() => onSpeak(`${question.prompt} ${options.map((o) => o.text).join('. ')}`)}>
          <Volume2 aria-hidden="true" /> Listen
        </button>
      </div>
      {hint}
      <div className="wq-options">
        {options.map((o, i) => {
          const on = chosen === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChoose(o.id)}
              className={`wq-option${on ? (o.isCorrect ? ' is-right' : ' is-again') : ''}`}
            >
              <span className="wq-letter" aria-hidden="true">
                {'ABC'[i]}
              </span>
              <span>{o.text}</span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {picked && (
          <div className={`wq-reply ${picked.isCorrect ? 'is-right' : 'is-again'}`}>
            {picked.isCorrect ? <CheckCircle2 aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}
            <p>
              <strong>{picked.isCorrect ? 'Yes! You found a clue.' : 'Not yet. Look back, then try another answer.'}</strong>
              {picked.isCorrect && <span> {picked.explanation}</span>}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
