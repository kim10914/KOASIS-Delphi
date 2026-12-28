import { resultConfig } from "@/config/result";
import { moodGridSize } from "@/constants/flow";
import { quadrantResultStates, resultStates } from "@/constants/result";
import type { ResultState } from "@/constants/result";
import type {
  ImageScaleTotals,
  MoodQuadrant,
  SurveyResultSummary,
} from "@/types/survey";

export type ResultSource = "image" | "mood";

export type DerivedResult = {
  source: ResultSource;
  state: ResultState;
};

// 합계와 개수로 비교해 평균의 부동소수점 오차 없이 중간값과 견준다(-1 낮음, 0 같음, 1 높음).
function compareMeanToMidpoint(sum: number, count: number) {
  return Math.sign(sum - resultConfig.scaleMidpoint * count);
}

// 본조사 평균으로 사분면을 정한다. 한 축 평균이 중간값과 같으면 그 축은 사후 무드 사분면을 따른다.
function imageQuadrant(
  totals: ImageScaleTotals,
  moodQuadrant: MoodQuadrant,
): MoodQuadrant {
  const valence = compareMeanToMidpoint(totals.valenceSum, totals.validCount);
  const arousal = compareMeanToMidpoint(totals.arousalSum, totals.validCount);
  const positive =
    valence === 0 ? moodQuadrant.endsWith("Positive") : valence > 0;
  const high = arousal === 0 ? moodQuadrant.startsWith("high") : arousal > 0;
  if (high) {
    return positive ? "highEnergyPositive" : "highEnergyNegative";
  }
  return positive ? "lowEnergyPositive" : "lowEnergyNegative";
}

function imageState(
  quadrant: MoodQuadrant,
  totals: ImageScaleTotals,
): ResultState {
  if (quadrant !== "lowEnergyNegative") {
    return resultStates[quadrantResultStates[quadrant]];
  }
  const tired =
    totals.arousalSum <= resultConfig.tiredArousalThreshold * totals.validCount;
  return resultStates[tired ? "tired" : "melancholy"];
}

// 사후 무드는 격자의 가장 아래 행(에너지 가장 낮음)이면 지친 날, 아니면 약간의 우울함이다.
function moodState(summary: SurveyResultSummary): ResultState {
  const { quadrant } = summary.postMood;
  if (quadrant !== "lowEnergyNegative") {
    return resultStates[quadrantResultStates[quadrant]];
  }
  const isTired =
    "row" in summary.postMood
      ? summary.postMood.row === moodGridSize
      : summary.postMood.energyScore === 0;
  return resultStates[isTired ? "tired" : "melancholy"];
}

/**
 * 결과 화면에 보여줄 문구를 정한다(초안, 발주처 피드백 대기).
 * 본조사 응답(1)과 사후 무드미터(2)로 각각 문구를 정하고, 같으면 하나만, 다르면 둘 다 돌려준다.
 */
export function deriveResults(summary: SurveyResultSummary): DerivedResult[] {
  const mood: DerivedResult = { source: "mood", state: moodState(summary) };
  const totals = summary.imageScale;
  if (!totals) {
    return [mood];
  }
  const quadrant = imageQuadrant(totals, summary.postMood.quadrant);
  const image: DerivedResult = {
    source: "image",
    state: imageState(quadrant, totals),
  };
  return image.state.id === mood.state.id ? [mood] : [image, mood];
}
