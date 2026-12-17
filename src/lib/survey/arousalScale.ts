import { scaleValues } from "@/constants/test";
import type { ScaleValue } from "@/types/survey";

const scaleMin = scaleValues[0];
const scaleMax = scaleValues[scaleValues.length - 1];

/**
 * 화면의 arousal 단계를 저장값으로 바꾸는 유일한 지점(화면 ↔ 저장 경계).
 * 화면은 좌 1=자극적 ~ 우 7=평온한이지만(SPEC 3.5), 저장값은 OASIS 표준 방향(1=낮은 각성, 7=높은 각성)이다.
 * 그래서 저장 arousal = 1+7-화면 단계(8-화면 단계)다. 반대 방향(저장값 → 화면 단계)도 같은 식이다.
 * 현재는 진행 중인 선택을 세션에 저장하지 않아 제출 때만 쓰고, 저장값을 화면에 되살리게 되면 같은 함수를 쓴다.
 */
export function convertArousalScale(value: ScaleValue): ScaleValue {
  return (scaleMin + scaleMax - value) as ScaleValue;
}
