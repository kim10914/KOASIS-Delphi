"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import AppHeader from "@/components/AppHeader";
import Button from "@/components/Button";
import Modal from "@/components/Modal";
import { repeatConfig } from "@/config/survey";
import { historyText, repeatSplashText } from "@/constants/history";
import { emotionReportText } from "@/constants/prism";
import { routes } from "@/constants/routes";
import { getEmotionById } from "@/lib/prism/prismRecommend";
import {
  clearDeviceProfile,
  formatDateHeadingKorean,
  formatDateTimeKorean,
  formatDurationKorean,
  formatTimeKorean,
  getDeviceProfileServerSnapshot,
  getKstDateKey,
  getTodayCompletedCount,
  groupHistoryByDate,
  loadDeviceProfile,
  resolveNextSessionType,
  subscribeDeviceProfile,
} from "@/lib/storage/deviceHistory";
import {
  clearResult,
  clearSession,
  startRepeatSession,
} from "@/lib/storage/surveySession";
import { markPush } from "@/lib/survey/historyMark";
import type { DeviceHistoryEntry, MoodQuadrant } from "@/types/survey";

const quadrantDotClassName: Record<MoodQuadrant, string> = {
  highEnergyNegative: "bg-[#e37d7d]",
  highEnergyPositive: "bg-[#f0c766]",
  lowEnergyNegative: "bg-[#8aaad1]",
  lowEnergyPositive: "bg-[#82ba93]",
};

function getEntryTitle(entry: DeviceHistoryEntry): string {
  if (entry.selectionMethod === "custom" && entry.customEmotion) {
    return entry.customEmotion;
  }
  if (entry.emotion) {
    return entry.emotion;
  }
  return historyText.unselectedEmotionLabel;
}

