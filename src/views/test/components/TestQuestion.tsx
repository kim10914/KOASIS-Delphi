import { useEffect, useRef, useState } from "react";
import Button from "@/components/Button";
import { testText } from "@/constants/test";
import {
  recordFirstChoiceMs,
  type ImageResponseInput,
} from "@/lib/storage/surveySession";
import { convertArousalScale } from "@/lib/survey/arousalScale";
import { useImageTimer } from "@/lib/survey/useImageTimer";
import type { ScaleValue } from "@/types/survey";
import ScaleQuestion from "./ScaleQuestion";
import TestImage from "./TestImage";

type TestQuestionProps = {
  imageId: string;
  isLast: boolean;
  onSubmit: (input: ImageResponseInput) => void;
};

/**
 * 이미지 한 장에 대한 응답 화면. 부모가 imageId를 key로 주므로 이미지마다 새로 마운트되어
 * 선택값과 제출 잠금이 초기화된다.
 */
export default function TestQuestion({
  imageId,
  isLast,
  onSubmit,
}: TestQuestionProps) {
  const [displayed, setDisplayed] = useState(false);
  const [valence, setValence] = useState<ScaleValue | null>(null);
  const [arousal, setArousal] = useState<ScaleValue | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const lockRef = useRef(false);
  // 이미지가 실제로 표시된 뒤부터 시간을 센다.
  const { finish, peek } = useImageTimer(displayed ? imageId : null);

  // 새 이미지가 마운트될 때 맨 위로 돌려 이미지가 화면 밖에 남지 않게 한다.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // 척도를 처음 고른 순간의 누적 표시 시간을 기록한다. 이미 기록된 값은 유지된다.
  function handleScaleChange(kind: "valence" | "arousal", value: ScaleValue) {
    // 사진이 보이기 전에 고른 선택은 시간 기준이 없으므로 첫 선택 시간을 남기지 않는다.
    if (displayed) {
      recordFirstChoiceMs(kind, peek());
    }
    if (kind === "valence") {
      setValence(value);
    } else {
      setArousal(value);
    }
  }

  const canSubmit = displayed && valence !== null && arousal !== null;

  function handleSubmit() {
    if (!canSubmit || lockRef.current) {
      return;
    }
    // 빠른 중복 클릭으로 다음 이미지가 건너뛰어지지 않게 동기 잠금을 건다.
    lockRef.current = true;
    setSubmitted(true);
    onSubmit({
      valence,
      arousal: convertArousalScale(arousal),
      responseMs: finish(),
    });
  }

  function handleSkip() {
    if (lockRef.current) {
      return;
    }
    lockRef.current = true;
    setSubmitted(true);
    onSubmit({
      valence: null,
      arousal: null,
      responseMs: finish(),
      skipped: true,
    });
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      <p className="text-xl font-semibold break-keep">{testText.guide}</p>
      <TestImage
        imageId={imageId}
        onDisplayed={() => setDisplayed(true)}
        onSkip={handleSkip}
      />
      <ScaleQuestion
        kind="valence"
        value={valence}
        disabled={submitted}
        onChange={(value) => handleScaleChange("valence", value)}
      />
      <ScaleQuestion
        kind="arousal"
        value={arousal}
        disabled={submitted}
        onChange={(value) => handleScaleChange("arousal", value)}
      />
      <Button disabled={!canSubmit || submitted} onClick={handleSubmit}>
        {isLast ? testText.finish : testText.next}
      </Button>
    </div>
  );
}
