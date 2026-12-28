import { infoPrivacyConsent } from "@/constants/info";
import type { PrivacyConsent } from "@/types/survey";

// 동의 기록이 현재 동의문 버전과 다르면 다시 동의를 받아야 한다.
export function isConsentOutdated(consent: PrivacyConsent): boolean {
  return consent.textVersion !== infoPrivacyConsent.textVersion;
}
