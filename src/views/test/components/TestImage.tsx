import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/Button";
import { getImageSrc } from "@/constants/images";
import { imageMaxRetries, testText } from "@/constants/test";

type TestImageProps = {
  imageId: string;
  // 이미지가 화면에 그려진 시점에 호출한다. 응답 시간 측정 시작점으로 쓴다.
  onDisplayed: () => void;
  // 재시도 허용 횟수를 넘겨도 실패할 때 사용자가 선택하는 건너뛰기
  onSkip: () => void;
};

type LoadState = "loading" | "loaded" | "error";

/**
 * 이미지 카드. imageId가 바뀌면 부모가 key로 다시 마운트하므로 상태가 초기화된다.
 * 오류 시 attempt를 올려 <Image>를 새로 마운트해 재시도한다.
 */
export default function TestImage({
  imageId,
  onDisplayed,
  onSkip,
}: TestImageProps) {
  const [state, setState] = useState<LoadState>("loading");
  const [attempt, setAttempt] = useState(0);
  const onDisplayedRef = useRef(onDisplayed);

  useEffect(() => {
    onDisplayedRef.current = onDisplayed;
  }, [onDisplayed]);

  // StrictMode 재마운트에서도 누락되지 않도록 loaded 상태 진입 시 2프레임 뒤 표시 완료를 알린다.
  useEffect(() => {
    if (state !== "loaded") {
      return;
    }
    let secondFrameId = 0;
    const firstFrameId = requestAnimationFrame(() => {
      secondFrameId = requestAnimationFrame(() => {
        onDisplayedRef.current();
      });
    });
    return () => {
      cancelAnimationFrame(firstFrameId);
      cancelAnimationFrame(secondFrameId);
    };
  }, [state]);

  function handleRetry() {
    setState("loading");
    setAttempt((value) => value + 1);
  }

  function handleLoad() {
    setState("loaded");
  }

  const canRetry = attempt < imageMaxRetries;

  return (
    // 가로형·세로형 이미지가 섞여 있으므로 상자 높이를 뷰포트 비율(30svh)로 고정해 아래 척도와 버튼 위치가 흔들리지 않게 한다.
    // 하한 200px 은 가로 모드(약 844x390)에서 사진이 너무 작아지는 것을, 상한 360px 은 큰 화면에서 과하게 커지는 것을 막는다.
    // svh 는 주소창이 접히고 펼쳐져도 값이 변하지 않는다. 회색 배경은 로딩·오류 상태에만 보여 사진이 팔레트 위에 놓인 듯 보이지 않게 한다.
    <div
      aria-busy={state === "loading"}
      className={`relative flex h-[clamp(200px,30svh,360px)] w-full items-center justify-center overflow-hidden rounded-2xl ${state === "loaded" ? "bg-transparent" : "bg-surface-muted"}`}
    >
      {state !== "error" ? (
        <Image
          key={attempt}
          src={getImageSrc(imageId)}
          alt={testText.imageAlt}
          width={0}
          height={0}
          unoptimized
          sizes="430px"
          className={`h-auto max-h-full w-auto max-w-full rounded-2xl object-contain ${state === "loaded" ? "opacity-100" : "opacity-0"}`}
          onLoad={handleLoad}
          onError={() => setState("error")}
        />
      ) : null}
      {state === "loading" ? (
        <p className="absolute inset-0 flex animate-pulse items-center justify-center text-sm text-text-muted motion-reduce:animate-none">
          {testText.imageLoading}
        </p>
      ) : null}
      {state === "error" ? (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center"
        >
          <p className="text-sm text-text-muted">{testText.imageError}</p>
          <Button
            variant="secondary"
            onClick={canRetry ? handleRetry : onSkip}
            className="h-11 w-auto px-5"
          >
            {canRetry ? testText.imageRetry : testText.skip}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
