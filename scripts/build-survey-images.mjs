// 라벨 시트(CSV)와 원본 이미지 폴더를 대조해 이미지 매니페스트와 표시용 사본을 만든다. (#36)
// 사용법:
//   node scripts/build-survey-images.mjs <라벨CSV> <원본폴더> <출력폴더> [--manifest <경로>] [--dry-run]
//   --manifest: 매니페스트 출력 경로 (기본 src/constants/surveyImages.json)
//   --dry-run : 대조 결과만 출력하고 파일을 쓰지 않는다
// 원본 폴더는 읽기만 한다. 표시용 사본은 <출력폴더>/<이미지ID>.jpg 로 저장하며 저장소에 커밋하지 않는다.
// 사본 규칙: 긴 변 1080px(작으면 확대하지 않음), JPEG 품질 85, sRGB, EXIF 방향 반영, 메타데이터 제거.
// 필요 패키지: sharp (next 와 함께 설치되어 있다)
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { extname, join, resolve } from "node:path";

const quadrantByLabel = {
  "긍정 - 고각성": "highEnergyPositive",
  "부정 - 고각성": "highEnergyNegative",
  "긍정 - 저각성": "lowEnergyPositive",
  "부정 - 저각성": "lowEnergyNegative",
};
const holdStatus = "보류";
// 명시적 제외 목록(정규화한 Theme). #76 보류 항목이 모두 확정되어 현재는 비어 있다.
const excludedThemeKeys = new Map();
const imageExtensions = [".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"];
const { extension } = JSON.parse(
  readFileSync(resolve("src/config/imageStorage.json"), "utf8"),
);
const longSide = 1080;
const jpegQuality = 85;

const args = process.argv.slice(2);
const positional = [];
let manifestPath = "src/constants/surveyImages.json";
let dryRun = false;
for (let index = 0; index < args.length; index += 1) {
  if (args[index] === "--manifest") {
    manifestPath = args[index + 1];
    index += 1;
  } else if (args[index] === "--dry-run") {
    dryRun = true;
  } else {
    positional.push(args[index]);
  }
}
if (positional.length < 3) {
  console.error(
    "사용법: node scripts/build-survey-images.mjs <라벨CSV> <원본폴더> <출력폴더> [--manifest <경로>] [--dry-run]",
  );
  process.exit(1);
}
const [csvPath, sourceDir, outputDir] = positional.map((value) =>
  resolve(value),
);

// 따옴표 안의 쉼표·줄바꿈을 처리하는 CSV 파서
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inQuotes) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") {
        index += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

// Theme 과 파일명을 비교하는 키: 확장자 제거, 끝의 _ 제거, 공백 정규화, 대소문자 무시
function normalizeKey(value) {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .replace(/_+$/, "")
    .trim()
    .toLowerCase();
}

function stripExtension(fileName) {
  return fileName.slice(0, fileName.length - extname(fileName).length);
}

const csvRows = parseCsv(readFileSync(csvPath, "utf8").replace(/^﻿/, ""));
// 1~2행은 제목과 헤더다. 열: 번호, 순번, Theme, ..., 상태(12번째), 정서가/각성도(13번째)
const sheetRows = csvRows
  .slice(2)
  .filter((cells) => /^I\d+$/.test((cells[0] ?? "").trim()))
  .map((cells) => ({
    id: cells[0].trim(),
    theme: (cells[2] ?? "").trim(),
    status: (cells[11] ?? "").trim(),
    quadrantLabel: (cells[12] ?? "").trim(),
  }));

const files = readdirSync(sourceDir, { withFileTypes: true })
  .filter(
    (entry) =>
      entry.isFile() &&
      imageExtensions.includes(extname(entry.name).toLowerCase()),
  )
  .map((entry) => entry.name);

