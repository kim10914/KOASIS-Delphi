import { routes } from "@/constants/routes";
import { isConsentOutdated } from "@/lib/survey/consent";
import { validateParticipant } from "@/lib/validation/participant";
import type { SurveyResultSummary, SurveySession } from "@/types/survey";

export type SurveyRouteKey = keyof typeof routes;

// 화면 흐름 순서. 앞 단계의 필수 상태가 없으면 뒤 단계로 들어갈 수 없다.
const flowOrder: SurveyRouteKey[] = [
  "info",
  "moodPre",
  "ready",
  "test",
  "done",
  "moodPost",
  "loading",
  "result",
];

// 동의문 버전이 바뀐 뒤 이어서 진행하는 세션은 미완료로 보고 /info 에서 다시 동의를 받는다.
export function isParticipantComplete(session: SurveySession | null) {
  return (
    session !== null &&
    session.privacyConsent?.agreed === true &&
    !isConsentOutdated(session.privacyConsent) &&
    Object.keys(validateParticipant(session.participant)).length === 0
  );
}

export function isTestComplete(session: SurveySession) {
  return (
    session.imageOrder !== null &&
    session.responses.length >= session.imageOrder.length
  );
}

// 현재 상태에서 들어갈 수 있는 가장 뒤쪽 단계의 흐름 순서 인덱스.
function reachableIndex(
  session: SurveySession | null,
  result: SurveyResultSummary | null,
) {
  if (result) {
    return flowOrder.indexOf("result");
  }
  if (!session || !isParticipantComplete(session)) {
    return flowOrder.indexOf("info");
  }
  if (session.sessionType === "quick_mood") {
    if (!session.postMood) {
      return flowOrder.indexOf("moodPost");
    }
    return flowOrder.indexOf("loading");
  }
  if (!session.preMood) {
    return flowOrder.indexOf("moodPre");
  }
  if (!session.imageOrder) {
    return flowOrder.indexOf("ready");
  }
  if (!isTestComplete(session)) {
    return flowOrder.indexOf("test");
  }
  if (!session.postMood) {
    return flowOrder.indexOf("moodPost");
  }
  return flowOrder.indexOf("loading");
}

/**
 * 직접 진입한 라우트를 허용할지 판단한다. 허용하면 null, 아니면 이동할 경로를 반환한다.
 * - 필수 상태가 없는 단계로 들어오면 현재 진행 가능한 가장 뒤 단계로 보낸다.
 * - 본조사를 이미 끝냈다면 `/test`는 완료 안내(`/done`)로 보낸다.
 * - 정서 기록(`quick_mood`) 세션은 사전·본조사 단계를 건너뛰고 `/mood/post`로 보낸다.
 * - 세션 없이 중간 단계로 들어오면 스플래시로, 본조사 완료 뒤 사전 단계로 돌아오면 현재 진행 단계로 보낸다.
 * - 결과가 만들어진 뒤 이전 단계로 들어오면 결과 화면으로 보낸다(세션은 정리된 상태).
 */
export function resolveRedirect(
  route: SurveyRouteKey,
  session: SurveySession | null,
  result: SurveyResultSummary | null,
): string | null {
  // 결과가 만들어진 뒤에는 /info(새 조사 시작)만 허용하고, 나머지 이전 단계는 결과 화면으로 보낸다.
  if (result && route !== "result" && route !== "info") {
    return routes.result;
  }
  const reachable = reachableIndex(session, result);
  const target = flowOrder.indexOf(route);
  if (target < 0) {
    return null;
  }
  // 세션이 아예 없는 상태로 중간 단계에 들어오면(처음으로 이후 뒤로가기 등) 스플래시로 보낸다.
  // 부분 입력 세션은 스플래시가 지우므로 /info로 보내 입력값을 지킨다.
  if (target > reachable && session === null) {
    return routes.splash;
  }
  if (target > reachable) {
    return routes[flowOrder[reachable]];
  }
  // 정서 기록(quick_mood) 세션은 사전 무드미터·본조사 단계를 거치지 않는다.
  if (
    session &&
    session.sessionType === "quick_mood" &&
    (route === "moodPre" ||
      route === "ready" ||
      route === "test" ||
      route === "done")
  ) {
    return session.postMood ? routes.loading : routes.moodPost;
  }
  // 본조사를 끝낸 뒤(결과 전)에는 응답을 고칠 수 있는 앞 단계(/info 포함)로 돌아가지 못한다.
  // 스플래시는 세션을 지우므로 제출 전 응답이 사라지지 않도록 현재 진행 단계로 되돌린다.
  // 다시 동의가 필요한 세션은 /info 에 머물러야 하므로 제외한다.
  if (
    session &&
    isParticipantComplete(session) &&
    isTestComplete(session) &&
    (route === "info" || route === "moodPre" || route === "ready")
  ) {
    return session.postMood ? routes.loading : routes.done;
  }
  if (route === "test" && session && isTestComplete(session)) {
    return routes.done;
  }
  return null;
}
