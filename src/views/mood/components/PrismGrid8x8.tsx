"use client";

import { prismAxisScores, prismText } from "@/constants/prism";
import type { PrismAxisScore } from "@/types/survey";

type PrismGrid8x8Props = {
  valence: PrismAxisScore | null;
  energy: PrismAxisScore | null;
  onSelectCell?: (valence: PrismAxisScore, energy: PrismAxisScore) => void;
};

// 사분면별 4x4 색상 단계(바깥 모서리로 갈수록 진하게, 중심에 가까울수록 연하게)
function getCellBackground(x: PrismAxisScore, y: PrismAxisScore): string {
  const isRight = x >= 4;
  const isTop = y >= 4;
  const dx = isRight ? x - 4 : 3 - x;
  const dy = isTop ? y - 4 : 3 - y;
  const intensity = (dx + dy) / 6;

  if (!isRight && isTop) {
    // 빨강 (불쾌 · 높은 에너지)
    const alpha = 0.25 + intensity * 0.55;
    return `rgb(217 95 95 / ${alpha.toFixed(2)})`;
  }
  if (isRight && isTop) {
    // 노랑 (쾌적 · 높은 에너지)
    const alpha = 0.25 + intensity * 0.55;
    return `rgb(235 178 65 / ${alpha.toFixed(2)})`;
  }
  if (!isRight && !isTop) {
    // 파랑 (불쾌 · 낮은 에너지)
    const alpha = 0.25 + intensity * 0.55;
    return `rgb(106 144 192 / ${alpha.toFixed(2)})`;
  }
  // 초록 (쾌적 · 낮은 에너지)
  const alpha = 0.25 + intensity * 0.55;
  return `rgb(98 166 122 / ${alpha.toFixed(2)})`;
}

const rowsTopToBottom: readonly PrismAxisScore[] = [7, 6, 5, 4, 3, 2, 1, 0];

export default function PrismGrid8x8({
  valence,
  energy,
  onSelectCell,
}: PrismGrid8x8Props) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-text-muted">
        {prismText.axisEnergyTop}
      </p>
      <div
        role="grid"
        aria-label="8x8 사후 프리즘"
        className="grid grid-cols-8 gap-1"
      >
        {rowsTopToBottom.map((y) =>
          prismAxisScores.map((x) => {
            const isSelected = valence === x && energy === y;
            return (
              <button
                key={`${x}-${y}`}
                type="button"
                aria-label={`기분 ${x}, 에너지 ${y}`}
                aria-pressed={isSelected}
                onClick={() => onSelectCell?.(x, y)}
                style={{ backgroundColor: getCellBackground(x, y) }}
                className={`relative flex aspect-square items-center justify-center rounded-[4px] transition-transform active:scale-95 ${
                  isSelected ? "z-10 ring-2 ring-text-strong ring-offset-1" : ""
                }`}
              >
                {isSelected ? (
                  <span
                    className="size-2 rounded-full bg-text-strong"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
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