const filesByKey = new Map();
for (const name of files) {
  const key = normalizeKey(stripExtension(name));
  filesByKey.set(key, [...(filesByKey.get(key) ?? []), name]);
}
const rowsByKey = new Map();
for (const row of sheetRows) {
  const key = normalizeKey(row.theme);
  rowsByKey.set(key, [...(rowsByKey.get(key) ?? []), row]);
}

// 시트에 없는 이미지의 추가 라벨 목록. 라벨 출처는 시트가 아니라 교수님 결정(2026-12-18, 사용자 전달)이다.
// OASIS 900장에 없는 이미지라 OASIS 번호(I) 대신 접두사 K 를 쓴다. 시트 CSV 는 수정하지 않는다.
const extraLabels = [
  { id: "K1", file: "Animal carcass 7.jpg", quadrant: "highEnergyNegative" },
  { id: "K2", file: "Animal carcass 8.jpeg", quadrant: "highEnergyNegative" },
  { id: "K3", file: "Animal carcass 9.png", quadrant: "highEnergyNegative" },
  { id: "K4", file: "Animal carcass 10.jpeg", quadrant: "highEnergyNegative" },
];

// 시트 행(정규화한 Theme)에 쓸 파일을 직접 지정하는 목록. 파일명으로 추정하지 않고 사용자 확정(2026-12-18, #76)만 둔다.
// ID 와 사분면은 시트 행의 OASIS 번호·라벨을 그대로 쓴다. 지정한 행은 이름 대응 규칙보다 우선한다.
const fileOverrides = new Map([
  ["angry pose 1", "Angry pose1_2.jpeg"],
  ["angry pose 2", "Angry pose2.jpeg"],
  ["bar 2", "Bar2.jpeg"],
  ["car 2", "Car 2.jpg_.jpeg"],
  // 시트 철자는 Picnic, 파일 철자는 Picinc
  ["picnic 1", "Picinc 1_.jpeg"],
  ["picnic 2", "Picinc 2_.jpeg"],
  // Dirt 2.jpg 는 쓰지 않는다.
  ["dirt 2", "Dirt 2_.jpg"],
  // 중복 파일 5건 최종본 확정 (2026-12-18, #76: jpg 우선, (1) 있으면 원본)
  ["alcohol 5", "Alcohol 5.jpg"],
  ["animal carcass 3", "Animal carcass 3.jpg"],
  ["fire 11", "Fire 11.jpg"],
  ["dessert 7", "Dessert 7.jpg"],
  ["flood 3", "Flood 3_.PNG"],
]);
for (const [key, file] of fileOverrides) {
  if (!files.includes(file)) {
    console.error(`지정 파일이 원본 폴더에 없습니다: ${key} -> ${file}`);
    process.exit(1);
  }
}

const included = [];
const excluded = [];
const usedFiles = new Set();
for (const row of sheetRows) {
  const key = normalizeKey(row.theme);
  const matchedFiles = fileOverrides.has(key)
    ? [fileOverrides.get(key)]
    : (filesByKey.get(key) ?? []);
  const sameThemeRows = rowsByKey.get(key) ?? [];
  const quadrant = quadrantByLabel[row.quadrantLabel];
  if (row.status === holdStatus) {
    excluded.push({ id: row.id, theme: row.theme, reason: "시트 상태 보류" });
  } else if (excludedThemeKeys.has(key)) {
    excluded.push({
      id: row.id,
      theme: row.theme,
      reason: `명시적 제외 목록: ${excludedThemeKeys.get(key)}`,
    });
  } else if (!quadrant) {
    excluded.push({
      id: row.id,
      theme: row.theme,
      reason: `사분면 라벨 없음 (${row.quadrantLabel || "빈 값"})`,
    });
  } else if (sameThemeRows.length > 1) {
    excluded.push({
      id: row.id,
      theme: row.theme,
      reason: "시트에 같은 Theme 행이 둘 이상",
    });
  } else if (matchedFiles.length === 0) {
    excluded.push({
      id: row.id,
      theme: row.theme,
      reason: "대응하는 파일 없음",
    });
  } else if (matchedFiles.length > 1) {
    excluded.push({
      id: row.id,
      theme: row.theme,
      reason: `파일 ${matchedFiles.length}개 대응 (${matchedFiles.join(", ")})`,
    });
  } else {
    included.push({ id: row.id, quadrant, file: matchedFiles[0] });
    usedFiles.add(matchedFiles[0]);
  }
}
for (const extra of extraLabels) {
  if (!files.includes(extra.file)) {
    console.error(`추가 라벨 파일이 원본 폴더에 없습니다: ${extra.file}`);
    process.exit(1);
  }
  if (usedFiles.has(extra.file)) {
    console.error(`추가 라벨 파일이 이미 시트 행과 대응합니다: ${extra.file}`);
    process.exit(1);
  }
  included.push(extra);
  usedFiles.add(extra.file);
}
const unlabeledFiles = files.filter((name) => !usedFiles.has(name));

