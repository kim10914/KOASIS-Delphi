import { moodGridSize } from "@/constants/flow";
import { genderOptions, regionOptions } from "@/constants/info";
import { prismCustomEmotionMaxLength } from "@/constants/prism";
import { scaleValues } from "@/constants/test";
import { convertArousalScale } from "@/lib/survey/arousalScale";
import type {
  ImageResponse,
  ImageScaleTotals,
  MoodCheck,
  MoodPhase,
  Participant,
  PostMoodValue,
  PostPrismCheck,
  PrismAxisScore,
  PrismSelectionMethod,
  PrivacyConsent,
  SessionType,
  SurveyResultSummary,
  SurveySession,
  DeviceProfile,
} from "@/types/survey";

// 같은 탭 이어가기에 필요한 최소 상태만 sessionStorage에 둔다. localStorage는 쓰지 않는다.
const sessionKey = "mindMirror.session";

// 세션 저장 형식 버전. 2부터 arousal 저장값이 OASIS 방향이다.
const sessionSchemaVersion = 2;

// DB 제약(mm_image_responses_first_ms_check)과 같은 상한(1시간)
const maxFirstChoiceMs = 3_600_000;

const resultKey = "mindMirror.result";

const participantFields: (keyof Participant)[] = [
  "name",
  "birthDate",
  "gender",
  "job",
  "region",
];

type Listener = () => void;

type StorageReadResult = {
  raw: string | null;
  value: unknown;
};

function readStorageJson(key: string): StorageReadResult {
  if (typeof window === "undefined") {
    return { raw: null, value: null };
  }
  try {
    const raw = window.sessionStorage.getItem(key);
    if (raw === null) {
      return { raw: null, value: null };
    }
    return { raw, value: JSON.parse(raw) as unknown };
  } catch {
    // 저장소를 읽을 수 없거나 JSON이 깨진 경우 값 없음으로 취급한다.
    return { raw: null, value: null };
  }
}

function writeStorageJson(key: string, serialized: string) {
  try {
    window.sessionStorage.setItem(key, serialized);
  } catch {
    // 저장소를 쓸 수 없는 환경에서는 저장을 건너뛴다.
  }
}

function removeStorageKey(key: string) {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // 저장소를 쓸 수 없는 환경에서는 삭제를 건너뛴다.
  }
}

