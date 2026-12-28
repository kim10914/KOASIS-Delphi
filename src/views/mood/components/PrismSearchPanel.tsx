"use client";

import { useMemo, useState } from "react";
import Button from "@/components/Button";
import { prismCustomEmotionMaxLength, prismText } from "@/constants/prism";
import { searchAllEmotions } from "@/lib/prism/prismRecommend";
import type { PrismEmotion } from "@/types/survey";

type PrismSearchPanelProps = {
  initialEmotion: PrismEmotion | null;
  initialCustomText: string;
  onSaveSearchEmotion: (emotion: PrismEmotion) => void;
  onSaveCustomEmotion: (customText: string) => void;
  onSaveNone: () => void;
  onBack: () => void;
};

// 제어문자만 제거하고 연속 공백을 정리한다(정서 표현 단어는 임의로 삭제하지 않는다).
function sanitizeCustomEmotion(value: string) {
  return value
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function PrismSearchPanel({
  initialEmotion,
  initialCustomText,
  onSaveSearchEmotion,
  onSaveCustomEmotion,
  onSaveNone,
  onBack,
}: PrismSearchPanelProps) {
  const [query, setQuery] = useState(initialEmotion?.label ?? "");
  const [selected, setSelected] = useState<PrismEmotion | null>(initialEmotion);
  const [customOpen, setCustomOpen] = useState(initialCustomText.length > 0);
  const [customText, setCustomText] = useState(initialCustomText);

  const matches = useMemo(() => searchAllEmotions(query), [query]);
  const sanitizedCustom = sanitizeCustomEmotion(customText);

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold text-text-muted">
          {prismText.stepSearchLabel}
        </p>
        <h1 className="text-2xl leading-snug font-bold text-text-strong">
          {prismText.searchTitle}
        </h1>
      </div>

      <div className="flex flex-col gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          placeholder={prismText.searchPlaceholder}
          aria-label={prismText.searchTitle}
          className="h-12 w-full rounded-[var(--radius-input)] border border-border bg-surface px-4 text-base text-text-strong placeholder:text-text-muted focus:border-primary focus:outline-none"
        />
        {query.trim().length > 0 ? (
          matches.length > 0 ? (
            <ul
              role="listbox"
              aria-label="검색된 정서 목록"
              className="max-h-52 divide-y divide-border overflow-y-auto rounded-[var(--radius-input)] border border-border bg-surface"
            >
              {matches.slice(0, 30).map((emotion) => {
                const isSelected = selected?.id === emotion.id;
                return (
                  <li key={emotion.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(emotion)}
                      className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors ${
                        isSelected
                          ? "bg-surface-muted font-bold text-text-strong"
                          : "text-text-strong hover:bg-surface-muted/60"
                      }`}
                    >
                      <span>{emotion.label}</span>
                      {emotion.rootWords.length > 0 ? (
                        <span className="text-xs text-text-muted">
                          {emotion.rootWords[0]}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-[var(--radius-input)] bg-surface-muted px-4 py-3 text-sm text-text-muted">
              {prismText.searchEmpty}
            </p>
          )
        ) : null}
      </div>

      {selected ? (
        <div className="flex flex-col gap-2 rounded-[var(--radius-input)] border border-border bg-surface-muted/60 p-4">
          <p className="text-xs font-medium text-text-muted">
            {prismText.selectedLabel}
          </p>
          <p className="text-xl font-bold text-text-strong">{selected.label}</p>
          <p className="text-sm leading-relaxed break-keep text-text-muted">
            {selected.summary}
          </p>
          <div className="mt-2">
            <Button onClick={() => onSaveSearchEmotion(selected)}>
              {prismText.saveSelectedButton}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        {!customOpen ? (
          <Button variant="secondary" onClick={() => setCustomOpen(true)}>
            {prismText.openCustomButton}
          </Button>
        ) : (
          <div className="flex flex-col gap-2 rounded-[var(--radius-input)] border border-border bg-surface p-4">
            <label
              htmlFor="custom-emotion-input"
              className="text-sm font-semibold text-text-strong"
            >
              {prismText.openCustomButton}
            </label>
            <input
              id="custom-emotion-input"
              type="text"
              maxLength={prismCustomEmotionMaxLength}
              value={customText}
              onChange={(event) => setCustomText(event.target.value)}
              placeholder={prismText.customPlaceholder}
              className="h-12 w-full rounded-[var(--radius-input)] border border-border bg-surface px-3 text-base text-text-strong placeholder:text-text-muted focus:border-primary focus:outline-none"
            />
            <Button
              disabled={sanitizedCustom.length === 0}
              onClick={() => onSaveCustomEmotion(sanitizedCustom)}
            >
              {prismText.saveCustomButton}
            </Button>
          </div>
        )}

        <button
          type="button"
          onClick={onSaveNone}
          className="min-h-11 text-center text-sm font-medium text-text-muted underline underline-offset-4"
        >
          {prismText.saveNoneButton}
        </button>

        <button
          type="button"
          onClick={onBack}
          className="min-h-10 text-center text-sm text-text-muted"
        >
          {prismText.backToNearbyButton}
        </button>
      </div>
    </div>
  );
}
