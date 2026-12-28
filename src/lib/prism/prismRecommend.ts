import prismEmotionsData from "@/constants/prismEmotions.json";
import prismPlacementsData from "@/constants/prismPlacements.json";
import type {
  MoodQuadrant,
  PostMoodValue,
  PostPrismCheck,
  PrismAxisScore,
  PrismEmotion,
  PrismPlacement,
} from "@/types/survey";

const prismEmotions = prismEmotionsData as PrismEmotion[];
const prismPlacements = prismPlacementsData as PrismPlacement[];

const emotionById = new Map<string, PrismEmotion>(
  prismEmotions.map((emotion) => [emotion.id, emotion]),
);

export type NearbyEmotionCandidate = {
  placement: PrismPlacement;
  emotion: PrismEmotion;
  distance: number;
};

export function isPostPrismCheck(
  value: PostMoodValue | null | undefined,
): value is PostPrismCheck {
  return value !== null && value !== undefined && "valenceScore" in value;
}

export function getPrismQuadrant(
  valence: PrismAxisScore,
  energy: PrismAxisScore,
): MoodQuadrant {
  if (valence < 4 && energy >= 4) {
    return "highEnergyNegative";
  }
  if (valence >= 4 && energy >= 4) {
    return "highEnergyPositive";
  }
  if (valence < 4 && energy < 4) {
    return "lowEnergyNegative";
  }
  return "lowEnergyPositive";
}

export function normalizePrismAxis(score: PrismAxisScore): number {
  return (score - 3.5) / 3.5;
}

function getSortedQuadrantCandidates(
  valence: PrismAxisScore,
  energy: PrismAxisScore,
): NearbyEmotionCandidate[] {
  const quadrant = getPrismQuadrant(valence, energy);
  const targetX = normalizePrismAxis(valence);
  const targetY = normalizePrismAxis(energy);

  const ranked = prismPlacements
    .filter((placement) => placement.quadrant === quadrant)
    .map((placement) => ({
      placement,
      emotion: emotionById.get(placement.emotionId),
      distance: Math.hypot(placement.x - targetX, placement.y - targetY),
    }))
    .filter(
      (
        item,
      ): item is {
        placement: PrismPlacement;
        emotion: PrismEmotion;
        distance: number;
      } => item.emotion !== undefined,
    )
    .sort(
      (a, b) =>
        a.distance - b.distance ||
        Number(a.placement.emotionId) - Number(b.placement.emotionId),
    );

  const deduped: NearbyEmotionCandidate[] = [];
  const seen = new Set<string>();
  for (const item of ranked) {
    if (!seen.has(item.placement.emotionId)) {
      seen.add(item.placement.emotionId);
      deduped.push(item);
    }
  }
  return deduped;
}

/**
 * 동일 사분면에서 연속 좌표 기준 가까운 순서대로 중복 ID를 제거해 최대 8개를 반환한다.
 */
export function getNearbyEmotions(
  valence: PrismAxisScore,
  energy: PrismAxisScore,
  limit = 8,
): NearbyEmotionCandidate[] {
  return getSortedQuadrantCandidates(valence, energy).slice(0, limit);
}

/**
 * "더 보기"용: 같은 사분면에서 주변 8개를 제외한 나머지 정서를 거리순으로 반환한다.
 */
export function getMoreQuadrantEmotions(
  valence: PrismAxisScore,
  energy: PrismAxisScore,
  skip = 8,
): NearbyEmotionCandidate[] {
  return getSortedQuadrantCandidates(valence, energy).slice(skip);
}

function normalizeQuery(text: string) {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * 사분면과 무관하게 297개 전체 정서에서 표시명과 기본형(원어)을 검색한다.
 */
export function searchAllEmotions(query: string): PrismEmotion[] {
  const normalized = normalizeQuery(query);
  if (!normalized) {
    return [];
  }
  const scored: { emotion: PrismEmotion; rank: number }[] = [];
  for (const emotion of prismEmotions) {
    const labelNorm = normalizeQuery(emotion.label);
    const rootsNorm = emotion.rootWords.map(normalizeQuery);
    if (labelNorm === normalized || rootsNorm.includes(normalized)) {
      scored.push({ emotion, rank: 0 });
    } else if (
      labelNorm.startsWith(normalized) ||
      rootsNorm.some((root) => root.startsWith(normalized))
    ) {
      scored.push({ emotion, rank: 1 });
    } else if (
      labelNorm.includes(normalized) ||
      rootsNorm.some((root) => root.includes(normalized))
    ) {
      scored.push({ emotion, rank: 2 });
    }
  }
  scored.sort(
    (a, b) => a.rank - b.rank || Number(a.emotion.id) - Number(b.emotion.id),
  );
  return scored.map((item) => item.emotion);
}

export function getEmotionById(
  id: string | null | undefined,
): PrismEmotion | null {
  if (!id) {
    return null;
  }
  return emotionById.get(id) ?? null;
}

export function getAllPrismEmotions(): readonly PrismEmotion[] {
  return prismEmotions;
}
