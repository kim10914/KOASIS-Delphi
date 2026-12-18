// src/constants/surveyImages.json 에서 DB 이미지 라벨 표 마이그레이션을 생성·검사한다. (#82)
// 사용법:
//   node scripts/generate-image-labels-migration.mjs          # 마이그레이션 SQL 생성
//   node scripts/generate-image-labels-migration.mjs --check  # 매니페스트와 SQL 일치 여부 검사
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const manifestPath = resolve("src/constants/surveyImages.json");
const migrationPath = resolve(
  "supabase/migrations/20261218020000_mm_survey_images_labels.sql",
);

const validQuadrants = new Set([
  "highEnergyPositive",
  "highEnergyNegative",
  "lowEnergyPositive",
  "lowEnergyNegative",
]);
const validIdPattern = /^[A-Za-z0-9_-]+$/;

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
if (!Array.isArray(manifest) || manifest.length === 0) {
  console.error("surveyImages.json 이 비어 있거나 배열이 아닙니다.");
  process.exit(1);
}

const seen = new Set();
for (const entry of manifest) {
  if (typeof entry?.id !== "string" || !validIdPattern.test(entry.id)) {
    console.error(`유효하지 않은 이미지 ID: ${String(entry?.id)}`);
    process.exit(1);
  }
  if (seen.has(entry.id)) {
    console.error(`중복된 이미지 ID: ${entry.id}`);
    process.exit(1);
  }
  seen.add(entry.id);
  if (!validQuadrants.has(entry.quadrant)) {
    console.error(
      `유효하지 않은 사분면(${entry.id}): ${String(entry?.quadrant)}`,
    );
    process.exit(1);
  }
}

const valueLines = manifest.map(
  (entry, index) =>
    `  ('${entry.id}', '${entry.quadrant}')${index === manifest.length - 1 ? "" : ","}`,
);

const generatedSql = [
  "-- K-OASIS 본조사 이미지 사분면 라벨 표. (#82)",
  "-- 이 파일은 scripts/generate-image-labels-migration.mjs 가 src/constants/surveyImages.json 에서 자동 생성한다.",
  "-- 직접 수정하지 말고 매니페스트 변경 후 스크립트를 다시 실행한다.",
  "-- 운영 DB SQL Editor 에서 여러 번 실행해도 안전하다(idempotent).",
  "",
  "create table if not exists public.mm_survey_images (",
  "  image_id text primary key,",
  "  quadrant text not null check (",
  "    quadrant in (",
  "      'highEnergyPositive',",
  "      'highEnergyNegative',",
  "      'lowEnergyPositive',",
  "      'lowEnergyNegative'",
  "    )",
  "  )",
  ");",
  "",
  "alter table public.mm_survey_images enable row level security;",
  "",
  "-- 대시보드(postgres)·service_role 전용. 클라이언트 역할에는 조회·쓰기 모두 막는다.",
  "revoke all on public.mm_survey_images from public, anon, authenticated;",
  "",
  `-- 총 ${manifest.length}장 (과거 세션 조인 보존을 위해 기존 행은 삭제하지 않고 갱신만 한다).`,
  "insert into public.mm_survey_images (image_id, quadrant) values",
  ...valueLines,
  "on conflict (image_id) do update",
  "set quadrant = excluded.quadrant;",
  "",
].join("\n");

const checkOnly = process.argv.includes("--check");

if (checkOnly) {
  if (!existsSync(migrationPath)) {
    console.error(
      `이미지 라벨 마이그레이션 파일이 없습니다: ${migrationPath}\nnode scripts/generate-image-labels-migration.mjs 를 실행하세요.`,
    );
    process.exit(1);
  }
  const currentSql = readFileSync(migrationPath, "utf8").replace(/\r\n/g, "\n");
  if (currentSql !== generatedSql) {
    console.error(
      "src/constants/surveyImages.json 과 supabase/migrations/20261218020000_mm_survey_images_labels.sql 이 일치하지 않습니다.\nnode scripts/generate-image-labels-migration.mjs 를 실행해 동기화하세요.",
    );
    process.exit(1);
  }
  console.log(`이미지 라벨 마이그레이션 검증 통과 (${manifest.length}장)`);
  process.exit(0);
}

writeFileSync(migrationPath, generatedSql, "utf8");
console.log(
  `생성 완료: supabase/migrations/20261218020000_mm_survey_images_labels.sql (${manifest.length}장)`,
);