// useSyncExternalStore가 같은 값에 같은 참조를 받도록 캐시와 리스너를 가진 저장소를 만든다.
function createSessionStore<T>(
  key: string,
  parse: (value: unknown) => T | null,
) {
  const listeners = new Set<Listener>();
  let cachedRaw: string | null | undefined;
  let cachedValue: T | null = null;

  function notify() {
    for (const listener of listeners) {
      listener();
    }
  }

  return {
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    load(): T | null {
      if (typeof window === "undefined") {
        return null;
      }
      const { raw, value } = readStorageJson(key);
      if (raw === cachedRaw) {
        return cachedValue;
      }
      cachedRaw = raw;
      cachedValue = raw === null ? null : parse(value);
      return cachedValue;
    },
    save(value: T) {
      if (typeof window === "undefined") {
        return;
      }
      const serialized = JSON.stringify(value);
      cachedRaw = serialized;
      cachedValue = value;
      writeStorageJson(key, serialized);
      notify();
    },
    clear() {
      if (typeof window === "undefined") {
        return;
      }
      cachedRaw = null;
      cachedValue = null;
      removeStorageKey(key);
      notify();
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isParticipant(value: unknown): value is Participant {
  if (!isRecord(value)) {
    return false;
  }
  return participantFields.every((field) => typeof value[field] === "string");
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isGridIndex(value: unknown) {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= moodGridSize
  );
}

function isScale(value: unknown) {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 7
  );
}

function isMoodCheck(value: unknown): value is MoodCheck {
  return (
    isRecord(value) &&
    typeof value.emotion === "string" &&
    typeof value.quadrant === "string" &&
    isGridIndex(value.row) &&
    isGridIndex(value.col) &&
    typeof value.checkedAt === "string"
  );
}

const prismSelectionMethods = new Set<PrismSelectionMethod>([
  "nearby",
  "more",
  "search",
  "custom",
  "none",
]);

function isPrismAxisScore(value: unknown): value is PrismAxisScore {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 7
  );
}

const validMoodQuadrants = new Set([
  "highEnergyNegative",
  "highEnergyPositive",
  "lowEnergyNegative",
  "lowEnergyPositive",
]);

function isPostPrismCheck(value: unknown): value is PostPrismCheck {
  if (
    !isRecord(value) ||
    typeof value.quadrant !== "string" ||
    !validMoodQuadrants.has(value.quadrant) ||
    !isPrismAxisScore(value.valenceScore) ||
    !isPrismAxisScore(value.energyScore) ||
    typeof value.selectionMethod !== "string" ||
    !prismSelectionMethods.has(value.selectionMethod as PrismSelectionMethod) ||
    typeof value.checkedAt !== "string"
  ) {
    return false;
  }
  const method = value.selectionMethod as PrismSelectionMethod;
  if (method === "nearby" || method === "more" || method === "search") {
    return (
      typeof value.emotionId === "string" &&
      /^[0-9]{3}$/.test(value.emotionId) &&
      typeof value.emotion === "string" &&
      value.emotion.trim().length > 0 &&
      value.customEmotion === null
    );
  }
  if (method === "custom") {
    return (
      value.emotionId === null &&
      typeof value.customEmotion === "string" &&
      value.customEmotion.trim().length >= 1 &&
      value.customEmotion.trim().length <= prismCustomEmotionMaxLength &&
      typeof value.emotion === "string" &&
      value.emotion.trim().length >= 1
    );
  }
  return (
    value.emotionId === null &&
    value.customEmotion === null &&
    value.emotion === null
  );
}

function isPostMoodValue(value: unknown): value is PostMoodValue {
  return isPostPrismCheck(value) || isMoodCheck(value);
}

// 정상 응답은 두 척도가 모두 1~7이고, 건너뛴 응답(skipped)은 두 척도가 모두 null이다.
function isScaleOrSkipped(value: Record<string, unknown>) {
  if (value.skipped === true) {
    return value.valence === null && value.arousal === null;
  }
  if (value.skipped !== undefined && value.skipped !== false) {
    return false;
  }
  return isScale(value.valence) && isScale(value.arousal);
}

// 첫 선택 시간은 DB 제약과 같은 범위의 정수만 인정한다.
function isFirstChoiceMs(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= maxFirstChoiceMs
  );
}

// 이전 형식 저장값에는 첫 선택 시간이 없으므로 없음(undefined)도 허용한다.
function isOptionalElapsedMs(value: unknown) {
  return value === undefined || value === null || isFirstChoiceMs(value);
}

function parseElapsedMs(value: unknown) {
  return isFirstChoiceMs(value) ? value : null;
}

