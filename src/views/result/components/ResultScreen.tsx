"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import AppHeader from "@/components/AppHeader";
import Button from "@/components/Button";
import { resultConfig } from "@/config/result";
import { saveText } from "@/constants/flow";
import { historyText } from "@/constants/history";
import { emotionReportText } from "@/constants/prism";
import { resultSourceLabels, resultText } from "@/constants/result";
import { routes } from "@/constants/routes";
import { getEmotionById, isPostPrismCheck } from "@/lib/prism/prismRecommend";
import { deriveResults } from "@/lib/result/deriveResult";
import { saveResultImage } from "@/lib/result/saveResultImage";
import { shareResult } from "@/lib/result/shareResult";
import {
  getDeviceProfileServerSnapshot,
  loadDeviceProfile,
  subscribeDeviceProfile,
} from "@/lib/storage/deviceHistory";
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
 * 결과 화면(/result).
 * - 사후 8x8 레이어드 프리즘 응답이면 선택한 정서 ID의 정서리포트를 표시한다(진단·해석 아님).
 * - 이전 6x6 사후 무드미터 요약(하위 호환)이면 기존 상태 문구를 표시한다.
 */
export default function ResultScreen() {
  const router = useRouter();
  const summary = useSyncExternalStore(
    subscribeResult,
    loadResult,
    getResultServerSnapshot,
  );
  const deviceProfile = useSyncExternalStore(
    subscribeDeviceProfile,
    loadDeviceProfile,
    getDeviceProfileServerSnapshot,
  );
  const captureRef = useRef<HTMLDivElement>(null);
  const [capturing, setCapturing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [notice, setNotice] = useState("");

  if (!summary) {
    return null;
  }

  const prismPost = isPostPrismCheck(summary.postMood)
    ? summary.postMood
    : null;
  const prismEmotion = prismPost ? getEmotionById(prismPost.emotionId) : null;
  const legacyResults = prismPost ? [] : deriveResults(summary);

  const showName = !capturing || resultConfig.includeNameInImage;
  const legacyTitle = showName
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
    clearResult();
    if (!returnToStart()) {
      router.replace(routes.splash);
    }
  }

  const hasExtendedDetails =
    prismEmotion !== null &&
    Boolean(
      prismEmotion.signals ||
      prismEmotion.situations ||
      prismEmotion.action ||
      prismEmotion.similar,
    );

  return (
    <div className="min-h-dvh bg-surface-muted min-[431px]:px-4 min-[431px]:py-8">
      <main className="pageContainer bg-surface-muted! px-0! pt-[env(safe-area-inset-top)] min-[431px]:min-h-0 min-[431px]:rounded-[var(--radius-card)] min-[431px]:border min-[431px]:border-border min-[431px]:p-4! min-[431px]:shadow-[var(--shadow-card)]">
        <div className="bg-surface pagePaddingX min-[431px]:rounded-t-[var(--radius-card)]">
          <AppHeader />
        </div>

        <div ref={captureRef} className="flex flex-col gap-4 bg-surface-muted">
          {prismPost ? (
            <>
              <section className="pagePaddingX rounded-b-[var(--radius-card)] bg-surface pt-6 pb-8">
                <p className="text-xs font-semibold text-text-muted">
                  {emotionReportText.stepLabel}
                </p>
                <h1 className="mt-1 text-2xl leading-snug font-bold break-keep text-text-strong">
                  {emotionReportText.pageTitle}
                </h1>
                {showName ? (
                  <p className="mt-2 text-sm text-text-muted">
                    {`${summary.participantName} 님이 선택한 마음`}
                  </p>
                ) : null}
              </section>

              {prismEmotion ? (
                <section className="pagePaddingX flex flex-col gap-6 rounded-[var(--radius-card)] bg-surface py-8">
                  <h2 className="text-2xl leading-snug font-bold text-text-strong">
                    {prismEmotion.label}
                  </h2>

                  <article className="flex flex-col gap-2">
                    <h3 className="text-base font-bold text-text-strong">
                      {emotionReportText.summaryHeading}
                    </h3>
                    <p className="text-[15px] leading-relaxed break-keep whitespace-pre-line text-text-muted">
                      {prismEmotion.summary}
                    </p>
                  </article>

                  {prismEmotion.question ? (
                    <article className="flex flex-col gap-2">
                      <h3 className="text-base font-bold text-text-strong">
                        {emotionReportText.questionHeading}
                      </h3>
                      <p className="text-[15px] leading-relaxed break-keep whitespace-pre-line text-text-muted">
                        {prismEmotion.question}
                      </p>
                    </article>
                  ) : null}

                  {expanded ? (
                    <div className="flex flex-col gap-6 border-t border-border pt-6">
                      {prismEmotion.signals ? (
                        <article className="flex flex-col gap-2">
                          <h3 className="text-base font-bold text-text-strong">
                            {emotionReportText.signalsHeading}
                          </h3>
                          <p className="text-[15px] leading-relaxed break-keep whitespace-pre-line text-text-muted">
                            {prismEmotion.signals}
                          </p>
                        </article>
                      ) : null}
                      {prismEmotion.situations ? (
                        <article className="flex flex-col gap-2">
                          <h3 className="text-base font-bold text-text-strong">
                            {emotionReportText.situationsHeading}
                          </h3>
                          <p className="text-[15px] leading-relaxed break-keep whitespace-pre-line text-text-muted">
                            {prismEmotion.situations}
                          </p>
                        </article>
                      ) : null}
                      {prismEmotion.action ? (
                        <article className="flex flex-col gap-2">
                          <h3 className="text-base font-bold text-text-strong">
                            {emotionReportText.actionHeading}
                          </h3>
                          <p className="text-[15px] leading-relaxed break-keep whitespace-pre-line text-text-muted">
                            {prismEmotion.action}
                          </p>
                        </article>
                      ) : null}
                      {prismEmotion.similar ? (
                        <article className="flex flex-col gap-2">
                          <h3 className="text-base font-bold text-text-strong">
                            {emotionReportText.similarHeading}
                          </h3>
                          <p className="text-[15px] leading-relaxed break-keep whitespace-pre-line text-text-muted">
                            {prismEmotion.similar}
                          </p>
                        </article>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              ) : prismPost.selectionMethod === "custom" &&
                prismPost.customEmotion ? (
                <section className="pagePaddingX flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface py-8">
                  <p className="text-sm font-medium text-text-muted">
                    {emotionReportText.customTitle}
                  </p>
                  <h2 className="text-2xl font-bold break-keep text-text-strong">
                    {prismPost.customEmotion}
                  </h2>
                  <p className="text-[15px] leading-relaxed break-keep text-text-muted">
                    {emotionReportText.customDescription}
                  </p>
                </section>
              ) : (
                <section className="pagePaddingX flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface py-8">
                  <h2 className="text-xl font-bold text-text-strong">
                    {emotionReportText.noneTitle}
                  </h2>
                  <p className="text-[15px] leading-relaxed break-keep text-text-muted">
                    {emotionReportText.noneDescription}
                  </p>
                </section>
              )}
            </>
          ) : (
            <>
              <section className="pagePaddingX rounded-b-[var(--radius-card)] bg-surface pt-6 pb-8">
                <h1 className="text-2xl leading-snug font-bold break-keep text-text-strong">
                  {legacyTitle}
                </h1>
                <p className="mt-3 text-base leading-relaxed break-keep whitespace-pre-line text-text-muted">
                  {resultText.description}
                </p>
              </section>
              <section className="pagePaddingX flex flex-col gap-8 rounded-[var(--radius-card)] bg-surface py-8">
                {legacyResults.map(({ source, state }) => (
                  <article key={state.id} className="flex flex-col gap-3">
                    {legacyResults.length > 1 ? (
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
            </>
          )}
        </div>

        <div className="pagePaddingX flex flex-col gap-3 pt-6 pb-8 min-[431px]:px-1 min-[431px]:pb-2">
          {prismPost && hasExtendedDetails ? (
            <Button
              variant="secondary"
              onClick={() => setExpanded((prev) => !prev)}
            >
              {expanded
                ? emotionReportText.collapseButton
                : emotionReportText.moreButton}
            </Button>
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

          {deviceProfile ? (
            <Button
              variant="secondary"
              onClick={() => router.push(routes.history)}
            >
              {historyText.resultHistoryButtonLabel}
            </Button>
          ) : null}

          <Button onClick={handleRestart}>
            {prismPost
              ? emotionReportText.completeButton
              : saveText.restartLabel}
          </Button>
        </div>
      </main>
    </div>
  );
}
