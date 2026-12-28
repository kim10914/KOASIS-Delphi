export type ScaleValue = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type Participant = {
  name: string;
  birthDate: string;
  gender: string;
  job: string;
  region: string;
};

export type PrivacyConsent = {
  agreed: true;
  at: string;
  textVersion: string;
};

export type ImageResponse = {
  imageId: string;
  // 이미지 표시 순서(0부터)
  orderIndex: number;
  // 이미지 로딩 실패로 건너뛴 응답은 null이다.
  valence: ScaleValue | null;
  arousal: ScaleValue | null;
  // 이미지가 화면에 표시된 누적 시간(ms). 새로고침 전후 구간을 합산한다.
  responseMs: number;
  // 각 척도를 처음 고른 순간의 누적 표시 시간(ms). responseMs와 같은 기준이며 이후 바꿔도 덮어쓰지 않는다.
  // 건너뛴 응답과 이전 형식 응답은 null 또는 없음이다.
  valenceFirstMs?: number | null;
  arousalFirstMs?: number | null;
  respondedAt: string;
  // 이미지를 불러오지 못해 건너뛴 경우 true
  skipped?: boolean;
};

export type MoodQuadrant =
  | "highEnergyNegative"
  | "highEnergyPositive"
  | "lowEnergyNegative"
  | "lowEnergyPositive";

// 이미지 사분면: 쾌·불쾌(valence) × 각성 고·저(arousal). 무드미터 사분면(MoodQuadrant)과 같은 이름을 쓴다.
export type ImageQuadrant = MoodQuadrant;

// 이미지 선택 방식. random: 전체 무작위, balanced: 사분면별 균등 추출
export type ImageSelection = "random" | "balanced";

// 이미지 목록의 한 항목. id는 라벨 시트의 OASIS 번호이고, 표시용 사본은 Storage 버킷의 <id>.jpg 이다.
export type SurveyImageItem = {
  id: string;
  quadrant: ImageQuadrant;
};

export type MoodMeter = {
  quadrant: MoodQuadrant;
  emotion: string;
};

export type MoodPhase = "pre" | "post";

// 6x6 격자에서 선택한 한 칸(row, col은 1부터).
export type MoodCheck = MoodMeter & {
  row: number;
  col: number;
  checkedAt: string;
};

// 사후 8x8 레이어드 프리즘 두 축 원점수(0-7)
export type PrismAxisScore = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type PrismSelectionMethod =
  "nearby" | "more" | "search" | "custom" | "none";

export type PrismEmotion = {
  id: string;
  label: string;
  rootWords: string[];
  quadrants: MoodQuadrant[];
  summary: string;
  signals: string;
  situations: string;
  question: string;
  action: string;
  similar: string;
};

export type PrismPlacement = {
  placementId: string;
  emotionId: string;
  label: string;
  quadrant: MoodQuadrant;
  x: number;
  y: number;
  gridX: PrismAxisScore;
  gridY: PrismAxisScore;
};

// 사후 8x8 레이어드 프리즘 응답. 검색·직접입력·미선택으로 두 축 원점수를 바꾸지 않는다.
export type PostPrismCheck = {
  quadrant: MoodQuadrant;
  valenceScore: PrismAxisScore;
  energyScore: PrismAxisScore;
  selectionMethod: PrismSelectionMethod;
  emotionId: string | null;
  emotion: string | null;
  customEmotion: string | null;
  checkedAt: string;
};

export type SessionType = "full" | "quick_mood";

// 사후 응답은 기존 6x6(하위 호환) 또는 신규 8x8 레이어드 프리즘이다.
export type PostMoodValue = MoodCheck | PostPrismCheck;

// 같은 탭에서 조사를 이어가기 위해 sessionStorage에 보관하는 진행 상태.
export type SurveySession = {
  // 저장 형식 버전. 2부터 arousal 저장값이 OASIS 방향이다(1 또는 없음: 화면 방향 값).
  schemaVersion: number;
  sessionId: string;
  // 반복 검사 종류. 기본값 'full'(전체 검사), 같은 날 2회차 이후 'quick_mood'(정서 기록).
  sessionType?: SessionType;
  // 기기 저장 동의 시 생성·연결되는 기기 무작위 번호(UUID). 미동의는 null.
  deviceId?: string | null;
  // 완료 시 이 기기(localStorage)에 기록을 저장할지 여부.
  saveToDevice?: boolean;
  startedAt: string;
  participant: Participant;
  privacyConsent: PrivacyConsent | null;
  preMood: MoodCheck | null;
  // 세션 시작 시 한 번 확정한 이미지 표시 순서. 새로고침해도 바뀌지 않는다.
  imageOrder: string[] | null;
  responses: ImageResponse[];
  // 아직 응답하지 않은 현재 이미지의 누적 표시 시간(ms)
  currentImageElapsedMs: number;
  // 현재 이미지에서 각 척도를 처음 고른 순간의 누적 표시 시간(ms). 고르기 전에는 null, 이전 형식 세션에는 없다.
  currentValenceFirstMs?: number | null;
  currentArousalFirstMs?: number | null;
  postMood: PostMoodValue | null;
};

// 저장소(Supabase 등)로 보내는 최종 제출 데이터. 모든 항목이 같은 sessionId에 묶인다.
export type SurveySubmission = {
  sessionId: string;
  deviceId: string | null;
  sessionType: SessionType;
  durationMs: number;
  startedAt: string;
  completedAt: string;
  uiType: string;
  participant: Participant;
  privacyConsent: PrivacyConsent;
  preMood: MoodCheck | null;
  imageOrder: string[];
  responses: ImageResponse[];
  postMood: PostMoodValue;
};

// 본조사 응답의 집계값. 개별 응답과 이미지 id는 담지 않고, 건너뛴 응답은 제외한 합계만 둔다.
export type ImageScaleTotals = {
  validCount: number;
  valenceSum: number;
  // arousal 저장값(OASIS 방향, 클수록 각성 높음)의 합
  arousalSum: number;
};

// 결과 화면 표시용 최소 요약. 저장 성공 후 진행 상태를 지워도 결과 화면이 쓸 수 있게 남긴다.
export type SurveyResultSummary = {
  sessionId: string;
  sessionType?: SessionType;
  completedAt?: string;
  durationMs?: number;
  participantName: string;
  // 본조사 응답 집계. 유효 응답이 없거나 정서 기록(quick_mood)이면 null이다.
  imageScale: ImageScaleTotals | null;
  postMood: PostMoodValue;
};

// 기기(localStorage)에 보관하는 완료 검사 1건 요약. 사진별 응답 시간은 저장·표시하지 않는다.
export type DeviceHistoryEntry = {
  sessionId: string;
  completedAt: string;
  durationMs: number;
  sessionType: SessionType;
  quadrant: MoodQuadrant;
  valenceScore: PrismAxisScore | null;
  energyScore: PrismAxisScore | null;
  selectionMethod: PrismSelectionMethod | null;
  emotionId: string | null;
  emotion: string | null;
  customEmotion: string | null;
};

// 기기 저장에 동의한 참여자의 로컬 프로필 및 지난 기록.
export type DeviceProfile = {
  schemaVersion: number;
  deviceId: string;
  participant: Participant;
  privacyConsent: PrivacyConsent;
  deviceConsentAt: string;
  history: DeviceHistoryEntry[];
};
