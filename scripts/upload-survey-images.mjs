// 표시용 이미지 사본을 Supabase Storage 공개 버킷(survey-images)에 올린다. (#36)
// 사용법:
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/upload-survey-images.mjs <사본폴더> [--overwrite] [--manifest <경로>] [--dry-run]
//   기본 동작: 버킷에 이미 있는 객체는 건너뛴다. --overwrite 를 주면 덮어쓴다.
//   --dry-run: 업로드 대상만 계산하고 아무것도 올리지 않는다. (환경 변수가 없어도 폴더·매니페스트 대조는 한다)
// service_role 키는 환경 변수에서만 읽고 파일·로그에 남기지 않는다. 클라이언트 번들에 넣지 않는다.
// 버킷은 supabase/migrations/20261218000000_survey_images_bucket.sql 로 먼저 만들어 둔다.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const { bucket, extension, maxBytes } = JSON.parse(
  readFileSync(resolve("src/config/imageStorage.json"), "utf8"),
);
const concurrency = 5;
const maxAttempts = 3;
const pageSize = 1000;

const args = process.argv.slice(2);
const positional = [];
let manifestPath = "src/constants/surveyImages.json";
let overwrite = false;
let dryRun = false;
for (let index = 0; index < args.length; index += 1) {
  if (args[index] === "--manifest") {
    manifestPath = args[index + 1];
    index += 1;
  } else if (args[index] === "--overwrite") {
    overwrite = true;
  } else if (args[index] === "--dry-run") {
    dryRun = true;
  } else {
    positional.push(args[index]);
  }
}
if (positional.length < 1) {
  console.error(
    "사용법: node scripts/upload-survey-images.mjs <사본폴더> [--overwrite] [--manifest <경로>] [--dry-run]",
  );
  process.exit(1);
}
const imageDir = resolve(positional[0]);
const manifest = JSON.parse(readFileSync(resolve(manifestPath), "utf8"));
const names = manifest.map((item) => `${item.id}.${extension}`);

const oversized = names.filter(
  (name) => existsSync(join(imageDir, name)) && statSync(join(imageDir, name)).size > maxBytes,
);
if (oversized.length > 0) {
  console.error(`버킷 크기 제한(${maxBytes}바이트)을 넘는 파일 ${oversized.length}개: ${oversized.slice(0, 10).join(", ")}`);
  process.exit(1);
}

const missing = names.filter((name) => !existsSync(join(imageDir, name)));
if (missing.length > 0) {
  console.error(`사본 폴더에 없는 파일 ${missing.length}개: ${missing.slice(0, 10).join(", ")}`);
  process.exit(1);
}

const supabaseUrl = process.env.SUPABASE_URL ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!supabaseUrl || !serviceRoleKey) {
  if (dryRun) {
    console.log(`--dry-run: 환경 변수가 없어 버킷 조회를 건너뜁니다. 업로드 대상 최대 ${names.length}장.`);
    process.exit(0);
  }
  console.error("환경 변수 SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 가 필요합니다.");
  process.exit(1);
}

const client = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function listBucketNames() {
  const found = new Set();
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.storage
      .from(bucket)
      .list("", { limit: pageSize, offset });
    if (error) {
      throw new Error(`버킷 목록 조회 실패: ${error.message}`);
    }
    data.forEach((entry) => found.add(entry.name));
    if (data.length < pageSize) {
      return found;
    }
  }
}

const existing = await listBucketNames();
const targets = overwrite ? names : names.filter((name) => !existing.has(name));
console.log(
  `매니페스트 ${names.length}장, 버킷에 이미 ${names.filter((name) => existing.has(name)).length}장, 업로드 대상 ${targets.length}장 (${overwrite ? "덮어쓰기" : "있으면 건너뛰기"})`,
);
if (dryRun) {
  console.log("--dry-run: 업로드하지 않았습니다.");
  process.exit(0);
}

const failures = [];
let done = 0;
async function uploadOne(name) {
  const body = readFileSync(join(imageDir, name));
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const { error } = await client.storage.from(bucket).upload(name, body, {
      contentType: "image/jpeg",
      // 이미지 교체(#76) 가능성이 있어 1일로 둔다.
      cacheControl: "86400",
      upsert: overwrite,
    });
    if (!error) {
      return;
    }
    if (attempt === maxAttempts) {
      failures.push(`${name}: ${error.message}`);
    }
  }
}

const queue = [...targets];
await Promise.all(
  Array.from({ length: concurrency }, async () => {
    while (queue.length > 0) {
      const name = queue.shift();
      await uploadOne(name);
      done += 1;
      if (done % 50 === 0 || done === targets.length) {
        console.log(`진행 ${done}/${targets.length}`);
      }
    }
  }),
);

// 업로드 후 매니페스트와 버킷 객체 개수를 대조한다.
const after = await listBucketNames();
const notInBucket = names.filter((name) => !after.has(name));
console.log(`버킷 객체 ${after.size}개, 매니페스트 ${names.length}장, 버킷에 없는 매니페스트 항목 ${notInBucket.length}개`);
if (failures.length > 0 || notInBucket.length > 0) {
  failures.forEach((message) => console.error(`- 실패 ${message}`));
  notInBucket.slice(0, 20).forEach((name) => console.error(`- 없음 ${name}`));
  process.exit(1);
}
console.log("업로드 완료, 개수 대조 통과");
