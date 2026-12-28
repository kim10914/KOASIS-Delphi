import { repeatConfig } from "@/config/survey";
import {
  genderOptions,
  infoPrivacyConsent,
  regionOptions,
} from "@/constants/info";
import { prismCustomEmotionMaxLength } from "@/constants/prism";
import type {
  DeviceHistoryEntry,
  DeviceProfile,
  MoodQuadrant,
  Participant,
  PostMoodValue,
  PrismAxisScore,
  PrismSelectionMethod,
  PrivacyConsent,
  SessionType,
} from "@/types/survey";

const deviceProfileKey = "mindMirror.deviceProfile";
const deviceProfileSchemaVersion = 1;

const validQuadrants = new Set<MoodQuadrant>([
  "highEnergyNegative",
  "highEnergyPositive",
  "lowEnergyNegative",
  "lowEnergyPositive",
]);

const validSessionTypes = new Set<SessionType>(["full", "quick_mood"]);

const validSelectionMethods = new Set<PrismSelectionMethod>([
  "nearby",
  "more",
  "search",
  "custom",
  "none",
]);

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Listener = () => void;

const listeners = new Set<Listener>();
let cachedRaw: string | null = null;
let cachedProfile: DeviceProfile | null = null;

function emit() {
  listeners.forEach((listener) => listener());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPrismScore(value: unknown): value is PrismAxisScore {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 7
  );
}

function isParticipant(value: unknown): value is Participant {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.name === "string" &&
    typeof value.birthDate === "string" &&
    typeof value.gender === "string" &&
    typeof value.job === "string" &&
    typeof value.region === "string"
  );
}

function sanitizeParticipant(participant: Participant): Participant {
  const hasGender = genderOptions.some(
    (option) => option.value === participant.gender,
  );
  const hasRegion = regionOptions.some(
    (option) => option.value === participant.region,
  );
  return {
    ...participant,
    gender: hasGender ? participant.gender : "",
    region: hasRegion ? participant.region : "",
  };
}

function isPrivacyConsent(value: unknown): value is PrivacyConsent {
  return (
    isRecord(value) &&
    value.agreed === true &&
    typeof value.at === "string" &&
    typeof value.textVersion === "string"
  );
}

function isHistoryEntry(value: unknown): value is DeviceHistoryEntry {
  if (!isRecord(value)) {
    return false;
  }
  const hasValidScores =
    (value.valenceScore === null || isPrismScore(value.valenceScore)) &&
    (value.energyScore === null || isPrismScore(value.energyScore));
  const hasValidMethod =
    value.selectionMethod === null ||
    (typeof value.selectionMethod === "string" &&
      validSelectionMethods.has(value.selectionMethod as PrismSelectionMethod));
  return (
    typeof value.sessionId === "string" &&
    typeof value.completedAt === "string" &&
    typeof value.durationMs === "number" &&
    Number.isFinite(value.durationMs) &&
    value.durationMs >= 0 &&
    typeof value.sessionType === "string" &&
    validSessionTypes.has(value.sessionType as SessionType) &&
    typeof value.quadrant === "string" &&
    validQuadrants.has(value.quadrant as MoodQuadrant) &&
    hasValidScores &&
    hasValidMethod &&
    (value.emotionId === null || typeof value.emotionId === "string") &&
    (value.emotion === null || typeof value.emotion === "string") &&
    (value.customEmotion === null ||
      (typeof value.customEmotion === "string" &&
        value.customEmotion.length <= prismCustomEmotionMaxLength))
  );
}

function parseDeviceProfile(value: unknown): DeviceProfile | null {
  if (
    !isRecord(value) ||
    value.schemaVersion !== deviceProfileSchemaVersion ||
    typeof value.deviceId !== "string" ||
    !uuidPattern.test(value.deviceId) ||
    !isParticipant(value.participant) ||
    !isPrivacyConsent(value.privacyConsent) ||
    typeof value.deviceConsentAt !== "string" ||
    !Array.isArray(value.history) ||
    !value.history.every(isHistoryEntry)
  ) {
    return null;
  }
  return {
    schemaVersion: deviceProfileSchemaVersion,
    deviceId: value.deviceId,
    participant: sanitizeParticipant(value.participant),
    privacyConsent: value.privacyConsent,
    deviceConsentAt: value.deviceConsentAt,
    history: value.history,
  };
}

// 저장된 동의가 현재 동의문 버전과 다르면 다시 동의를 받아야 한다.
export function needsReconsent(profile: DeviceProfile | null): boolean {
  return (
    profile !== null &&
    profile.privacyConsent.textVersion !== infoPrivacyConsent.textVersion
  );
}

export function createDeviceId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function subscribeDeviceProfile(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDeviceProfileServerSnapshot(): DeviceProfile | null {
  return null;
}

export function loadDeviceProfile(): DeviceProfile | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(deviceProfileKey);
    if (raw === cachedRaw) {
      return cachedProfile;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedProfile = null;
      return null;
    }
    const parsed = parseDeviceProfile(JSON.parse(raw));
    cachedProfile = parsed;
    return parsed;
  } catch {
    cachedRaw = null;
    cachedProfile = null;
    return null;
  }
}

function writeDeviceProfile(profile: DeviceProfile) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const raw = JSON.stringify(profile);
    window.localStorage.setItem(deviceProfileKey, raw);
    cachedRaw = raw;
    cachedProfile = profile;
  } catch {
    // 시크릿 모드·용량 제한으로 localStorage 저장이 막혀도 검사 흐름은 이어간다.
  }
  emit();
}

