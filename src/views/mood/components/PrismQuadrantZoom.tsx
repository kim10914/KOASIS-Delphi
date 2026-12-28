"use client";

import { prismText } from "@/constants/prism";
import type { NearbyEmotionCandidate } from "@/lib/prism/prismRecommend";
import type { MoodQuadrant, PrismAxisScore } from "@/types/survey";

type PrismQuadrantZoomProps = {
  quadrant: MoodQuadrant;
  valence: PrismAxisScore;
  energy: PrismAxisScore;
  candidates: NearbyEmotionCandidate[];
  selectedEmotionId: string | null;
  onSelectEmotion: (emotionId: string) => void;
};

function getQuadrantCellColor(
  quadrant: MoodQuadrant,
  x: PrismAxisScore,
  y: PrismAxisScore,
): string {
  const isRight = x >= 4;
  const isTop = y >= 4;
  const dx = isRight ? x - 4 : 3 - x;
  const dy = isTop ? y - 4 : 3 - y;
  const alpha = 0.2 + ((dx + dy) / 6) * 0.35;

  if (quadrant === "highEnergyNegative") {
    return `rgb(217 95 95 / ${alpha.toFixed(2)})`;
  }
  if (quadrant === "highEnergyPositive") {
    return `rgb(235 178 65 / ${alpha.toFixed(2)})`;
  }
  if (quadrant === "lowEnergyNegative") {
    return `rgb(106 144 192 / ${alpha.toFixed(2)})`;
  }
  return `rgb(98 166 122 / ${alpha.toFixed(2)})`;
}

export default function PrismQuadrantZoom({
  quadrant,
  valence,
  energy,
  candidates,
  selectedEmotionId,
  onSelectEmotion,
}: PrismQuadrantZoomProps) {
  const xCols: PrismAxisScore[] =
    quadrant === "highEnergyPositive" || quadrant === "lowEnergyPositive"
      ? [4, 5, 6, 7]
      : [0, 1, 2, 3];
  const yRows: PrismAxisScore[] =
    quadrant === "highEnergyNegative" || quadrant === "highEnergyPositive"
      ? [7, 6, 5, 4]
      : [3, 2, 1, 0];

  const byCell = new Map<string, NearbyEmotionCandidate[]>();
  for (const item of candidates) {
    const key = `${item.placement.gridX}-${item.placement.gridY}`;
    const list = byCell.get(key) ?? [];
    list.push(item);
    byCell.set(key, list);
  }

  return (
    <div
      role="grid"
      aria-label="선택 사분면 주변 정서 확대"
      className="grid grid-cols-4 gap-1.5"
    >
      {yRows.map((y) =>
        xCols.map((x) => {
          const isMe = valence === x && energy === y;
          const cellItems = byCell.get(`${x}-${y}`) ?? [];
          return (
            <div
              key={`${x}-${y}`}
              style={{ backgroundColor: getQuadrantCellColor(quadrant, x, y) }}
              className={`flex h-[88px] flex-col gap-1 overflow-y-auto rounded-lg p-1.5 text-left ${
                isMe ? "ring-2 ring-text-strong" : ""
              }`}
            >
              {isMe ? (
                <span className="text-[10px] leading-tight font-bold text-text-strong">
                  {prismText.myPositionMarker}
                </span>
              ) : null}
              {cellItems.map(({ emotion }) => {
                const isSelected = selectedEmotionId === emotion.id;
                return (
                  <button
                    key={emotion.id}
                    type="button"
                    onClick={() => onSelectEmotion(emotion.id)}
                    className={`rounded px-1 py-0.5 text-left text-[11px] leading-tight break-keep transition-colors ${
                      isSelected
                        ? "bg-text-strong font-semibold text-surface"
                        : "bg-surface/75 font-medium text-text-strong hover:bg-surface"
                    }`}
                  >
                    {emotion.label}
                  </button>
                );
              })}
            </div>
          );
        }),
      )}
    </div>
  );
}
