"use client";

import { prismText } from "@/constants/prism";
import {
  normalizePrismAxis,
  type NearbyEmotionCandidate,
} from "@/lib/prism/prismRecommend";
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
  col: number,
  rowFromBottom: number,
): string {
  const isRight =
    quadrant === "highEnergyPositive" || quadrant === "lowEnergyPositive";
  const isTop =
    quadrant === "highEnergyNegative" || quadrant === "highEnergyPositive";
  const dx = isRight ? col : 3 - col;
  const dy = isTop ? rowFromBottom : 3 - rowFromBottom;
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

function projectToSubGrid(value: number, min: number, max: number): number {
  const span = max - min;
  if (span <= 1e-6) {
    return 1;
  }
  return Math.min(3, Math.max(0, Math.floor(((value - min) / span) * 3.999)));
}

const subGridCols = [0, 1, 2, 3] as const;
const subGridRowsTopDown = [3, 2, 1, 0] as const;

export default function PrismQuadrantZoom({
  quadrant,
  valence,
  energy,
  candidates,
  selectedEmotionId,
  onSelectEmotion,
}: PrismQuadrantZoomProps) {
  // 내 위치와 주변 8개의 연속 좌표(valence_x_norm, energy_y_norm) 범위를 4x4 확대 영역에 상대 배치한다.
  const targetX = normalizePrismAxis(valence);
  const targetY = normalizePrismAxis(energy);
  const allX = [targetX, ...candidates.map((item) => item.placement.x)];
  const allY = [targetY, ...candidates.map((item) => item.placement.y)];
  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const minY = Math.min(...allY);
  const maxY = Math.max(...allY);

  const meCol = projectToSubGrid(targetX, minX, maxX);
  const meRow = projectToSubGrid(targetY, minY, maxY);

  const byCell = new Map<string, NearbyEmotionCandidate[]>();
  for (const item of candidates) {
    const col = projectToSubGrid(item.placement.x, minX, maxX);
    const row = projectToSubGrid(item.placement.y, minY, maxY);
    const key = `${col}-${row}`;
    const list = byCell.get(key) ?? [];
    list.push(item);
    byCell.set(key, list);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-medium text-text-muted">
        {prismText.axisEnergyTop}
      </p>
      <div
        role="grid"
        aria-label="선택 사분면 주변 정서 확대"
        className="grid grid-cols-4 gap-1.5"
      >
        {subGridRowsTopDown.map((row) =>
          subGridCols.map((col) => {
            const isMe = meCol === col && meRow === row;
            const cellItems = byCell.get(`${col}-${row}`) ?? [];
            return (
              <div
                key={`${col}-${row}`}
                style={{
                  backgroundColor: getQuadrantCellColor(quadrant, col, row),
                }}
                className={`flex min-h-[78px] flex-col gap-1 rounded-lg p-1.5 text-left ${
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
                          : "bg-surface/80 font-medium text-text-strong hover:bg-surface"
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
      <div className="flex items-center justify-between text-xs font-medium text-text-muted">
        <span>{prismText.axisValenceLeft}</span>
        <span>{prismText.axisValenceRight}</span>
      </div>
    </div>
  );
}
