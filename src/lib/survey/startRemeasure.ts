import { routes } from "@/constants/routes";
import {
  needsReconsent,
  resolveNextSessionType,
} from "@/lib/storage/deviceHistory";
import { clearSession, startRepeatSession } from "@/lib/storage/surveySession";
import type { DeviceProfile, SessionType } from "@/types/survey";

// 정보 입력을 마친 뒤 검사 종류별로 처음 들어갈 화면.
export function getFirstStepRoute(sessionType: SessionType): string {
  return sessionType === "quick_mood" ? routes.moodPost : routes.moodPre;
}

/**
 * `다시 측정하기`를 눌렀을 때 세션을 준비하고 이동할 경로를 돌려준다.
 * 기기 기록이 없거나 동의문 버전이 바뀌었으면 측정을 시작하지 않고 정보 입력(동의) 화면으로 보낸다.
 */
export function startRemeasure(profile: DeviceProfile | null): string {
  if (!profile) {
    return routes.info;
  }
  if (needsReconsent(profile)) {
    clearSession();
    return routes.info;
  }
  const sessionType = resolveNextSessionType(profile);
  startRepeatSession(profile, sessionType);
  return getFirstStepRoute(sessionType);
}
