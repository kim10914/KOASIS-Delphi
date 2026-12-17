import { resultConfig } from "@/config/result";
import { resultText } from "@/constants/result";
import { routes } from "@/constants/routes";

// Clipboard API를 쓸 수 없는 환경을 위한 대체 복사.
function copyWithSelection(text: string) {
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
    textarea.remove();
  }
}

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

function buildShareData(name: string) {
  const text = resultConfig.includeNameInShareText
    ? `${name} 님, ${resultText.shareText}`
    : resultText.shareText;
  return {
    title: resultText.shareTitle,
    text,
    url: `${window.location.origin}${routes.splash}`,
  };
}

/**
 * Web Share API로 공유하고, 지원하지 않는 환경에서는 문구와 링크를 클립보드에 복사한다.
 * 결과 내용은 공유 텍스트에 넣지 않는다.
 */
export async function shareResult(name: string): Promise<ShareOutcome> {
  const data = buildShareData(name);
  if (typeof navigator.share === "function") {
    try {
      await navigator.share(data);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
      // 공유 시트를 열 수 없는 경우 복사로 대체한다.
    }
  }
  const copyText = [data.text, data.url].join("\n");
  try {
    await navigator.clipboard.writeText(copyText);
    return "copied";
  } catch {
    return copyWithSelection(copyText) ? "copied" : "failed";
  }
}
