import surveyConfigJson from "@/config/survey.json";
import type { ImageSelection } from "@/types/survey";

// 발주처 확인 전 임시값. 확정되면 src/config/survey.json만 수정한다.
export const surveyConfig: {
  readonly imageCount: number;
  readonly imageSelection: ImageSelection;
  readonly testUiType: "type2";
  readonly scaleSteps: number;
} = {
  // 한 세션에서 보여줄 이미지 수
  imageCount: surveyConfigJson.imageCount,
  // 이미지 선택 방식 ("random" | "balanced")
  imageSelection: surveyConfigJson.imageSelection as ImageSelection,
  // 본조사 UI 타입 (Type 2: 캐릭터 아이콘 척도)
  testUiType: surveyConfigJson.testUiType as "type2",
  // 척도 단계 수
  scaleSteps: surveyConfigJson.scaleSteps,
};

// 스플래시 자동 전환 시간(ms). 임의 설정값이며 확정되면 이 값만 수정한다.
export const splashConfig = {
  // 1단계(로고)에서 2단계로 넘어가기까지 시간
  logoDurationMs: 1000,
  // 2단계(서브 문구)에서 3단계로 넘어가기까지 시간
  subtitleDurationMs: 1000,
} as const;

// 반복 검사 정책 설정값. 교수님 확인 후 변경 시 이 객체만 수정한다.
export const repeatConfig = {
  // 하루 권장 측정 횟수 (초과 측정도 허용)
  dailyRecommendedCount: 3,
  // 하루 첫 1회만 전체 검사(사진 20장 포함), 같은 날 2회차부터 정서 기록만 진행
  quickMoodAfterFirstDailyFull: true,
  // 하루 경계 기준 타임존
  dayTimeZone: "Asia/Seoul",
} as const;