function isImageResponse(value: unknown): value is ImageResponse {
  return (
    isRecord(value) &&
    typeof value.imageId === "string" &&
    typeof value.orderIndex === "number" &&
    Number.isInteger(value.orderIndex) &&
    value.orderIndex >= 0 &&
    isScaleOrSkipped(value) &&
    isNonNegativeNumber(value.responseMs) &&
    isOptionalElapsedMs(value.valenceFirstMs) &&
    isOptionalElapsedMs(value.arousalFirstMs) &&
    typeof value.respondedAt === "string"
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

// 구조가 어긋난 저장값(수동 편집, 버전 변경)은 통째로 버려 잘못된 상태로 이어가지 않는다.
function parseSession(value: unknown): SurveySession | null {
  if (
    !isRecord(value) ||
    typeof value.sessionId !== "string" ||
    typeof value.startedAt !== "string" ||
    !isParticipant(value.participant) ||
    !isNonNegativeNumber(value.currentImageElapsedMs) ||
    !Array.isArray(value.responses) ||
    !value.responses.every(isImageResponse)
  ) {
    return null;
  }
  const imageOrder =
    Array.isArray(value.imageOrder) &&
    value.imageOrder.every((id) => typeof id === "string")
      ? (value.imageOrder as string[])
      : null;
  // 버전 표식이 없거나 낮은 이전 세션의 응답은 화면 방향 arousal이라 저장 방향으로 바꿔 이어간다.
  const isLegacy = value.schemaVersion !== sessionSchemaVersion;
  const responses = (value.responses as ImageResponse[]).map((response) =>
    isLegacy && response.arousal !== null
      ? { ...response, arousal: convertArousalScale(response.arousal) }
      : response,
  );
  // 응답은 이미지 순서의 앞에서부터 차례로 쌓인 것이어야 한다.
  const responsesMatchOrder = responses.every(
    (response, index) =>
      imageOrder !== null &&
      response.orderIndex === index &&
      imageOrder[index] === response.imageId,
  );
  if (!responsesMatchOrder) {
    return null;
  }
  const sessionType: SessionType =
    value.sessionType === "quick_mood" ? "quick_mood" : "full";
  const deviceId =
    typeof value.deviceId === "string" && uuidPattern.test(value.deviceId)
      ? value.deviceId
      : null;
  const saveToDevice = value.saveToDevice === true;

  return {
    schemaVersion: sessionSchemaVersion,
    sessionId: uuidPattern.test(value.sessionId)
      ? value.sessionId
      : createSessionId(),
    sessionType,
    deviceId,
    saveToDevice,
    startedAt: value.startedAt,
    participant: sanitizeParticipant(value.participant),
    privacyConsent: isPrivacyConsent(value.privacyConsent)
      ? value.privacyConsent
      : null,
    preMood: isMoodCheck(value.preMood) ? value.preMood : null,
    imageOrder,
    responses,
    currentImageElapsedMs: value.currentImageElapsedMs,
    currentValenceFirstMs: parseElapsedMs(value.currentValenceFirstMs),
    currentArousalFirstMs: parseElapsedMs(value.currentArousalFirstMs),
    postMood: isPostMoodValue(value.postMood) ? value.postMood : null,
  };
}

// 집계값이 올바르지 않거나 없으면(이전 버전 저장값) 본조사 결과 없이 사후 무드만 쓴다.
function parseImageScale(value: unknown): ImageScaleTotals | null {
  if (
    !isRecord(value) ||
    typeof value.validCount !== "number" ||
    !Number.isInteger(value.validCount) ||
    value.validCount < 1 ||
    typeof value.valenceSum !== "number" ||
    typeof value.arousalSum !== "number" ||
    !Number.isFinite(value.valenceSum) ||
    !Number.isFinite(value.arousalSum)
  ) {
    return null;
  }
  const min = value.validCount * scaleValues[0];
  const max = value.validCount * scaleValues[scaleValues.length - 1];
  const inRange = (sum: number) => sum >= min && sum <= max;
  if (!inRange(value.valenceSum) || !inRange(value.arousalSum)) {
    return null;
  }
  return {
    validCount: value.validCount,
    valenceSum: value.valenceSum,
    arousalSum: value.arousalSum,
  };
}

function parseResult(value: unknown): SurveyResultSummary | null {
  if (
    !isRecord(value) ||
    typeof value.sessionId !== "string" ||
    typeof value.participantName !== "string" ||
    !isPostMoodValue(value.postMood)
  ) {
    return null;
  }
  return {
    sessionId: value.sessionId,
    sessionType:
      value.sessionType === "quick_mood" || value.sessionType === "full"
        ? value.sessionType
        : undefined,
    completedAt:
      typeof value.completedAt === "string" ? value.completedAt : undefined,
    durationMs:
      typeof value.durationMs === "number" &&
      Number.isFinite(value.durationMs) &&
      value.durationMs >= 0
        ? value.durationMs
        : undefined,
    participantName: value.participantName,
    imageScale: parseImageScale(value.imageScale),
    postMood: value.postMood,
  };
}

const sessionStore = createSessionStore<SurveySession>(
  sessionKey,
  parseSession,
);

const resultStore = createSessionStore<SurveyResultSummary>(
  resultKey,
  parseResult,
);

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function createSessionId() {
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

// 진행 중인 세션이 있을 때만 변경을 적용한다. 세션이 없으면 아무것도 하지 않는다.
function updateSession(update: (session: SurveySession) => SurveySession) {
  const session = sessionStore.load();
  if (!session) {
    return;
  }
  sessionStore.save(update(session));
}

// ---- 세션 전체 ----

export const subscribeSession = sessionStore.subscribe;

export function getSessionServerSnapshot(): SurveySession | null {
  return null;
}

export function loadSession(): SurveySession | null {
  return sessionStore.load();
}

export function clearSession() {
  sessionStore.clear();
}

// ---- 결과 요약 ----

export const subscribeResult = resultStore.subscribe;

export function getResultServerSnapshot(): SurveyResultSummary | null {
  return null;
}

export function loadResult(): SurveyResultSummary | null {
  return resultStore.load();
}

export function saveResult(summary: SurveyResultSummary) {
  resultStore.save(summary);
}

export function clearResult() {
  resultStore.clear();
}

// ---- 참여자 정보 (세션 시작점) ----

export const subscribeParticipant = sessionStore.subscribe;

export function getParticipantServerSnapshot(): Participant | null {
  return null;
}

// 세션이 없으면 새 세션을 시작하고, 있으면 같은 세션의 참여자 정보와 동의 내역을 갱신한다.
export function saveParticipant(
  participant: Participant,
  privacyConsent: PrivacyConsent,
  options?: {
    saveToDevice?: boolean;
    deviceId?: string | null;
    sessionType?: SessionType;
  },
) {
  const sanitized = sanitizeParticipant(participant);
  const saveToDevice = options?.saveToDevice === true;
  const deviceId = saveToDevice ? (options?.deviceId ?? null) : null;
  const sessionType: SessionType = options?.sessionType ?? "full";
  const session = sessionStore.load();
  if (session) {
    sessionStore.save({
      ...session,
      participant: sanitized,
      privacyConsent,
      saveToDevice,
      deviceId,
      sessionType,
    });
    return;
  }
  resultStore.clear();
  sessionStore.save({
    schemaVersion: sessionSchemaVersion,
    sessionId: createSessionId(),
    sessionType,
    deviceId,
    saveToDevice,
    startedAt: new Date().toISOString(),
    participant: sanitized,
    privacyConsent,
    preMood: null,
    imageOrder: null,
    responses: [],
    currentImageElapsedMs: 0,
    currentValenceFirstMs: null,
    currentArousalFirstMs: null,
    postMood: null,
  });
}

// 기기에 저장된 프로필로 정보 입력 없이 반복 측정을 바로 시작한다.
export function startRepeatSession(
  profile: DeviceProfile,
  sessionType: SessionType,
) {
  resultStore.clear();
  sessionStore.save({
    schemaVersion: sessionSchemaVersion,
    sessionId: createSessionId(),
    sessionType,
    deviceId: profile.deviceId,
    saveToDevice: true,
    startedAt: new Date().toISOString(),
    participant: sanitizeParticipant(profile.participant),
    privacyConsent: profile.privacyConsent,
    preMood: null,
    imageOrder: null,
    responses: [],
    currentImageElapsedMs: 0,
    currentValenceFirstMs: null,
    currentArousalFirstMs: null,
    postMood: null,
  });
}

// 다른 참여자가 처음부터 시작할 수 있도록 세션 전체를 지운다.
export function clearParticipant() {
  sessionStore.clear();
}

let cachedParticipant: Participant | null = null;

// 응답 저장 등으로 세션이 바뀌어도 참여자 정보가 같으면 같은 참조를 돌려준다.
export function loadParticipant(): Participant | null {
  const next = sessionStore.load()?.participant ?? null;
  if (JSON.stringify(next) !== JSON.stringify(cachedParticipant)) {
    cachedParticipant = next;
  }
  return cachedParticipant;
}

// ---- 무드미터 ----

export function saveMood(phase: MoodPhase, mood: MoodCheck) {
  updateSession((session) =>
    phase === "pre"
      ? { ...session, preMood: mood }
      : { ...session, postMood: mood },
  );
}

export function savePostPrism(mood: PostPrismCheck) {
  updateSession((session) => ({ ...session, postMood: mood }));
}

// ---- 본조사 ----

// 이미지 순서는 한 번만 확정한다. 이미 있으면(새로고침, 뒤로가기) 그대로 둔다.
export function startTest(imageOrder: string[]) {
  updateSession((session) =>
    session.imageOrder
      ? session
      : {
          ...session,
          imageOrder,
          responses: [],
          currentImageElapsedMs: 0,
          currentValenceFirstMs: null,
          currentArousalFirstMs: null,
        },
  );
}

export type ImageResponseInput = Pick<
  ImageResponse,
  "valence" | "arousal" | "responseMs" | "skipped"
>;

// 현재 위치의 이미지에 대한 응답을 추가하고 다음 이미지로 넘어간다.
export function submitImageResponse(input: ImageResponseInput) {
  updateSession((session) => {
    const order = session.imageOrder;
    const index = session.responses.length;
    if (!order || index >= order.length) {
      return session;
    }
    const responseMs = Math.max(0, Math.round(input.responseMs));
    // 첫 선택 시간은 건너뛴 응답에는 없고, 응답 시간보다 클 수 없다.
    const firstMs = (value: number | null | undefined) =>
      input.skipped || value === null || value === undefined
        ? null
        : Math.min(value, responseMs, maxFirstChoiceMs);
    return {
      ...session,
      responses: [
        ...session.responses,
        {
          imageId: order[index],
          orderIndex: index,
          valence: input.valence,
          arousal: input.arousal,
          ...(input.skipped ? { skipped: true } : {}),
          responseMs,
          valenceFirstMs: firstMs(session.currentValenceFirstMs),
          arousalFirstMs: firstMs(session.currentArousalFirstMs),
          respondedAt: new Date().toISOString(),
        },
      ],
      currentImageElapsedMs: 0,
      currentValenceFirstMs: null,
      currentArousalFirstMs: null,
    };
  });
}

// 현재 이미지에서 척도를 처음 고른 순간의 누적 표시 시간을 한 번만 기록한다.
// 이미 기록돼 있으면(바꿔 고르거나 새로고침 후 다시 골라도) 값을 유지한다.
export function recordFirstChoiceMs(
  kind: "valence" | "arousal",
  elapsedMs: number,
) {
  const key =
    kind === "valence" ? "currentValenceFirstMs" : "currentArousalFirstMs";
  updateSession((session) =>
    session[key] === null || session[key] === undefined
      ? {
          ...session,
          [key]: Math.min(Math.max(0, Math.round(elapsedMs)), maxFirstChoiceMs),
        }
      : session,
  );
}

// 새로고침·탭 숨김으로 끊기기 전까지 표시된 시간을 현재 이미지의 누적 시간에 더한다.
export function addCurrentImageElapsedMs(deltaMs: number) {
  if (deltaMs <= 0) {
    return;
  }
  updateSession((session) => ({
    ...session,
    currentImageElapsedMs: session.currentImageElapsedMs + Math.round(deltaMs),
  }));
}
