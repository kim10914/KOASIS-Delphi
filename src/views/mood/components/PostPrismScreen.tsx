"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import AppHeader from "@/components/AppHeader";
import Button from "@/components/Button";
import { prismAxisScores, prismText } from "@/constants/prism";
import { routes } from "@/constants/routes";
import {
  getEmotionById,
  getMoreQuadrantEmotions,
  getNearbyEmotions,
  getPrismQuadrant,
  isPostPrismCheck,
} from "@/lib/prism/prismRecommend";
import { loadSession, savePostPrism } from "@/lib/storage/surveySession";
import { markPush } from "@/lib/survey/historyMark";
import type {
  PrismAxisScore,
  PrismEmotion,
  PrismSelectionMethod,
} from "@/types/survey";
import PrismGrid8x8 from "./PrismGrid8x8";
import PrismQuadrantZoom from "./PrismQuadrantZoom";
import PrismSearchPanel from "./PrismSearchPanel";

type PrismStep = "axes" | "nearby" | "search";

function AxisScoreRow({
  label,
  minLabel,
  maxLabel,
  value,
  onChange,
}: {
  label: string;
  minLabel: string;
  maxLabel: string;
  value: PrismAxisScore | null;
  onChange: (score: PrismAxisScore) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-text-strong">{label}</p>
      <div
        role="radiogroup"
        aria-label={label}
        className="grid grid-cols-8 gap-1"
      >
        {prismAxisScores.map((score) => {
          const isSelected = value === score;
          return (
            <button
              key={score}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(score)}
              className={`flex h-10 items-center justify-center rounded-lg border text-sm font-semibold transition-colors ${
                isSelected
                  ? "border-text-strong bg-text-strong text-surface"
                  : "border-border bg-surface text-text-strong hover:bg-surface-muted"
              }`}
            >
              {score}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between text-xs text-text-muted">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}

/**
 * 사후 8x8 레이어드 프리즘(/mood/post).
 * 1) 기분(0-7)·에너지(0-7) 두 축 원점수 선택 및 8x8 위치 표시
 * 2) 같은 사분면 주변 정서 최대 8개 확대 + 더 보기(같은 사분면)
 * 3) 전체 단어 검색(사분면 무관) · 직접 입력(정서 ID 미부여) · 정서 미선택 저장
 */
export default function PostPrismScreen() {
  const router = useRouter();
  const initialPost = useMemo(() => {
    const post = loadSession()?.postMood;
    return isPostPrismCheck(post) ? post : null;
  }, []);

  const [step, setStep] = useState<PrismStep>("axes");
  const [valence, setValence] = useState<PrismAxisScore | null>(
    initialPost?.valenceScore ?? null,
  );
  const [energy, setEnergy] = useState<PrismAxisScore | null>(
    initialPost?.energyScore ?? null,
  );
  const [showMore, setShowMore] = useState(false);
  const [selectedEmotionId, setSelectedEmotionId] = useState<string | null>(
    initialPost?.emotionId ?? null,
  );
  const [selectedMethod, setSelectedMethod] =
    useState<PrismSelectionMethod | null>(initialPost?.selectionMethod ?? null);

  const hasBothAxes = valence !== null && energy !== null;
  const quadrant = useMemo(
    () => (hasBothAxes ? getPrismQuadrant(valence, energy) : null),
    [hasBothAxes, valence, energy],
  );
  const nearby = useMemo(
    () => (hasBothAxes ? getNearbyEmotions(valence, energy, 8) : []),
    [hasBothAxes, valence, energy],
  );
  const moreInQuadrant = useMemo(
    () => (hasBothAxes ? getMoreQuadrantEmotions(valence, energy, 8) : []),
    [hasBothAxes, valence, energy],
  );

  function commitAndProceed(payload: {
    selectionMethod: PrismSelectionMethod;
    emotionId: string | null;
    emotion: string | null;
    customEmotion: string | null;
  }) {
    if (valence === null || energy === null || quadrant === null) {
      return;
    }
    savePostPrism({
      quadrant,
      valenceScore: valence,
      energyScore: energy,
      selectionMethod: payload.selectionMethod,
      emotionId: payload.emotionId,
      emotion: payload.emotion,
      customEmotion: payload.customEmotion,
      checkedAt: new Date().toISOString(),
    });
    markPush();
    router.push(routes.loading);
  }

  function handleAxisChange(
    nextValence: PrismAxisScore | null,
    nextEnergy: PrismAxisScore | null,
  ) {
    if (nextValence !== valence || nextEnergy !== energy) {
      setValence(nextValence);
      setEnergy(nextEnergy);
      setSelectedEmotionId(null);
      setSelectedMethod(null);
      setShowMore(false);
    }
  }

  function handleSelectFromList(emotionId: string, method: "nearby" | "more") {
    setSelectedEmotionId(emotionId);
    setSelectedMethod(method);
  }

  const resolvedNearbyMethod: "nearby" | "more" | null = useMemo(() => {
    if (!selectedEmotionId) {
      return null;
    }
    if (nearby.some((item) => item.emotion.id === selectedEmotionId)) {
      return "nearby";
    }
    if (moreInQuadrant.some((item) => item.emotion.id === selectedEmotionId)) {
      return "more";
    }
    return null;
  }, [selectedEmotionId, nearby, moreInQuadrant]);

  function handleConfirmSelected() {
    if (!selectedEmotionId || !resolvedNearbyMethod) {
      return;
    }
    const emotion = getEmotionById(selectedEmotionId);
    if (!emotion) {
      return;
    }
    commitAndProceed({
      selectionMethod: resolvedNearbyMethod,
      emotionId: emotion.id,
      emotion: emotion.label,
      customEmotion: null,
    });
  }

  function handleSaveSearchEmotion(emotion: PrismEmotion) {
    commitAndProceed({
      selectionMethod: "search",
      emotionId: emotion.id,
      emotion: emotion.label,
      customEmotion: null,
    });
  }

  function handleSaveCustomEmotion(customText: string) {
    commitAndProceed({
      selectionMethod: "custom",
      emotionId: null,
      emotion: customText,
      customEmotion: customText,
    });
  }

  function handleSaveNone() {
    commitAndProceed({
      selectionMethod: "none",
      emotionId: null,
      emotion: null,
      customEmotion: null,
    });
  }

  const selectedEmotionObj = getEmotionById(selectedEmotionId);

  return (
    <main className="pageContainer pt-[env(safe-area-inset-top)]">
      <AppHeader />
      <div className="flex flex-1 flex-col gap-5 pt-4 pb-8">
        {step === "axes" ? (
          <>
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold text-text-muted">
                {prismText.stepSelectLabel}
              </p>
              <h1 className="text-2xl leading-snug font-bold text-text-strong">
                {prismText.selectTitle}
              </h1>
              <p className="text-sm text-text-muted">
                {prismText.selectDescription}
              </p>
            </div>

            <AxisScoreRow
              label={prismText.valenceQuestion}
              minLabel={prismText.valenceMin}
              maxLabel={prismText.valenceMax}
              value={valence}
              onChange={(score) => handleAxisChange(score, energy)}
            />

            <AxisScoreRow
              label={prismText.energyQuestion}
              minLabel={prismText.energyMin}
              maxLabel={prismText.energyMax}
              value={energy}
              onChange={(score) => handleAxisChange(valence, score)}
            />

            <PrismGrid8x8
              valence={valence}
              energy={energy}
              onSelectCell={(x, y) => handleAxisChange(x, y)}
            />

            {!hasBothAxes ? (
              <p className="text-center text-sm text-text-muted">
                {prismText.axisHelper}
              </p>
            ) : null}

            <div className="mt-auto pt-2">
              <Button
                disabled={!hasBothAxes}
                onClick={() => {
                  setStep("nearby");
                  setShowMore(false);
                }}
              >
                {prismText.openNearbyButton}
              </Button>
            </div>
          </>
        ) : null}

        {step === "nearby" && hasBothAxes && quadrant ? (
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1">
                <p className="text-xs font-semibold text-text-muted">
                  {prismText.stepNearbyLabel}
                </p>
                <h1 className="text-2xl leading-snug font-bold text-text-strong">
                  {prismText.nearbyTitle}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setStep("axes")}
                className="min-h-10 shrink-0 text-xs font-medium text-text-muted underline underline-offset-4"
              >
                {prismText.backToAxesButton}
              </button>
            </div>

            <PrismQuadrantZoom
              quadrant={quadrant}
              valence={valence}
              energy={energy}
              candidates={nearby}
              selectedEmotionId={selectedEmotionId}
              onSelectEmotion={(id) => handleSelectFromList(id, "nearby")}
            />

            <p className="text-sm font-medium text-text-muted">
              {prismText.nearbyGuide}
            </p>

            <div className="grid grid-cols-2 gap-2">
              {nearby.map(({ emotion }) => {
                const isSelected = selectedEmotionId === emotion.id;
                return (
                  <button
                    key={emotion.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectFromList(emotion.id, "nearby")}
                    className={`min-h-11 rounded-[var(--radius-input)] border px-3 py-2 text-left text-sm font-medium break-keep transition-colors ${
                      isSelected
                        ? "border-text-strong bg-text-strong text-surface"
                        : "border-border bg-surface text-text-strong hover:bg-surface-muted"
                    }`}
                  >
                    {emotion.label}
                  </button>
                );
              })}
            </div>

            {showMore ? (
              <div className="flex flex-col gap-2 pt-1">
                <p className="text-xs font-semibold text-text-muted">
                  {prismText.moreSectionTitle}
                </p>
                <div className="grid max-h-60 grid-cols-2 gap-2 overflow-y-auto pr-1">
                  {moreInQuadrant.map(({ emotion }) => {
                    const isSelected = selectedEmotionId === emotion.id;
                    return (
                      <button
                        key={emotion.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectFromList(emotion.id, "more")}
                        className={`min-h-11 rounded-[var(--radius-input)] border px-3 py-2 text-left text-sm font-medium break-keep transition-colors ${
                          isSelected
                            ? "border-text-strong bg-text-strong text-surface"
                            : "border-border bg-surface text-text-strong hover:bg-surface-muted"
                        }`}
                      >
                        {emotion.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-2.5 pt-2">
              {selectedEmotionObj && resolvedNearbyMethod ? (
                <Button onClick={handleConfirmSelected}>
                  {`${selectedEmotionObj.label} · ${prismText.saveSelectedButton}`}
                </Button>
              ) : null}
              <Button
                variant="secondary"
                onClick={() => setShowMore((prev) => !prev)}
              >
                {showMore ? prismText.moreHideButton : prismText.moreButton}
              </Button>
              <Button variant="secondary" onClick={() => setStep("search")}>
                {prismText.openSearchButton}
              </Button>
            </div>
          </>
        ) : null}

        {step === "search" && hasBothAxes ? (
          <PrismSearchPanel
            initialEmotion={
              selectedMethod === "search" ? selectedEmotionObj : null
            }
            initialCustomText={initialPost?.customEmotion ?? ""}
            onSaveSearchEmotion={handleSaveSearchEmotion}
            onSaveCustomEmotion={handleSaveCustomEmotion}
            onSaveNone={handleSaveNone}
            onBack={() => setStep("nearby")}
          />
        ) : null}
      </div>
    </main>
  );
}
