"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { pwaConfig, type InAppBrowserKind } from "@/constants/pwaInstall";
import {
  detectInAppBrowser,
  isAndroid,
  isIos,
  isMobileDevice,
  isStandalone,
} from "./environment";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type PwaInstallState = {
  // 모바일 웹 브라우저이면서 아직 설치되지 않았고, 현재 탭에서 닫지 않은 경우에만 true
  canPrompt: boolean;
  isIosDevice: boolean;
  isAndroidDevice: boolean;
  // 카카오톡 등 인앱 브라우저이면 종류, 아니면 null
  inAppBrowser: InAppBrowserKind | null;
  // 네이티브 설치 프롬프트(beforeinstallprompt)를 쓸 수 있는지
  hasNativePrompt: boolean;
  // 네이티브 프롬프트를 띄웠으면 true. 신호가 짧은 시간 안에 오지 않으면 false (글 안내로 대체)
  // shouldContinue 가 false 를 돌려주면(대기 중 모달이 닫힘 등) 프롬프트를 띄우지 않는다.
  promptInstall: (shouldContinue?: () => boolean) => Promise<boolean>;
  dismissPrompt: () => void;
};

const subscribeNoop = () => () => {};

function getInitialPromptEligibility(): boolean {
  return isMobileDevice() && !isStandalone();
}

function getSessionDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(pwaConfig.dismissedSessionKey) === "1";
  } catch {
    return false;
  }
}

/**
 * 설치 유도 노출 조건과 플랫폼별 설치 동작을 제공한다.
 * beforeinstallprompt는 스플래시 중에 발생할 수 있으므로 스플래시 최상단에서 호출한다.
 * 같은 탭 내 재노출을 막기 위해 닫기 여부는 sessionStorage에만 기록한다.
 */
export function usePwaInstall(): PwaInstallState {
  const isEligibleDevice = useSyncExternalStore(
    subscribeNoop,
    getInitialPromptEligibility,
    () => false,
  );
  const isIosDevice = useSyncExternalStore(subscribeNoop, isIos, () => false);
  const isAndroidDevice = useSyncExternalStore(
    subscribeNoop,
    isAndroid,
    () => false,
  );
  const inAppBrowser = useSyncExternalStore(
    subscribeNoop,
    detectInAppBrowser,
    () => null,
  );
  const initialDismissed = useSyncExternalStore(
    subscribeNoop,
    getSessionDismissed,
    () => false,
  );

  const [isInstalled, setIsInstalled] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  // 이벤트 리스너와 대기 중인 promptInstall 이 같은 이벤트를 볼 수 있게 ref 로도 둔다.
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const promptWaitersRef = useRef<Array<() => void>>([]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      deferredPromptRef.current = promptEvent;
      setDeferredPrompt(promptEvent);
      promptWaitersRef.current.forEach((wake) => wake());
      promptWaitersRef.current = [];
    };
    const handleInstalled = () => {
      deferredPromptRef.current = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const dismissPrompt = useCallback(() => {
    setIsDismissed(true);
    try {
      window.sessionStorage.setItem(pwaConfig.dismissedSessionKey, "1");
    } catch {
      // sessionStorage가 차단된 환경에서도 닫기 동작은 유지한다.
    }
  }, []);

  // 신호가 아직 없으면 제한 시간 동안 기다린다. 사용자 활성화(탭)는 몇 초간 유지되어 prompt() 호출이 가능하다.
  const waitForPrompt = useCallback(
    () =>
      new Promise<BeforeInstallPromptEvent | null>((resolve) => {
        if (deferredPromptRef.current) {
          resolve(deferredPromptRef.current);
          return;
        }
        const finish = () => {
          window.clearTimeout(timerId);
          resolve(deferredPromptRef.current);
        };
        const timerId = window.setTimeout(() => {
          promptWaitersRef.current = promptWaitersRef.current.filter(
            (wake) => wake !== finish,
          );
          finish();
        }, pwaConfig.nativePromptWaitMs);
        promptWaitersRef.current.push(finish);
      }),
    [],
  );

  const promptInstall = useCallback(
    async (shouldContinue: () => boolean = () => true) => {
      const promptEvent = await waitForPrompt();
      if (!promptEvent || !shouldContinue()) {
        return false;
      }
      try {
        await promptEvent.prompt();
        await promptEvent.userChoice;
        return true;
      } catch {
        // prompt() 거부(사용자 활성화 만료 등) 시 글 안내로 대체할 수 있게 실패로 알린다.
        return false;
      } finally {
        // 프롬프트 이벤트는 한 번만 사용할 수 있다.
        deferredPromptRef.current = null;
        setDeferredPrompt(null);
      }
    },
    [waitForPrompt],
  );

  return {
    canPrompt:
      isEligibleDevice && !isInstalled && !initialDismissed && !isDismissed,
    isIosDevice,
    isAndroidDevice,
    inAppBrowser,
    hasNativePrompt: deferredPrompt !== null,
    promptInstall,
    dismissPrompt,
  };
}
