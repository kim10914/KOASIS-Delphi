"use client";

import Link from "next/link";
import { useState, type MouseEvent } from "react";
import { primaryButtonClassName } from "@/components/Button";
import { howToUseText } from "@/constants/prism";
import { routes } from "@/constants/routes";
import { splashText } from "@/constants/splash";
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
  const [guideOpen, setGuideOpen] = useState(false);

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
      <HowToUseModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