const counts = {};
for (const item of included) {
  counts[item.quadrant] = (counts[item.quadrant] ?? 0) + 1;
}
console.log(`시트 행 ${sheetRows.length}개, 원본 파일 ${files.length}개`);
console.log(
  `포함 ${included.length}장, 시트 행 제외 ${excluded.length}건, 사용되지 않은 파일 ${unlabeledFiles.length}개`,
);
console.log(
  `사분면별: ${Object.entries(counts)
    .map(([quadrant, count]) => `${quadrant}=${count}`)
    .join(", ")}`,
);
console.log("\n[제외된 시트 행]");
excluded.forEach((item) =>
  console.log(`- ${item.id} ${item.theme}: ${item.reason}`),
);
console.log("\n[사용되지 않은 원본 파일]");
unlabeledFiles.forEach((name) => console.log(`- ${name}`));

if (dryRun) {
  console.log("\n--dry-run: 파일을 쓰지 않았습니다.");
  process.exit(0);
}

const { default: sharp } = await import("sharp");
mkdirSync(outputDir, { recursive: true });

const sizes = [];
for (const item of included) {
  const outputPath = join(outputDir, `${item.id}.${extension}`);
  await sharp(join(sourceDir, item.file))
    // EXIF 방향을 픽셀에 반영한다. (메타데이터는 기본 동작대로 출력에서 제거된다)
    .rotate()
    .resize({
      width: longSide,
      height: longSide,
      fit: "inside",
      withoutEnlargement: true,
    })
    // 투명 영역이 있는 PNG 등은 흰 배경에 합성한다.
    .flatten({ background: "#ffffff" })
    .toColorspace("srgb")
    .jpeg({ quality: jpegQuality, mozjpeg: true })
    .toFile(outputPath);
  sizes.push(statSync(outputPath).size);
}

// 매니페스트에는 앱이 쓰는 id, quadrant 만 남긴다. (원본 파일명은 넣지 않는다)
// I 번호 순, 그 뒤에 K 번호 순
const sortKey = (id) => (id.startsWith("K") ? 1000 : 0) + Number(id.slice(1));
const sortedIncluded = [...included].sort(
  (a, b) => sortKey(a.id) - sortKey(b.id),
);
const manifest = sortedIncluded.map(({ id, quadrant }) => ({ id, quadrant }));
writeFileSync(
  resolve(manifestPath),
  `${JSON.stringify(manifest, null, 2)}\n`,
  "utf8",
);

sizes.sort((a, b) => a - b);
const total = sizes.reduce((sum, value) => sum + value, 0);
const mb = (value) => `${(value / 1024 / 1024).toFixed(2)}MB`;
console.log(`\n표시용 사본 ${sizes.length}장 -> ${outputDir}`);
console.log(
  `총 ${mb(total)}, 평균 ${mb(total / sizes.length)}, 중간값 ${mb(sizes[Math.floor(sizes.length / 2)])}, 최대 ${mb(sizes[sizes.length - 1])}`,
);
console.log(`매니페스트 -> ${resolve(manifestPath)}`);
