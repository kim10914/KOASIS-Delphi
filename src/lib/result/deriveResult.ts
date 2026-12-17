import { quadrantResultStates, resultStates } from "@/constants/result";
import type { ResultState } from "@/constants/result";
import type { SurveyResultSummary } from "@/types/survey";

/**
 * 결과 요약에서 보여줄 상태 문구를 정한다.
 * 임시 규칙(SPEC 3.9): 사후 무드미터 사분면에 매핑한다. 규칙이 확정되면 이 함수만 교체한다.
 */
export function deriveResultStates(
  summary: SurveyResultSummary,
): ResultState[] {
  return quadrantResultStates[summary.postMood.quadrant].map(
    (id) => resultStates[id],
  );
}
