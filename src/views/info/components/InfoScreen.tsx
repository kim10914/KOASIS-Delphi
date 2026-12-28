"use client";

import { useState, useSyncExternalStore } from "react";
import AppHeader from "@/components/AppHeader";
import StepIndicator from "@/components/StepIndicator";
import { infoText } from "@/constants/info";
import {
  getDeviceProfileServerSnapshot,
  loadDeviceProfile,
  needsReconsent,
  subscribeDeviceProfile,
} from "@/lib/storage/deviceHistory";
import {
  clearParticipant,
  getSessionServerSnapshot,
  loadSession,
  subscribeSession,
} from "@/lib/storage/surveySession";
import { isConsentOutdated } from "@/lib/survey/consent";
import InfoForm from "@/views/info/components/InfoForm";
import type { Participant } from "@/types/survey";

const emptyParticipant: Participant = {
  name: "",
  birthDate: "",
  gender: "",
  job: "",
  region: "",
};

export default function InfoScreen() {
  // 서버 스냅샷은 빈 값으로 두고, SurveyGuard 검사를 통과해 마운트된 뒤에만 저장 값을 반영한다.
  const savedSession = useSyncExternalStore(
    subscribeSession,
    loadSession,
    getSessionServerSnapshot,
  );
  const deviceProfile = useSyncExternalStore(
    subscribeDeviceProfile,
    loadDeviceProfile,
    getDeviceProfileServerSnapshot,
  );
  const [isPrefillCleared, setIsPrefillCleared] = useState(false);
  const savedParticipant = savedSession?.participant ?? null;
  // 동의문 버전이 바뀐 반복 참여자는 저장된 정보만 채우고, 동의는 다시 받도록 비워 둔다.
  const reconsentParticipant =
    !savedParticipant && !isPrefillCleared && needsReconsent(deviceProfile)
      ? (deviceProfile?.participant ?? null)
      : null;
  const initialValues =
    savedParticipant ?? reconsentParticipant ?? emptyParticipant;
  const savedConsent = savedSession?.privacyConsent ?? null;
  const isSessionConsentOutdated =
    savedConsent !== null && isConsentOutdated(savedConsent);
  const initialPrivacyAgreed =
    savedConsent?.agreed === true && !isSessionConsentOutdated;
  const initialDeviceAgreed =
    savedSession?.saveToDevice === true && !isSessionConsentOutdated;
  const formKey = savedParticipant
    ? "restored"
    : reconsentParticipant
      ? "reconsent"
      : "empty";

  function handleClearSaved() {
    setIsPrefillCleared(true);
    clearParticipant();
  }

  return (
    <main className="pageContainer pt-[env(safe-area-inset-top)]">
      <AppHeader />
      <div className="mt-4 flex flex-col gap-6">
        <StepIndicator currentStep={1} />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl leading-tight font-bold break-keep text-text-strong">
            {infoText.title}
          </h1>
          <p className="text-base break-keep text-text-muted">
            {infoText.privacyNotice}
          </p>
        </div>
        {savedParticipant || reconsentParticipant ? (
          <div className="flex items-center justify-between gap-3 rounded-[var(--radius-input)] bg-surface-muted px-4 py-2 text-sm text-text-strong">
            <span className="break-keep">
              {reconsentParticipant || isSessionConsentOutdated
                ? infoText.reconsentNotice
                : infoText.restoredNotice}
            </span>
            <button
              type="button"
              onClick={handleClearSaved}
              className="min-h-11 shrink-0 px-1 font-semibold text-text-strong underline underline-offset-4"
            >
              {infoText.clearSaved}
            </button>
          </div>
        ) : null}
        <InfoForm
          key={formKey}
          initialValues={initialValues}
          initialPrivacyAgreed={initialPrivacyAgreed}
          initialDeviceAgreed={initialDeviceAgreed}
        />
      </div>
    </main>
  );
}
