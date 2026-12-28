"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import AppHeader from "@/components/AppHeader";
import Button from "@/components/Button";
import MoodGrid from "@/components/MoodGrid";
import StepIndicator from "@/components/StepIndicator";
import {
  findMoodCell,
  moodRestoredText,
  moodScreenText,
  moodStep,
} from "@/constants/mood";
import type { MoodCell } from "@/constants/mood";
import { markPush } from "@/lib/survey/historyMark";
import { routes } from "@/constants/routes";
import {
  clearParticipant,
  getSessionServerSnapshot,
  loadSession,
  saveMood,
  subscribeSession,
} from "@/lib/storage/surveySession";
import type { MoodPhase } from "@/types/survey";

type MoodScreenProps = {
  phase: MoodPhase;
};

const nextRoute: Record<MoodPhase, string> = {
  pre: routes.ready,
  post: routes.loading,
};

export default function MoodScreen({ phase }: MoodScreenProps) {
  const session = useSyncExternalStore(
    subscribeSession,
    loadSession,
    getSessionServerSnapshot,
  );
  // 제출하면 저장값이 바뀌어 MoodForm이 다시 마운트되므로, 제출 상태는 부모에 둔다.
  const [submitted, setSubmitted] = useState(false);
  const rawStored = phase === "pre" ? session?.preMood : session?.postMood;
  const stored = rawStored && "row" in rawStored ? rawStored : null;
  const storedKey = stored ? `${stored.row}-${stored.col}` : "none";
  const initialCell = stored ? findMoodCell(stored.row, stored.col) : undefined;

  // 저장된 선택이 클라이언트에서 확인되면 key가 바뀌어 선택 상태가 그 값으로 다시 시작된다.
  return (
    <MoodForm
      key={storedKey}
      phase={phase}
      initialCell={initialCell ?? null}
      isRestored={initialCell !== undefined}
      submitted={submitted}
      onSubmit={() => setSubmitted(true)}
    />
  );
}

type MoodFormProps = {
  phase: MoodPhase;
  initialCell: MoodCell | null;
  isRestored: boolean;
  submitted: boolean;
  onSubmit: () => void;
};

function MoodForm({
  phase,
  initialCell,
  isRestored,
  submitted,
  onSubmit,
}: MoodFormProps) {
  const router = useRouter();
  const [cell, setCell] = useState<MoodCell | null>(initialCell);
  const [isConfirming, setIsConfirming] = useState(false);
  const text = moodScreenText[phase];

  function handleSubmit() {
    if (!cell || submitted) {
      return;
    }
    onSubmit();
    saveMood(phase, {
      row: cell.row,
      col: cell.col,
      emotion: cell.emotion,
      quadrant: cell.quadrant,
      checkedAt: new Date().toISOString(),
    });
    // 사후 무드미터 이후는 완료 구간이므로 히스토리에 쌓지 않는다.
    if (phase === "post") {
      router.replace(nextRoute[phase]);
    } else {
      markPush();
      router.push(nextRoute[phase]);
    }
  }

  // 정보 입력 화면과 같은 규칙: 세션 전체를 지우고 처음 단계로 보낸다.
  function handleClear() {
    clearParticipant();
    router.replace(routes.info);
  }

  return (
    <main className="pageContainer pt-[env(safe-area-inset-top)]">
      <AppHeader />
      <div className="mt-4 flex flex-col gap-6 pb-8">
        {text.showStepIndicator ? (
          <StepIndicator currentStep={moodStep} />
        ) : null}
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl leading-tight font-bold break-keep text-text-strong">
            {text.title}
          </h1>
          <p className="text-base leading-relaxed break-keep whitespace-pre-line text-text-muted">
            {text.description}
          </p>
        </div>
        {isRestored && !submitted && isSameCell(cell, initialCell) ? (
          <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-[var(--radius-input)] bg-surface-muted px-4 py-2 text-sm text-text-strong">
            <span className="break-keep">
              {isConfirming
                ? moodRestoredText.confirmNotice
                : moodRestoredText.notice}
            </span>
            <div className="ml-auto flex shrink-0 items-center gap-1">
              {isConfirming ? (
                <button
                  type="button"
                  onClick={() => setIsConfirming(false)}
                  className="min-h-11 px-1 text-text-muted underline underline-offset-4"
                >
                  {moodRestoredText.cancel}
                </button>
              ) : null}
              <button
                type="button"
                onClick={
                  isConfirming ? handleClear : () => setIsConfirming(true)
                }
                className="min-h-11 px-1 font-semibold text-text-strong underline underline-offset-4"
              >
                {isConfirming
                  ? moodRestoredText.confirm
                  : moodRestoredText.clear}
              </button>
            </div>
          </div>
        ) : null}
        <MoodGrid
          selected={cell}
          onSelect={(next) => {
            setIsConfirming(false);
            setCell(next);
          }}
          disabled={submitted}
        />
        {text.selectedSummary ? (
          <p
            aria-live="polite"
            className="min-h-14 text-xl leading-snug font-bold break-keep text-text-strong"
          >
            {cell ? text.selectedSummary(cell.emotion) : null}
          </p>
        ) : null}
        <Button disabled={!cell || submitted} onClick={handleSubmit}>
          {text.submitLabel}
        </Button>
      </div>
    </main>
  );
}

function isSameCell(a: MoodCell | null, b: MoodCell | null) {
  return a !== null && b !== null && a.row === b.row && a.col === b.col;
}