export default function HistoryScreen() {
  const router = useRouter();
  const deviceProfile = useSyncExternalStore(
    subscribeDeviceProfile,
    loadDeviceProfile,
    getDeviceProfileServerSnapshot,
  );
  const [selectedEntry, setSelectedEntry] = useState<DeviceHistoryEntry | null>(
    null,
  );
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const todayCount = getTodayCompletedCount(deviceProfile);
  const nextSessionType = resolveNextSessionType(deviceProfile);
  const grouped = useMemo(
    () => (deviceProfile ? groupHistoryByDate(deviceProfile.history) : []),
    [deviceProfile],
  );

  const [{ todayKey, yesterdayKey }] = useState(() => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86_400_000);
    return {
      todayKey: getKstDateKey(now),
      yesterdayKey: getKstDateKey(yesterday),
    };
  });

  const selectedEmotion = selectedEntry
    ? getEmotionById(selectedEntry.emotionId)
    : null;

  function handleRemeasure() {
    if (!deviceProfile) {
      markPush();
      router.push(routes.info);
      return;
    }
    startRepeatSession(deviceProfile, nextSessionType);
    markPush();
    router.push(
      nextSessionType === "quick_mood" ? routes.moodPost : routes.moodPre,
    );
  }

  function handleConfirmDelete() {
    clearDeviceProfile();
    clearSession();
    clearResult();
    setSelectedEntry(null);
    setDeleteModalOpen(false);
    setNotice(historyText.deletedNotice);
  }

  return (
    <div className="min-h-dvh bg-surface-muted min-[431px]:px-4 min-[431px]:py-8">
      <main className="pageContainer bg-surface-muted! px-0! pt-[env(safe-area-inset-top)] min-[431px]:min-h-0 min-[431px]:rounded-[var(--radius-card)] min-[431px]:border min-[431px]:border-border min-[431px]:p-4! min-[431px]:shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between bg-surface pagePaddingX min-[431px]:rounded-t-[var(--radius-card)]">
          <AppHeader />
          <Link
            href={routes.splash}
            className="text-sm font-medium text-text-muted underline underline-offset-4"
          >
            {historyText.backHomeLabel}
          </Link>
        </div>

        <div className="flex flex-1 flex-col gap-4 bg-surface-muted pb-8 min-[431px]:pb-2">
          <section className="pagePaddingX flex flex-col gap-3 rounded-b-[var(--radius-card)] bg-surface pb-6">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-2xl leading-snug font-bold text-text-strong">
                {historyText.pageTitle}
              </h1>
              {deviceProfile ? (
                <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-text-strong">
                  {repeatSplashText.todayCountLabel(
                    todayCount,
                    repeatConfig.dailyRecommendedCount,
                  )}
                </span>
              ) : null}
            </div>
            <p className="text-sm leading-relaxed break-keep text-text-muted">
              {historyText.pageDescription}
            </p>
            {deviceProfile ? (
              <div className="mt-1 flex flex-col gap-2">
                <Button onClick={handleRemeasure}>
                  {historyText.remeasureLabel}
                </Button>
                <p className="text-center text-xs text-text-muted">
                  {repeatSplashText.nextTypeHint[nextSessionType]}
                </p>
              </div>
            ) : null}
          </section>

          {notice ? (
            <p
              role="status"
              className="pagePaddingX text-center text-sm font-medium break-keep text-text-strong"
            >
              {notice}
            </p>
          ) : null}

          {!deviceProfile || grouped.length === 0 ? (
            <section className="pagePaddingX flex flex-col items-center gap-3 rounded-[var(--radius-card)] bg-surface py-10 text-center">
              <h2 className="text-lg font-bold text-text-strong">
                {historyText.emptyTitle}
              </h2>
              <p className="text-sm leading-relaxed break-keep text-text-muted">
                {historyText.emptyDescription}
              </p>
              <div className="mt-2 w-full">
                <Button onClick={handleRemeasure}>
                  {deviceProfile
                    ? historyText.remeasureLabel
                    : historyText.emptyStartLabel}
                </Button>
              </div>
            </section>
          ) : (
            <div className="flex flex-col gap-4">
              {grouped.map((group) => {
                const dayBadge =
                  group.dateKey === todayKey
                    ? historyText.todayBadge
                    : group.dateKey === yesterdayKey
                      ? historyText.yesterdayBadge
                      : null;
                return (
                  <section
                    key={group.dateKey}
                    className="pagePaddingX flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface py-5"
                  >
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-text-strong">
                        {formatDateHeadingKorean(group.dateKey)}
                      </h2>
                      {dayBadge ? (
                        <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-text-strong">
                          {dayBadge}
                        </span>
                      ) : null}
                    </div>
                    <ul className="flex flex-col gap-2.5">
                      {group.entries.map((entry) => (
                        <li key={entry.sessionId}>
                          <button
                            type="button"
                            onClick={() => setSelectedEntry(entry)}
                            className="flex w-full items-center justify-between gap-3 rounded-[var(--radius-input)] border border-border bg-surface-muted/40 px-4 py-3.5 text-left transition-colors hover:bg-surface-muted active:scale-[0.99]"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                aria-hidden="true"
                                className={`h-3 w-3 shrink-0 rounded-full ${quadrantDotClassName[entry.quadrant]}`}
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="truncate text-[15px] font-semibold text-text-strong">
                                    {getEntryTitle(entry)}
                                  </span>
                                  {entry.selectionMethod === "custom" ? (
                                    <span className="rounded bg-surface px-1.5 py-0.5 text-[11px] font-medium text-text-muted">
                                      {historyText.customEmotionBadge}
                                    </span>
                                  ) : null}
                                </div>
                                <p className="mt-0.5 text-xs text-text-muted">
                                  {formatTimeKorean(entry.completedAt)} ·{" "}
                                  {historyText.durationPrefix}{" "}
                                  {formatDurationKorean(entry.durationMs)}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-text-muted">
                              {historyText.sessionTypeLabels[entry.sessionType]}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}

          <section className="pagePaddingX flex flex-col gap-2 rounded-[var(--radius-card)] bg-surface py-5">
            <h2 className="text-sm font-bold text-text-strong">
              {historyText.safariNoticeTitle}
            </h2>
            <ul className="flex list-disc flex-col gap-1.5 pl-4 text-xs leading-relaxed text-text-muted">
              {historyText.safariNoticeItems.map((item) => (
                <li key={item} className="break-keep">
                  {item}
                </li>
              ))}
            </ul>
          </section>

          {deviceProfile ? (
            <div className="pagePaddingX pt-1">
              <Button
                variant="secondary"
                onClick={() => setDeleteModalOpen(true)}
              >
                {historyText.deleteSectionButton}
              </Button>
            </div>
          ) : null}
        </div>
      </main>

      <Modal
        open={selectedEntry !== null}
        onClose={() => setSelectedEntry(null)}
        title={selectedEntry ? getEntryTitle(selectedEntry) : ""}
      >
        {selectedEntry ? (
          <div className="mt-4 flex flex-col gap-4 text-left">
            <dl className="grid grid-cols-3 gap-2 rounded-[var(--radius-input)] bg-surface-muted p-3 text-xs">
              <div>
                <dt className="text-text-muted">
                  {historyText.detailMeasuredAtLabel}
                </dt>
                <dd className="mt-0.5 font-semibold break-keep text-text-strong">
                  {formatDateTimeKorean(selectedEntry.completedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-text-muted">
                  {historyText.detailDurationLabel}
                </dt>
                <dd className="mt-0.5 font-semibold text-text-strong">
                  {formatDurationKorean(selectedEntry.durationMs)}
                </dd>
              </div>
              <div>
                <dt className="text-text-muted">
                  {historyText.detailTypeLabel}
                </dt>
                <dd className="mt-0.5 font-semibold text-text-strong">
                  {historyText.sessionTypeLabels[selectedEntry.sessionType]}
                </dd>
              </div>
            </dl>

            {selectedEmotion ? (
              <div className="flex flex-col gap-4">
                <div>
                  <h3 className="text-sm font-bold text-text-strong">
                    {emotionReportText.summaryHeading}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed break-keep text-text-muted">
                    {selectedEmotion.summary}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text-strong">
                    {emotionReportText.questionHeading}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed break-keep text-text-muted">
                    {selectedEmotion.question}
                  </p>
                </div>
                {selectedEmotion.signals ? (
                  <div>
                    <h3 className="text-sm font-bold text-text-strong">
                      {emotionReportText.signalsHeading}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed break-keep text-text-muted">
                      {selectedEmotion.signals}
                    </p>
                  </div>
                ) : null}
                {selectedEmotion.situations ? (
                  <div>
                    <h3 className="text-sm font-bold text-text-strong">
                      {emotionReportText.situationsHeading}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed break-keep text-text-muted">
                      {selectedEmotion.situations}
                    </p>
                  </div>
                ) : null}
                {selectedEmotion.action ? (
                  <div>
                    <h3 className="text-sm font-bold text-text-strong">
                      {emotionReportText.actionHeading}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed break-keep text-text-muted">
                      {selectedEmotion.action}
                    </p>
                  </div>
                ) : null}
                {selectedEmotion.similar ? (
                  <div>
                    <h3 className="text-sm font-bold text-text-strong">
                      {emotionReportText.similarHeading}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed break-keep text-text-muted">
                      {selectedEmotion.similar}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="text-sm leading-relaxed break-keep text-text-muted">
                {selectedEntry.selectionMethod === "custom"
                  ? historyText.detailCustomDescription
                  : historyText.detailNoneDescription}
              </p>
            )}

            <div className="mt-2">
              <Button onClick={() => setSelectedEntry(null)}>
                {historyText.detailModalCloseLabel}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={historyText.deleteModalTitle}
      >
        <p className="mt-3 text-left text-sm leading-relaxed break-keep text-text-muted">
          {historyText.deleteModalDescription}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
            {historyText.deleteModalCancel}
          </Button>
          <Button onClick={handleConfirmDelete}>
            {historyText.deleteModalConfirm}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
