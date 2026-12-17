import type { ImageResponse, ImageScaleTotals } from "@/types/survey";

/**
 * 본조사 응답을 집계값으로 줄인다. 건너뛴 응답은 제외하고, 유효 응답이 없으면 null이다.
 * arousal은 저장값이 이미 OASIS 방향(클수록 각성 높음)이라 그대로 합한다.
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
    arousalSum += response.arousal;
  }
  if (validCount === 0) {
    return null;
  }
  return { validCount, valenceSum, arousalSum };
}