export function clearDeviceProfile() {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(deviceProfileKey);
  } catch {
    // 무시
  }
  cachedRaw = null;
  cachedProfile = null;
  emit();
}

export function buildHistoryEntryFromPostMood(params: {
  sessionId: string;
  completedAt: string;
  durationMs: number;
  sessionType: SessionType;
  postMood: PostMoodValue;
}): DeviceHistoryEntry {
  const { postMood } = params;
  if ("valenceScore" in postMood) {
    return {
      sessionId: params.sessionId,
      completedAt: params.completedAt,
      durationMs: params.durationMs,
      sessionType: params.sessionType,
      quadrant: postMood.quadrant,
      valenceScore: postMood.valenceScore,
      energyScore: postMood.energyScore,
      selectionMethod: postMood.selectionMethod,
      emotionId: postMood.emotionId,
      emotion: postMood.emotion,
      customEmotion: postMood.customEmotion,
    };
  }
  return {
    sessionId: params.sessionId,
    completedAt: params.completedAt,
    durationMs: params.durationMs,
    sessionType: params.sessionType,
    quadrant: postMood.quadrant,
    valenceScore: null,
    energyScore: null,
    selectionMethod: null,
    emotionId: null,
    emotion: postMood.emotion,
    customEmotion: null,
  };
}

/**
 * 기기 저장에 동의한 검사가 완료되었을 때 로컬 프로필과 기록 목록을 갱신한다.
 * 같은 sessionId 는 중복 추가하지 않고, 완료 시각 최신순으로 정렬한다.
 * 동의문 버전이 바뀌어 다시 동의했으면 기기 저장 동의 시각도 새 동의 시각으로 바꾼다.
 */
export function recordCompletedDeviceSession(params: {
  deviceId: string;
  participant: Participant;
  privacyConsent: PrivacyConsent;
  entry: DeviceHistoryEntry;
}) {
  const existing = loadDeviceProfile();
  const baseHistory = existing ? existing.history : [];
  const filtered = baseHistory.filter(
    (item) => item.sessionId !== params.entry.sessionId,
  );
  const nextHistory = [params.entry, ...filtered].sort(
    (a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt),
  );
  const hasReconsented =
    existing !== null &&
    existing.privacyConsent.textVersion !== params.privacyConsent.textVersion;
  const deviceConsentAt = hasReconsented
    ? params.privacyConsent.at
    : (existing?.deviceConsentAt ?? params.entry.completedAt);
  writeDeviceProfile({
    schemaVersion: deviceProfileSchemaVersion,
    deviceId: existing?.deviceId ?? params.deviceId,
    participant: sanitizeParticipant(params.participant),
    privacyConsent: params.privacyConsent,
    deviceConsentAt,
    history: nextHistory,
  });
}

// KST(Asia/Seoul) 기준 YYYY-MM-DD 날짜 키를 반환한다.
export function getKstDateKey(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: repeatConfig.dayTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function getTodayCompletedCount(
  profile: DeviceProfile | null,
  now: Date = new Date(),
): number {
  if (!profile) {
    return 0;
  }
  const todayKey = getKstDateKey(now);
  return profile.history.filter(
    (item) => getKstDateKey(item.completedAt) === todayKey,
  ).length;
}

export function resolveNextSessionType(
  profile: DeviceProfile | null,
  now: Date = new Date(),
): SessionType {
  if (!repeatConfig.quickMoodAfterFirstDailyFull || !profile) {
    return "full";
  }
  const todayKey = getKstDateKey(now);
  const hasFullToday = profile.history.some(
    (item) =>
      item.sessionType === "full" &&
      getKstDateKey(item.completedAt) === todayKey,
  );
  return hasFullToday ? "quick_mood" : "full";
}

export function groupHistoryByDate(
  history: readonly DeviceHistoryEntry[],
): { dateKey: string; entries: DeviceHistoryEntry[] }[] {
  const groups = new Map<string, DeviceHistoryEntry[]>();
  for (const entry of history) {
    const dateKey = getKstDateKey(entry.completedAt) || "unknown";
    const list = groups.get(dateKey);
    if (list) {
      list.push(entry);
    } else {
      groups.set(dateKey, [entry]);
    }
  }
  return Array.from(groups.entries()).map(([dateKey, entries]) => ({
    dateKey,
    entries,
  }));
}

export function formatDurationKorean(durationMs: number): string {
  const safeSeconds = Math.max(0, Math.round(durationMs / 1000));
  if (safeSeconds < 60) {
    return `${safeSeconds}초`;
  }
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  if (minutes < 60) {
    return seconds === 0 ? `${minutes}분` : `${minutes}분 ${seconds}초`;
  }
  const hours = Math.floor(minutes / 60);
  const remainMinutes = minutes % 60;
  return remainMinutes === 0
    ? `${hours}시간`
    : `${hours}시간 ${remainMinutes}분`;
}

export function formatTimeKorean(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: repeatConfig.dayTimeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatDateTimeKorean(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: repeatConfig.dayTimeZone,
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatDateHeadingKorean(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    return dateKey;
  }
  const date = new Date(`${dateKey}T12:00:00+09:00`);
  const weekday = new Intl.DateTimeFormat("ko-KR", {
    timeZone: repeatConfig.dayTimeZone,
    weekday: "short",
  }).format(date);
  return `${Number(match[1])}년 ${Number(match[2])}월 ${Number(match[3])}일 (${weekday})`;
}
