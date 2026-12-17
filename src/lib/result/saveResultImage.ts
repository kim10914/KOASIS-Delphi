import { resultConfig } from "@/config/result";

export type SaveImageOutcome = "saved" | "opened" | "failed";

function downloadBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = resultConfig.imageFileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // 다운로드가 시작될 시간을 준 뒤 해제한다.
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * 결과 영역을 PNG로 캡처해 파일로 저장한다.
 * 캡처 라이브러리는 클릭 시점에만 불러와 초기 번들에 포함하지 않는다.
 * 다운로드 속성을 지원하지 않는 환경은 새 탭으로 이미지를 열어 길게 눌러 저장하게 한다.
 */
export async function saveResultImage(
  node: HTMLElement,
): Promise<SaveImageOutcome> {
  try {
    const { toBlob } = await import("html-to-image");
    const blob = await toBlob(node, {
      pixelRatio: resultConfig.imagePixelRatio,
      cacheBust: true,
    });
    if (!blob) {
      return "failed";
    }
    if ("download" in HTMLAnchorElement.prototype) {
      downloadBlob(blob);
      return "saved";
    }
    const url = URL.createObjectURL(blob);
    const opened = window.open(url, "_blank");
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    return opened ? "opened" : "failed";
  } catch {
    return "failed";
  }
}
