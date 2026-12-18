import { pwaConfig, type InAppBrowserKind } from "@/constants/pwaInstall";

export type ExternalOpenPlan = {
  // 버튼을 눌렀을 때 이동할 URL. 자동으로 열 방법이 없으면 null (주소 복사만 제공).
  href: string | null;
  label: "chrome" | "safari" | "external";
};

/**
 * 인앱 브라우저에서 외부 브라우저로 넘기는 URL 을 만든다.
 *
 * 근거와 한계:
 * - 카카오톡: kakaotalk://web/openExternal?url=<인코딩된 URL> 은 널리 쓰이는 비공식 스킴이다.
 *   카카오 개발자 포럼에서도 인앱 브라우저는 카카오톡 앱 기능이라 공식 문서가 없고,
 *   버전에 따라 동작이 달랐다는 보고가 있어 실기기 확인이 필요하다.
 * - LINE: 공식 안내(LINE URL 파라미터)대로 openExternalBrowser=1 쿼리를 붙이면 외부 브라우저로 열린다.
 * - Android 그 밖의 앱: Chrome intent URL(intent://...#Intent;scheme=https;package=com.android.chrome;...;end)을
 *   쓴다. Android 공식 문서의 intent URI 문법이며 S.browser_fallback_url 로 Chrome 이 없을 때 원래 주소로 간다.
 * - iOS 그 밖의 앱: Safari 를 직접 여는 공식 스킴이 없어 주소 복사만 제공한다.
 */
export function buildExternalOpenPlan(
  kind: InAppBrowserKind,
  isIosDevice: boolean,
  currentUrl: string,
): ExternalOpenPlan {
  if (kind === "kakaotalk") {
    return {
      href: `${pwaConfig.kakaoOpenExternalScheme}${encodeURIComponent(currentUrl)}`,
      label: isIosDevice ? "safari" : "external",
    };
  }
  if (kind === "line") {
    const url = new URL(currentUrl);
    url.search = url.search
      ? `${url.search}&${pwaConfig.lineOpenExternalParam}`
      : `?${pwaConfig.lineOpenExternalParam}`;
    return { href: url.toString(), label: isIosDevice ? "safari" : "chrome" };
  }
  if (isIosDevice) {
    return { href: null, label: "safari" };
  }
  const url = new URL(currentUrl);
  const scheme = url.protocol.replace(":", "");
  const target = `${url.host}${url.pathname}${url.search}`;
  const href =
    `intent://${target}#Intent;scheme=${scheme};` +
    `package=${pwaConfig.androidChromePackage};` +
    `S.browser_fallback_url=${encodeURIComponent(currentUrl)};end`;
  return { href, label: "chrome" };
}

// 클립보드 API 가 막힌 웹뷰를 위해 textarea + execCommand 로 한 번 더 시도한다.
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}
