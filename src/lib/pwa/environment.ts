import { pwaConfig, type InAppBrowserKind } from "@/constants/pwaInstall";

type StandaloneNavigator = Navigator & { standalone?: boolean };

// iPadOS는 데스크톱 Safari로 위장하므로 터치 지원 여부로 함께 판별한다.
export function isIos(): boolean {
  const { userAgent, platform, maxTouchPoints } = navigator;
  if (pwaConfig.iosUserAgentPattern.test(userAgent)) {
    return true;
  }
  return platform === "MacIntel" && maxTouchPoints > 1;
}

export function isMobileDevice(): boolean {
  return isIos() || pwaConfig.mobileUserAgentPattern.test(navigator.userAgent);
}

export function isStandalone(): boolean {
  return (
    window.matchMedia(pwaConfig.standaloneMediaQuery).matches ||
    (navigator as StandaloneNavigator).standalone === true
  );
}

export function isAndroid(): boolean {
  return pwaConfig.androidUserAgentPattern.test(navigator.userAgent);
}

// 카카오톡·인스타그램 등 앱 내장 웹뷰이면 종류를, 아니면 null 을 돌려준다.
export function detectInAppBrowser(): InAppBrowserKind | null {
  const match = pwaConfig.inAppBrowserPatterns.find(([, pattern]) =>
    pattern.test(navigator.userAgent),
  );
  return match ? match[0] : null;
}
