// 프리즘 정서 데이터(297개)·좌표(307배치) 정합성과 64조합 추천 결과를 검증한다. (#89)
// 사용법:
//   node scripts/check-prism-data.mjs [64조합검수CSV]
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const emotions = JSON.parse(
  readFileSync(resolve("src/constants/prismEmotions.json"), "utf8"),
);
const placements = JSON.parse(
  readFileSync(resolve("src/constants/prismPlacements.json"), "utf8"),
);

const validQuadrants = new Set([
  "highEnergyNegative",
  "highEnergyPositive",
  "lowEnergyNegative",
  "lowEnergyPositive",
]);
const forbiddenSnippets = [
  "연구팀 근거",
  "영문 대응어 후보",
  "좌표·어휘 근거",
  "직접 연구 대조 필요",
];

function fail(message) {
  console.error(`프리즘 데이터 검증 실패: ${message}`);
  process.exit(1);
}

if (emotions.length !== 297) {
  fail(`정서 개수가 297이 아닙니다: ${emotions.length}`);
}
if (placements.length !== 307) {
  fail(`배치 개수가 307이 아닙니다: ${placements.length}`);
}

const emotionById = new Map();
for (let i = 0; i < emotions.length; i += 1) {
  const item = emotions[i];
  const expectedId = String(i + 1).padStart(3, "0");
  if (item.id !== expectedId) {
    fail(`ID 순서 불일치: 기대 ${expectedId}, 실제 ${item.id}`);
  }
  if (!item.label || !item.summary || !item.question) {
    fail(`필수 설명 누락(${item.id}): label/summary/question 확인 필요`);
  }
  const combined = [
    item.label,
    item.summary,
    item.signals,
    item.situations,
    item.question,
    item.action,
    item.similar,
  ].join("\n");
  for (const snippet of forbiddenSnippets) {
    if (combined.includes(snippet)) {
      fail(`내부 검토 문구 노출(${item.id}): ${snippet}`);
    }
  }
  emotionById.set(item.id, item);
}

for (const p of placements) {
  if (!emotionById.has(p.emotionId)) {
    fail(`배치 ${p.placementId} 의 emotionId(${p.emotionId})가 정서 목록에 없습니다.`);
  }
  if (!validQuadrants.has(p.quadrant)) {
    fail(`배치 ${p.placementId} 의 사분면 오류: ${p.quadrant}`);
  }
  if (
    !Number.isInteger(p.gridX) ||
    p.gridX < 0 ||
    p.gridX > 7 ||
    !Number.isInteger(p.gridY) ||
    p.gridY < 0 ||
    p.gridY > 7
  ) {
    fail(`배치 ${p.placementId} 의 격자 좌표 범위 오류: (${p.gridX}, ${p.gridY})`);
  }
}

function getQuadrant(valence, energy) {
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

function getNearbyIds(valence, energy) {
  const quadrant = getQuadrant(valence, energy);
  const tx = (valence - 3.5) / 3.5;
  const ty = (energy - 3.5) / 3.5;
  const sorted = placements
    .filter((p) => p.quadrant === quadrant)
    .map((p) => ({
      emotionId: p.emotionId,
      dist: Math.hypot(p.x - tx, p.y - ty),
    }))
    .sort((a, b) => a.dist - b.dist || Number(a.emotionId) - Number(b.emotionId));

  const result = [];
  const seen = new Set();
  for (const item of sorted) {
    if (!seen.has(item.emotionId)) {
      seen.add(item.emotionId);
      result.push(item.emotionId);
      if (result.length === 8) {
        break;
      }
    }
  }
  return result;
}

// PDF p.5 경계 테스트: (3, 3)에서 시원섭섭한(155)은 주변 후보, (4, 3)에서는 주변 후보가 아님(전체 검색 선택)
const near33 = getNearbyIds(3, 3);
const near43 = getNearbyIds(4, 3);
if (!near33.includes("155")) {
  fail(`경계 테스트 실패: (3, 3) 주변 후보에 ID 155 없음 (${near33.join(", ")})`);
}
if (near43.includes("155")) {
  fail(`경계 테스트 실패: (4, 3) 주변 후보에 ID 155 포함됨 (${near43.join(", ")})`);
}

// 선택적 64조합 검수 CSV 대조
const goldenCsvPath = process.argv[2];
if (goldenCsvPath) {
  const raw = readFileSync(resolve(goldenCsvPath), "utf8").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (inQuotes) {
      if (ch === '"' && raw[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && raw[i + 1] === "\n") {
        i += 1;
      }
      if (cell !== "" || row.length > 0) {
        row.push(cell);
        rows.push(row);
      }
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  const headers = rows[0].map((h) => h.trim());
  const col = Object.fromEntries(headers.map((h, i) => [h, i]));
  let matched = 0;
  for (const cells of rows.slice(1)) {
    if (cells.length < headers.length) {
      continue;
    }
    const vx = Number(cells[col.valence_input_0to7]);
    const ey = Number(cells[col.energy_input_0to7]);
    const expected = Array.from({ length: 8 }, (_, k) =>
      cells[col[`nearby_${k + 1}_id`]].trim().padStart(3, "0"),
    );
    const actual = getNearbyIds(vx, ey);
    if (actual.join(",") !== expected.join(",")) {
      fail(
        `64조합 불일치 (${vx}, ${ey}): 기대 [${expected.join(",")}], 실제 [${actual.join(",")}]`,
      );
    }
    matched += 1;
  }
  if (matched !== 64) {
    fail(`64조합 검수 CSV 행 수 오류: ${matched}`);
  }
  console.log(`프리즘 64조합 검수 CSV 전수 일치 통과 (${matched}/64)`);
}

console.log(
  `프리즘 데이터 검증 통과 (정서 ${emotions.length}개, 배치 ${placements.length}개, 경계 테스트 통과)`,
);
