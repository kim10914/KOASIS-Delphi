// 이미지 매니페스트와 표시용 사본 폴더를 대조해 검증한다. (#36)
// (인자가 필요해 CI 에서는 돌리지 않는다. 사본은 저장소 밖에 있으므로 이미지를 올리기 전에 사람이 실행한다.)
// 사용법: node scripts/check-survey-images.mjs <사본폴더> [매니페스트] [세션당이미지수]
//   사본폴더: scripts/build-survey-images.mjs 가 만든 <이미지ID>.jpg 폴더
//   기본값: 매니페스트 src/constants/surveyImages.json, 세션당 이미지 수는 src/config/survey.json 의 imageCount
// 검사: 매니페스트 항목마다 사본이 있고 JPEG 형식인지, 사본에 매니페스트에 없는 파일이 없는지,
//       사분면 값이 올바르고 사분면별 개수가 세션당 필요 수(imageCount / 사분면 수) 이상인지.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const surveyConfig = JSON.parse(
  readFileSync(resolve("src/config/survey.json"), "utf8"),
);
const quadrants = surveyConfig.quadrants;
const { extension, maxBytes } = JSON.parse(
  readFileSync(resolve("src/config/imageStorage.json"), "utf8"),
);

if (!process.argv[2]) {
  console.error(
    "사용법: node scripts/check-survey-images.mjs <사본폴더> [매니페스트] [세션당이미지수]",
  );
  process.exit(1);
}
const imageDir = resolve(process.argv[2]);
const manifestPath = resolve(process.argv[3] ?? "src/constants/surveyImages.json");
const imageCount = Number(process.argv[4] ?? surveyConfig.imageCount);

const errors = [];

if (!existsSync(manifestPath)) {
  console.error(`매니페스트를 찾을 수 없습니다: ${manifestPath}`);
  process.exit(1);
}
if (!existsSync(imageDir)) {
  console.error(`사본 폴더를 찾을 수 없습니다: ${imageDir}`);
  process.exit(1);
}
if (
  !Number.isInteger(imageCount) ||
  imageCount <= 0 ||
  imageCount % quadrants.length !== 0
) {
  console.error(
    `세션당 이미지 수는 ${quadrants.length}의 배수인 양의 정수여야 합니다: ${imageCount}`,
  );
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
if (!Array.isArray(manifest)) {
  console.error("매니페스트는 배열이어야 합니다.");
  process.exit(1);
}

const files = readdirSync(imageDir, { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name);
const fileSet = new Set(files);

const seenIds = new Set();
const matchedFiles = new Set();
const counts = Object.fromEntries(quadrants.map((quadrant) => [quadrant, 0]));

manifest.forEach((item, index) => {
  const id = typeof item?.id === "string" ? item.id.trim() : "";
  if (!id) {
    errors.push(`#${index + 1}: id가 비어 있습니다.`);
    return;
  }
  if (seenIds.has(id)) {
    errors.push(`중복 ID: ${id}`);
    return;
  }
  seenIds.add(id);

  if (!quadrants.includes(item.quadrant)) {
    errors.push(
      `${id}: 사분면 값이 올바르지 않습니다. (${item.quadrant ?? "없음"}) 허용값: ${quadrants.join(", ")}`,
    );
  } else {
    counts[item.quadrant] += 1;
  }

  // 앱(getImageSrc)과 같은 규칙: 객체 이름은 <id>.jpg
  const expectedFile = `${id}.${extension}`;
  if (!fileSet.has(expectedFile)) {
    errors.push(`${id}: 사본이 없습니다. (기대 파일명: ${expectedFile})`);
    return;
  }
  matchedFiles.add(expectedFile);
  const path = join(imageDir, expectedFile);
  const header = readFileSync(path).subarray(0, 3);
  if (statSync(path).size > maxBytes) {
    errors.push(`${expectedFile}: 버킷 크기 제한(${maxBytes}바이트)을 넘습니다.`);
  }
  if (statSync(path).size === 0 || header[0] !== 0xff || header[1] !== 0xd8) {
    errors.push(`${expectedFile}: JPEG 파일이 아닙니다.`);
  }
});

for (const name of files) {
  if (!matchedFiles.has(name)) {
    errors.push(`${name}: 매니페스트에 없는 파일입니다.`);
  }
}

const perQuadrant = imageCount / quadrants.length;
for (const quadrant of quadrants) {
  if (counts[quadrant] < perQuadrant) {
    errors.push(
      `${quadrant}: 이미지가 부족합니다. (세션당 필요 ${perQuadrant}, 보유 ${counts[quadrant]})`,
    );
  }
}

console.log(`매니페스트 ${manifest.length}개, 사본 파일 ${files.length}개`);
console.log(
  `사분면별 개수: ${quadrants.map((q) => `${q}=${counts[q]}`).join(", ")} (세션당 사분면별 필요 ${perQuadrant})`,
);
if (errors.length > 0) {
  console.error(`\n검증 실패 (${errors.length}건):`);
  errors.forEach((message) => console.error(`- ${message}`));
  process.exit(1);
}
console.log("검증 통과");
