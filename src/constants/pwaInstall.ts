export const pwaInstallText = {
  title: "앱으로 설치하고 더 편하게 이용하세요",
  description:
    "홈 화면에 추가하면 앱처럼 바로 열 수 있어요. 이미 설치했다면 홈 화면 아이콘으로 열어 주세요.",
  installLabel: "설치하기",
  installPreparingLabel: "설치 준비 중",
  dismissLabel: "웹으로 이용할게요",
  confirmLabel: "확인했어요",
  guideTitle: "홈 화면에 추가하는 방법",
  iosSteps: [
    "Safari 주소창 근처의 공유 버튼을 누르세요.",
    '메뉴에서 "홈 화면에 추가"를 선택하세요.',
    '오른쪽 위의 "추가"를 누르면 설치가 끝나요.',
  ],
  fallbackSteps: [
    "브라우저 오른쪽 위의 메뉴 버튼을 누르세요.",
    '"앱 설치" 또는 "홈 화면에 추가"를 선택하세요.',
  ],
  iosGuide: {
    bottomBarLabel: "주소창이 아래에 있을 때",
    topBarLabel: "주소창이 위에 있을 때",
    shareButtonLabel: "공유 버튼",
    missingShareHint:
      "공유 버튼이 보이지 않으면 주소창 옆의 더보기(⋯) 버튼을 눌러 보세요.",
    addToHomeLabel: "홈 화면에 추가",
    addLabel: "추가",
  },
  externalBrowser: {
    title: "다른 브라우저에서 열어 주세요",
    description:
      "지금 보고 있는 앱 안의 브라우저에서는 홈 화면에 추가할 수 없어요. 기본 브라우저로 열면 바로 설치할 수 있어요.",
    openChromeLabel: "Chrome으로 열기",
    openSafariLabel: "Safari로 열기",
    openExternalLabel: "외부 브라우저로 열기",
    copyLabel: "주소 복사하기",
    copiedLabel: "주소를 복사했어요",
    copyFailedLabel: "복사하지 못했어요. 주소창의 주소를 직접 복사해 주세요.",
    copyGuide: "복사한 주소를 Safari 또는 Chrome 주소창에 붙여 넣어 주세요.",
    fallbackGuide:
      "열리지 않으면 주소를 복사해 Safari 또는 Chrome에서 열어 주세요.",
  },
} as const;

export type InAppBrowserKind =
  "kakaotalk" | "instagram" | "facebook" | "naver" | "line";

export const pwaConfig = {
  serviceWorkerPath: "/sw.js",
  serviceWorkerScope: "/",
  dismissedSessionKey: "mind-mirror:pwa-prompt-dismissed",
  mobileUserAgentPattern: /Android|iPhone|iPad|iPod|Mobile/i,
  iosUserAgentPattern: /iPhone|iPad|iPod/i,
  androidUserAgentPattern: /Android/i,
  standaloneMediaQuery: "(display-mode: standalone)",
  // beforeinstallprompt 가 늦게 올 때 설치하기를 누른 뒤 기다리는 최대 시간
  nativePromptWaitMs: 2000,
  // 인앱 브라우저 UA 판별 순서대로 검사한다. LINE 은 "Line/" 토큰을 쓴다.
  inAppBrowserPatterns: [
    ["kakaotalk", /KAKAOTALK/i],
    ["instagram", /Instagram/i],
    ["facebook", /FBAN|FBAV|FB_IAB/i],
    ["naver", /NAVER\(inapp/i],
    ["line", /\bLine\//i],
  ] as ReadonlyArray<readonly [InAppBrowserKind, RegExp]>,
  // 외부 브라우저 열기 스킴. 공식 문서 유무와 근거는 src/lib/pwa/externalBrowser.ts 주석 참고.
  kakaoOpenExternalScheme: "kakaotalk://web/openExternal?url=",
  lineOpenExternalParam: "openExternalBrowser=1",
  androidChromePackage: "com.android.chrome",
  copyFeedbackMs: 3000,
} as const;
