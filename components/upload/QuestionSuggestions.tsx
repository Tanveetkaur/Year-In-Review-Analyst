"use client";

import React, { useId } from "react";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";

export function QuestionSuggestions() {
  const { t } = useT();
  const { initialQuestion, setInitialQuestion } = useReview();
  const id = useId();

  const suggestions = [
    t("upload.suggestion.1"),
    t("upload.suggestion.2"),
    t("upload.suggestion.3"),
  ];

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-label text-fg">
        {t("upload.questionLabel")}
      </label>
      <input
        id={id}
        type="text"
        value={initialQuestion}
        onChange={(e) => setInitialQuestion(e.target.value)}
        placeholder={t("upload.questionPlaceholder")}
        className="w-full rounded-control border border-border bg-surface-2 px-3 py-2 text-body text-fg placeholder:text-fg-muted/75 transition-colors duration-state hover:border-border-strong focus-ring"
      />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {suggestions.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setInitialQuestion(chip)}
            className="rounded-full border border-border bg-surface-2/80 px-2.5 py-1 text-left text-mono text-fg-muted transition-colors duration-state hover:border-accent/50 hover:text-fg focus-ring"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
