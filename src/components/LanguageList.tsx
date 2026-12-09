import { useState } from "react";
import type { Language, LanguageLevel } from "../content/stops";

const PIPS = 4;
const LEVEL_PIPS: Record<LanguageLevel, number> = { Native: 4, Fluent: 3, Intermediate: 2 };

/** Languages as a row of pick-up cards: choosing one has Matias say hello in it. */
export function LanguageList({ languages }: { languages: readonly Language[] }) {
  const [picked, setPicked] = useState<Language | null>(null);

  return (
    <section className="mt-5" aria-labelledby="languages-label">
      <h3 id="languages-label" className="font-label text-xs text-accent">
        Languages
      </h3>
      <ul className="mt-2 grid grid-cols-2 gap-2">
        {languages.map((language) => {
          const active = picked?.lang === language.lang;
          return (
            <li key={language.lang}>
              <button
                type="button"
                className="language-card"
                aria-pressed={active}
                onClick={() => setPicked(active ? null : language)}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-label text-xs text-snow">{language.name}</span>
                  <LevelPips filled={LEVEL_PIPS[language.level]} />
                </span>
                <span className="mt-1 block text-sm text-haze">{language.level}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 min-h-6 text-sm text-haze" aria-live="polite">
        {picked ? (
          <q lang={picked.lang} className="text-snow">
            {picked.greeting}
          </q>
        ) : (
          "Pick a language and I'll say hello in it."
        )}
      </p>
    </section>
  );
}

function LevelPips({ filled }: { filled: number }) {
  return (
    <span className="flex gap-0.5" aria-hidden="true">
      {Array.from({ length: PIPS }, (_, i) => (
        <span key={i} className={`size-1.5 ${i < filled ? "bg-accent" : "bg-ink-raised"}`} />
      ))}
    </span>
  );
}
