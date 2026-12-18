"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import AppHeader from "@/components/AppHeader";
import { getImageSrc } from "@/constants/images";
import { routes } from "@/constants/routes";
import { testFinishDelayMs } from "@/constants/test";
import {
  getSessionServerSnapshot,
  loadSession,
  submitImageResponse,
  subscribeSession,
} from "@/lib/storage/surveySession";
import type { ImageResponseInput } from "@/lib/storage/surveySession";
import TestProgress from "./TestProgress";
import TestQuestion from "./TestQuestion";

export default function TestScreen() {
  const router = useRouter();
  const session = useSyncExternalStore(
    subscribeSession,
    loadSession,
    getSessionServerSnapshot,
  );
  const order = session?.imageOrder ?? [];
  const index = session?.responses.length ?? 0;
  // 마지막 응답 후 완료 화면으로 넘어가기 전까지는 마지막 질문을 유지해 버튼 잠금을 보여준다.
  const [isFinishing, setIsFinishing] = useState(false);
  const finishTimerRef = useRef<number | null>(null);
  const currentImageId =
    order[index] ?? (isFinishing ? (order[order.length - 1] ?? null) : null);
  const nextImageId = order[index + 1] ?? null;
  const isLast = order.length > 0 && index + 1 >= order.length;
  const percent =
    order.length === 0 ? 0 : Math.round((index / order.length) * 100);

  // 다음 이미지를 미리 받아 두어 전환 시 로딩 대기를 줄인다.
  useEffect(() => {
    if (nextImageId) {
      new window.Image().src = getImageSrc(nextImageId);
    }
  }, [nextImageId]);

  useEffect(
    () => () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    },
    [],
  );

  function handleSubmit(input: ImageResponseInput) {
    // 응답 저장은 이동 전에 확정한다.
    submitImageResponse(input);
    if (!isLast) {
      return;
    }
    // 이전 이미지로 돌아갈 수 없도록 히스토리를 남기지 않는다.
    const goDone = () => router.replace(routes.done);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      goDone();
      return;
    }
    // 진행 바가 100%로 차는 것을 잠시 보여준 뒤 이동한다.
    setIsFinishing(true);
    finishTimerRef.current = window.setTimeout(goDone, testFinishDelayMs);
  }

  return (
    <div className="min-h-dvh bg-surface-muted min-[431px]:px-4 min-[431px]:py-6">
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-3 min-[431px]:min-h-0 min-[431px]:rounded-[var(--radius-card)] min-[431px]:border min-[431px]:border-border min-[431px]:p-4 min-[431px]:shadow-[var(--shadow-card)]">
        <div className="rounded-b-3xl bg-surface pagePaddingX pt-[env(safe-area-inset-top)] min-[431px]:rounded-3xl">
          <AppHeader />
          <div className="pt-3">
            <TestProgress percent={percent} />
          </div>
        </div>
        <div className="flex-1 rounded-t-3xl bg-surface pagePaddingX pt-6 pb-[env(safe-area-inset-bottom)] min-[431px]:rounded-3xl min-[431px]:pb-6">
          {currentImageId ? (
            <TestQuestion
              key={currentImageId}
              imageId={currentImageId}
              isLast={isLast}
              onSubmit={handleSubmit}
            />
          ) : null}
        </div>
      </main>
    </div>
  );
}
