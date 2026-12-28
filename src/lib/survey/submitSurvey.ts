import { surveyConfig } from "@/config/survey";
import { summarizeImageResponses } from "@/lib/result/summarizeImageResponses";
import { surveyRepository } from "@/lib/storage";
import {
  buildHistoryEntryFromPostMood,
  recordCompletedDeviceSession,
} from "@/lib/storage/deviceHistory";
import { SurveySubmissionRejectedError } from "@/lib/storage/supabaseSurveyRepository";
import {
  clearSession,
  loadSession,
  saveResult,
} from "@/lib/storage/surveySession";
import { isParticipantComplete, isTestComplete } from "@/lib/survey/flow";
import type {
  SessionType,
  SurveySession,
  SurveySubmission,
} from "@/types/survey";

// DB 제약(mm_sessions_duration_ms_check)과 같은 상한(24시간)
const maxDurationMs = 86_400_000;

function computeDurationMs(startedAt: string, completedAt: string): number {
  const start = Date.parse(startedAt);
  const end = Date.parse(completedAt);
  if (Number.isNaN(start) || Number.isNaN(end)) {
    return 0;
  }
  return Math.min(maxDurationMs, Math.max(0, Math.round(end - start)));
}

export function buildSubmission(
  session: SurveySession,
): SurveySubmission | null {
  if (
    !isParticipantComplete(session) ||
    !session.privacyConsent ||
    !session.postMood
  ) {
    return null;
  }
  const sessionType: SessionType =
    session.sessionType === "quick_mood" ? "quick_mood" : "full";
  const completedAt = new Date().toISOString();
  const durationMs = computeDurationMs(session.startedAt, completedAt);
  const deviceId = session.saveToDevice ? (session.deviceId ?? null) : null;

  if (sessionType === "quick_mood") {
    return {
      sessionId: session.sessionId,
      deviceId,
      sessionType,
      durationMs,
      startedAt: session.startedAt,
      completedAt,
      uiType: surveyConfig.testUiType,
      participant: session.participant,
      privacyConsent: session.privacyConsent,
      preMood: null,
      imageOrder: [],
      responses: [],
      postMood: session.postMood,
    };
  }

  if (!session.preMood || !session.imageOrder || !isTestComplete(session)) {
    return null;
  }
  return {
    sessionId: session.sessionId,
    deviceId,
    sessionType,
    durationMs,
    startedAt: session.startedAt,
    completedAt,
    uiType: surveyConfig.testUiType,
    participant: session.participant,
    privacyConsent: session.privacyConsent,
    preMood: session.preMood,
    imageOrder: session.imageOrder,
    responses: session.responses,
    postMood: session.postMood,
  };
}

export type SubmitSurveyOutcome =
  "saved" | "network-error" | "rejected" | "invalid";

let inFlight: Promise<SubmitSurveyOutcome> | null = null;

/**
 * 같은 세션의 모든 응답을 한 번에 저장한다.
 * 성공하면 결과 요약만 남기고 진행 상태(개인정보·응답)를 지운다.
 * 기기 저장에 동의한 세션이면 이 기기의 localStorage 기록 목록에도 추가한다.
 * 실패하면 아무것도 지우지 않으므로 같은 응답으로 다시 시도할 수 있다.
 * 동시에 여러 번 호출돼도(예: 개발 모드 이중 실행) 저장은 한 번만 진행한다.
 */
export function submitSurvey(): Promise<SubmitSurveyOutcome> {
  if (inFlight) {
    return inFlight;
  }
  const session = loadSession();
  const submission = session ? buildSubmission(session) : null;
  if (!session || !submission) {
    return Promise.resolve("invalid");
  }
  inFlight = surveyRepository
    .saveSubmission(submission)
    .then((): SubmitSurveyOutcome => {
      if (session.saveToDevice && submission.deviceId) {
        recordCompletedDeviceSession({
          deviceId: submission.deviceId,
          participant: submission.participant,
          privacyConsent: submission.privacyConsent,
          entry: buildHistoryEntryFromPostMood({
            sessionId: submission.sessionId,
            completedAt: submission.completedAt,
            durationMs: submission.durationMs,
            sessionType: submission.sessionType,
            postMood: submission.postMood,
          }),
        });
      }
      saveResult({
        sessionId: session.sessionId,
        sessionType: submission.sessionType,
        completedAt: submission.completedAt,
        durationMs: submission.durationMs,
        participantName: session.participant.name,
        imageScale: summarizeImageResponses(submission.responses),
        postMood: submission.postMood,
      });
      clearSession();
      return "saved";
    })
    .catch((error: unknown): SubmitSurveyOutcome => {
      if (error instanceof SurveySubmissionRejectedError) {
        return "rejected";
      }
      return "network-error";
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
