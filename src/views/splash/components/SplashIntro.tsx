"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type MouseEvent } from "react";
import { primaryButtonClassName } from "@/components/Button";
import { repeatConfig } from "@/config/survey";
import { repeatSplashText } from "@/constants/history";
import { howToUseText } from "@/constants/prism";
import { routes } from "@/constants/routes";
import { splashText } from "@/constants/splash";
import {
  getDeviceProfileServerSnapshot,
  getTodayCompletedCount,
  loadDeviceProfile,
  resolveNextSessionType,
  subscribeDeviceProfile,
} from "@/lib/storage/deviceHistory";
import { startRepeatSession } from "@/lib/storage/surveySession";
import { markPush } from "@/lib/survey/historyMark";
import HowToUseModal from "./HowToUseModal";

// 새 탭 열기 등 이 탭에서 이동하지 않는 클릭은 push 로 보지 않는다.
function handleStartClick(event: MouseEvent<HTMLAnchorElement>) {
  const isPlainClick =
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey;
  if (isPlainClick) {
    markPush();
  }
}

export default function SplashIntro() {
  const router = useRouter();
  const [guideOpen, setGuideOpen] = useState(false);
  const deviceProfile = useSyncExternalStore(
    subscribeDeviceProfile,
    loadDeviceProfile,
    getDeviceProfileServerSnapshot,
  );

  const todayCount = getTodayCompletedCount(deviceProfile);
  const nextSessionType = resolveNextSessionType(deviceProfile);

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

  return (
    <div className="flex flex-col items-center px-3 text-center text-white">
      <h1 className="text-[28px] leading-snug font-semibold">
        {splashText.introTitleLines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </h1>
      <p className="mt-3 text-base">{splashText.introDescription}</p>

      {deviceProfile ? (
        <>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white">
              {repeatSplashText.todayCountLabel(
                todayCount,
                repeatConfig.dailyRecommendedCount,
              )}
            </span>
            <span className="text-xs text-white/80">
              {repeatSplashText.nextTypeHint[nextSessionType]}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRemeasure}
            className={`${primaryButtonClassName} mt-4`}
          >
            {repeatSplashText.remeasureLabel}
          </button>
          <div className="mt-3 grid w-full grid-cols-2 gap-2.5">
            <Link
              href={routes.history}
              className="flex h-12 items-center justify-center rounded-[var(--radius-button)] border border-white/25 bg-white/10 text-sm font-medium text-white transition-colors hover:bg-white/15 active:scale-[0.99]"
            >
              {repeatSplashText.historyLabel}
            </Link>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="flex h-12 items-center justify-center rounded-[var(--radius-button)] border border-white/25 bg-white/10 text-sm font-medium text-white transition-colors hover:bg-white/15 active:scale-[0.99]"
            >
              {howToUseText.buttonLabel}
            </button>
          </div>
        </>
      ) : (
        <>
          <Link
            href={routes.info}
            onClick={handleStartClick}
            className={`${primaryButtonClassName} mt-8`}
          >
            {splashText.startLabel}
          </Link>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="mt-3 flex h-12 w-full items-center justify-center rounded-[var(--radius-button)] border border-white/25 bg-white/10 text-base font-medium text-white transition-colors hover:bg-white/15 active:scale-[0.99]"
          >
            {howToUseText.buttonLabel}
          </button>
        </>
      )}

      <HowToUseModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
