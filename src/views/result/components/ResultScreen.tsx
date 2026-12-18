"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import AppHeader from "@/components/AppHeader";
import Button from "@/components/Button";
import { saveText } from "@/constants/flow";
import { resultConfig } from "@/config/result";
import { resultSourceLabels, resultText } from "@/constants/result";
import { routes } from "@/constants/routes";
import { deriveResults } from "@/lib/result/deriveResult";
import { saveResultImage } from "@/lib/result/saveResultImage";
import { shareResult } from "@/lib/result/shareResult";
import {
  clearResult,
  getResultServerSnapshot,
  loadResult,
  subscribeResult,
} from "@/lib/storage/surveySession";
import { returnToStart } from "@/lib/survey/historyMark";

const shareNotices = {
  shared: resultText.sharedNotice,
  copied: resultText.copiedNotice,
  cancelled: "",
  failed: resultText.shareFailedNotice,
} as const;

const imageNotices = {
  saved: resultText.imageSavedNotice,
  opened: resultText.imageOpenedNotice,
  failed: resultText.imageFailedNotice,
} as const;

function waitForPaint() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

/**
 * 결과지(/result). 본조사 응답과 사후 무드미터로 정한 상태 문구(초안)를 보여준다.
 * 공용 기기에서 다음 참여자에게 결과가 남지 않도록 "처음으로"에서 결과 요약을 비운다.
 */
export default function ResultScreen() {
  const router = useRouter();
  const summary = useSyncExternalStore(
    subscribeResult,
    loadResult,
    getResultServerSnapshot,
  );
  const captureRef = useRef<HTMLDivElement>(null);
  const [capturing, setCapturing] = useState(false);
  const [notice, setNotice] = useState("");

  if (!summary) {
    return null;
  }

  const results = deriveResults(summary);
  // 저장 이미지를 만드는 동안에만 설정값에 따라 이름을 뺀다.
  const showName = !capturing || resultConfig.includeNameInImage;
  const title = showName
    ? resultText.titleWithName(summary.participantName)
    : resultText.titleWithoutName;

  async function handleShare() {
    if (!summary) {
      return;
    }
    const outcome = await shareResult(summary.participantName);
    setNotice(shareNotices[outcome]);
  }

  async function handleSaveImage() {
    const node = captureRef.current;
    if (!node || capturing) {
      return;
    }
    setNotice("");
    setCapturing(true);
    await waitForPaint();
    const outcome = await saveResultImage(node);
    setCapturing(false);
    setNotice(imageNotices[outcome]);
  }

  function handleRestart() {
    // 공용 기기에서 다음 참여자에게 이전 결과가 남지 않도록 결과 요약을 비운다.
    clearResult();
    // 조사 시작 시점의 스플래시까지 한 번에 돌아가 뒤로가기에 스플래시가 반복되지 않게 한다.
    // 거리를 알 수 없으면 현재 엔트리를 스플래시로 바꾼다.
    if (!returnToStart()) {
      router.replace(routes.splash);
    }
  }

  return (
    <div className="min-h-dvh bg-surface-muted min-[431px]:px-4 min-[431px]:py-8">
      <main className="pageContainer bg-surface-muted! px-0! pt-[env(safe-area-inset-top)] min-[431px]:min-h-0 min-[431px]:rounded-[var(--radius-card)] min-[431px]:border min-[431px]:border-border min-[431px]:p-4! min-[431px]:shadow-[var(--shadow-card)]">
        <div className="bg-surface pagePaddingX min-[431px]:rounded-t-[var(--radius-card)]">
          <AppHeader />
        </div>
        <div ref={captureRef} className="flex flex-col gap-4 bg-surface-muted">
          <section className="pagePaddingX rounded-b-[var(--radius-card)] bg-surface pt-6 pb-8">
            <h1 className="text-2xl leading-snug font-bold break-keep text-text-strong">
              {title}
            </h1>
            <p className="mt-3 text-base leading-relaxed break-keep whitespace-pre-line text-text-muted">
              {resultText.description}
            </p>
          </section>
          <section className="pagePaddingX flex flex-col gap-8 rounded-[var(--radius-card)] bg-surface py-8">
            {results.map(({ source, state }) => (
              <article key={state.id} className="flex flex-col gap-3">
                {results.length > 1 ? (
                  <p className="text-sm font-medium text-text-muted">
                    {resultSourceLabels[source]}
                  </p>
                ) : null}
                <h2 className="text-lg leading-snug font-bold break-keep text-text-strong">
                  {state.title}
                </h2>
                <p className="text-[15px] leading-relaxed break-keep text-text-muted">
                  {state.body}
                </p>
              </article>
            ))}
            <article className="flex flex-col gap-3">
              <h2 className="text-lg leading-snug font-bold break-keep whitespace-pre-line text-text-strong">
                {resultText.closingTitle}
              </h2>
              <p className="text-[15px] leading-relaxed break-keep text-text-muted">
                {resultText.closingBody}
              </p>
            </article>
          </section>
        </div>
        <div className="pagePaddingX flex flex-col gap-3 pt-6 pb-8 min-[431px]:px-1 min-[431px]:pb-2">
          {resultConfig.showTemporaryNotice ? (
            <p className="text-center text-sm break-keep text-text-muted">
              {resultText.temporaryNotice}
            </p>
          ) : null}
          <div className="flex gap-3">
            <Button variant="secondary" onClick={handleShare}>
              {resultText.shareLabel}
            </Button>
            <Button onClick={handleSaveImage} loading={capturing}>
              {resultText.saveImageLabel}
            </Button>
          </div>
          <p
            role="status"
            className="min-h-5 text-center text-sm break-keep text-text-muted"
          >
            {notice}
          </p>
          <button
            type="button"
            onClick={handleRestart}
            className="mx-auto min-h-11 px-4 text-base font-medium text-text-muted underline underline-offset-4"
          >
            {saveText.restartLabel}
          </button>
        </div>
      </main>
    </div>
  );
}
