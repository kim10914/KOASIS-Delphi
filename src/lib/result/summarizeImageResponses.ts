import { scaleValues } from "@/constants/test";
import type { ImageResponse, ImageScaleTotals } from "@/types/survey";

const scaleMin = scaleValues[0];
const scaleMax = scaleValues[scaleValues.length - 1];

/**
 * 저장된 arousal 원값을 각성 강도(클수록 각성 높음)로 바꾼다.
 * 본조사 arousal 척도는 좌 1=자극적 ~ 우 7=평온한이라(SPEC 3.5) 원값은 클수록 각성이 낮다.
 * 그래서 결과 판정에는 min+max-원값(1~7 척도에서 8-원값)을 쓴다. 저장 데이터의 원값은 바꾸지 않는다.
 */
export function normalizeArousal(rawArousal: number) {
  return scaleMin + scaleMax - rawArousal;
}

/**
 * 본조사 응답을 집계값으로 줄인다. 건너뛴 응답은 제외하고, 유효 응답이 없으면 null이다.
 * arousalSum은 정규화한 각성 강도의 합이다.
 */
export function summarizeImageResponses(
  responses: readonly ImageResponse[],
): ImageScaleTotals | null {
  let validCount = 0;
  let valenceSum = 0;
  let arousalSum = 0;
  for (const response of responses) {
    if (
      response.skipped ||
      response.valence === null ||
      response.arousal === null
    ) {
      continue;
    }
    validCount += 1;
    valenceSum += response.valence;
    arousalSum += normalizeArousal(response.arousal);
  }
  if (validCount === 0) {
    return null;
  }
  return { validCount, valenceSum, arousalSum };
}
