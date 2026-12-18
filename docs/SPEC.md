# Mind Mirror 참여자 앱 SPEC

출처: 「K-OASIS 이미지 재구축 및 Mind-Mirror Prototype App 디자인 개발용역 완료보고서」(2026.10.19, 키네스트 → 강원대학교 원주산학협력단) 와 시안 18장.

## 1. 목적

- OASIS(Open Affective Standardized Image Set)를 한국 청소년에 맞게 재구축한 K-OASIS 이미지를 보여주고, 이미지별 정서 반응을 수집하는 심리테스트 앱.
- 이번 범위: **조사 참여자용 모바일 화면**. 전문가 분석 화면과 델파이 분석은 후속 과제.
- 대상: 청소년 주력. 개인정보 처리에 주의한다.

## 2. 화면 흐름

| # | 라우트 | 화면 | 시안 |
|---|---|---|---|
| 1 | `/` | 스플래시 (로고 → "by K-OASIS Image Pool" → 시작 안내) | 0, 0-2, 1 |
| 2 | `/info` | 1단계: 참여자 정보 입력 | 2 |
| 3 | `/mood/pre` | 2단계: 사전 무드미터 (감정 격자) | 4 |
| 4 | `/ready` | 조사 시작 안내 | 5 |
| 5 | `/test` | 본조사 (이미지 N장 반복) | 6 v2 (Type 2) |
| 6 | `/done` | 조사 완료 안내 | 7 |
| 7 | `/mood/post` | 사후 무드미터 (감정 격자) | 8 v1 |
| 8 | `/loading` | 결과 도출 로딩 | 9 |
| 9 | `/result` | 간략 결과지 | 10 |

확정된 선택: 카메라(표정 분석) 동의 단계는 1년차 범위에서 제외했다(시안 3번 미사용). 본조사는 **Type 2**(캐릭터 얼굴 척도), 무드미터는 **격자형**(사전, 사후 동일 컴포넌트). 사분면+세부 감정(8-1, 8-2) 시안과 Type 1은 사용하지 않는다.

## 3. 화면별 요구사항

### 3.1 스플래시 `/`
- 검정 배경에 보라·파랑 글로우. 로고와 "Mind Mirror" 워드마크
- 1단계: 로고만 → 2단계: "by K-OASIS Image Pool", 하단 "©강원대학교 원주산학협력단" → 3단계: "마음을 보는 거울 마인드 미러 / 지금 내 마음을 알아볼까요?" + `시작하기` 버튼
- 1, 2단계는 시간 경과로 자동 전환 (전환 시간 임의 설정, 설정값으로 분리)

### 3.2 정보 입력 `/info` (1단계)
- 상단 헤더(로고), 단계 표시 1-2
- 안내: 입력한 개인정보는 비식별화 프로그램(De-identification)을 통해 익명으로 저장
- 필드: 이름(텍스트), 생년월일(8자리 숫자), 성별(셀렉트), 직업(텍스트), 지역(셀렉트)
- `제출하기` 버튼. 필수값 검증과 개인정보 수집·이용 동의(필수 체크) 후 활성화. 동의 항목은 시안에 없으며 임시 문구는 #31에서 확정본으로 교체
- 성별·지역 선택지 목록은 미확정 (지역은 시도 단위로 임시 구성)

### 3.3 사전 무드미터 `/mood/pre` (2단계)
- 6x6 감정 격자에서 오늘의 기분 한 칸 선택. 선택 후 `제출하기`
- 격자 데이터는 아래 4절 참고

### 3.4 준비 `/ready`
- "자 그럼 마음을 보는 거울 마인드 미러를 시작합니다!"
- "화면에 나오는 사진을 보고, 처음 느껴지는 기분을 7단계 중에서 선택해 주세요."
- `시작하기`

### 3.5 본조사 `/test`
- 상단: "테스트 진행률 N%" + 그라데이션 진행 바
- "다음 사진을 보고 처음 느껴지는 기분을 선택해주세요."
- 이미지 (모서리 둥근 카드)
- 질문 1 "어떤 기분이 드나요?": 7단계 얼굴 아이콘, 좌 `불쾌함` ~ 우 `유쾌함` (값 1~7)
- 질문 2 "얼마나 자극적으로 느껴지시나요?": 7단계 얼굴 아이콘, 좌 `자극적` ~ 우 `평온한` (값 1~7)
  - 화면의 arousal 단계는 좌 1=자극적 ~ 우 7=평온한이지만, 저장값(세션·제출·DB)은 OASIS 표준 방향(1=낮은 각성, 7=높은 각성)이다. 저장 arousal = 8 - 화면 단계이고 변환은 `src/lib/survey/arousalScale.ts` 한 곳에서만 한다. valence는 화면과 저장이 같다(1=불쾌, 7=유쾌)
- 두 질문 모두 선택해야 `다음 사진` 활성화. 마지막 장에서는 `/done`으로 이동
- 이미지 수와 선택 방식은 `surveyConfig`에서 읽는다 (확정: 세션당 20장, 사분면 균등. 2026-12-17 사용자 확정)
- 이미지별 응답 시간(ms)을 함께 기록한다
- 이미지는 라벨 시트의 OASIS 번호(`I1`-`I900`, 시트에 없는 추가 4장은 `K1`-`K4`)를 ID로 쓰며, 표시용 사본을 Supabase Storage 공개 버킷에서 불러온다. 위치·라벨 출처·사본 규칙은 3.5.1 참고

### 3.5.1 본조사 이미지 (#36, #76, 2026-12-18 사용자 확정)
- **포함 대상**: 라벨 시트(OASIS_이미지 검수, 탭 `OASIS.csv`)의 행과 `1차 수정본` 폴더의 파일이 1:1로 대응하는 859장(사용자가 파일을 직접 지정한 12장 포함)과, 시트에 없는 추가 라벨 4장(Animal carcass 7-10)을 더한 **863장**. 시트 상태가 `보류`인 36행과 최종에서 걸러져 파일이 없는 5행(`Animal carcass 4`, `Bar 3`, `Cemetery 5`, `Funeral 1`, `Scared face 3`)은 제외 확정(#76). 사용자가 2026-12-18 에 파일을 확정한 12행(이름 불일치 6행: Angry pose 1, Angry pose 2, Bar 2, Car 2, Picnic 1, Picnic 2 / 중복 파일 최종본 6행: Dirt 2→`Dirt 2_.jpg`, Alcohol 5→`Alcohol 5.jpg`, Animal carcass 3→`Animal carcass 3.jpg`, Fire 11→`Fire 11.jpg`, Dessert 7→`Dessert 7.jpg`, Flood 3→`Flood 3_.PNG`)은 `scripts/build-survey-images.mjs` 의 `fileOverrides` 한 곳에 지정한다. ID 와 사분면은 시트 행 값을 그대로 쓴다
- **라벨**: 시트의 `정서가 / 각성도` 열을 그대로 쓴다. 긍정 - 고각성 = `highEnergyPositive`, 부정 - 고각성 = `highEnergyNegative`, 긍정 - 저각성 = `lowEnergyPositive`, 부정 - 저각성 = `lowEnergyNegative`. 점수로 다시 분류하지 않는다. 시트 상태 유지·변경완료를 최종 라벨로 본다.
- **추가 라벨(시트 밖)**: 시트에 행이 없던 `Animal carcass 7.jpg`, `Animal carcass 8.jpeg`, `Animal carcass 9.png`, `Animal carcass 10.jpeg` 는 교수님 결정(2026-12-18, 사용자 전달)으로 모두 부정 - 고각성(`highEnergyNegative`)이며 ID 는 `K1`-`K4`(7→K1, 8→K2, 9→K3, 10→K4)이다. OASIS 900장에 없어 OASIS 원본 점수가 없는 이미지이므로 `I` 번호를 붙이지 않고 별도 접두사로 구분한다. 목록(파일명·ID·사분면·출처)은 `scripts/build-survey-images.mjs` 의 `extraLabels` 한 곳에 있고 시트 CSV 는 수정하지 않는다
- **사분면별 수**: highEnergyPositive 176, highEnergyNegative 134(시트 130 + 추가 4), lowEnergyPositive 392, lowEnergyNegative 161
- **이미지 ID**: 시트의 OASIS 번호(`I1`-`I900`)와 추가 라벨의 `K1`-`K4`. 매니페스트 `src/constants/surveyImages.json` 은 `{ id, quadrant }` 목록이며 2026-12-18 에 `scripts/build-survey-images.mjs` 로 생성했다. 라벨을 고치면 이 스크립트와 `scripts/generate-image-labels-migration.mjs` 를 함께 실행한다
- **표시용 사본**: 원본(합계 약 928MB)은 저장소와 버킷에 넣지 않고 별도 보관한다. 앱은 긴 변 1080px(작으면 확대하지 않음), JPEG 품질 85, sRGB, EXIF 방향 반영, 메타데이터 제거로 줄인 사본만 쓴다. 비율·색·내용은 바꾸지 않는다(투명 PNG 는 흰 배경에 합성). 사본 863장 합계 약 68.7MB(원본 19MB 이던 Animal carcass 10 의 사본 K4 는 약 140KB)(Supabase 무료 Storage 1GB 이내)
- **위치**: Supabase Storage 공개 버킷 `survey-images`, 객체 이름 `<이미지ID>.jpg`. 앱은 `<NEXT_PUBLIC_SUPABASE_URL>/storage/v1/object/public/survey-images/<ID>.jpg` 를 직접 불러온다(정적 export 유지). 버킷 이름·확장자·크기 제한은 `src/config/imageStorage.json` 한 곳이며 앱(`src/config/supabase.ts`)과 build·upload·check 스크립트가 같은 파일을 읽는다(크기 제한은 마이그레이션의 `file_size_limit` 과 같아야 한다). 같은 ID 의 객체를 교체해 올리면 캐시(업로드 시 1일) 때문에 반영이 늦을 수 있다. 로컬에서 Storage 없이 보려면 사본 폴더를 정적 서버로 띄우고 `NEXT_PUBLIC_SURVEY_IMAGE_BASE_URL` 에 그 주소를 넣는다
- **쓰기 권한**: 버킷은 마이그레이션(`supabase/migrations/20261218000000_survey_images_bucket.sql`)으로 만들고 anon, authenticated 쓰기를 막는다. 업로드는 `scripts/upload-survey-images.mjs` 를 service_role 키로 사람이 실행한다
- **검사**: `node scripts/check-survey-images.mjs <사본폴더>` 가 매니페스트와 사본 폴더를 대조하고 사분면별 수가 세션당 필요 수(20 / 4 = 5) 이상인지 확인한다

### 3.6 완료 `/done`
- "수고하셨습니다. 모든 조사를 마쳤습니다." / "작성해 주신 내용으로 마음의 거울을 준비해 볼게요." / `계속하기`

### 3.7 사후 무드미터 `/mood/post`
- 제목 "테스트를 마친 지금, 기분이 어떤가요?" / "조사 전과 비교해 기분이 어떻게 달라졌는지 선택해 주세요."
- 6x6 격자 선택 → 하단 "내가 선택한 오늘의 기분은 '○○'이에요." + `감정 기록하기`

### 3.8 로딩 `/loading`
- 스피너, "테스트 결과 도출 중..." / "테스트 결과를 준비 중이에요. 조금만 기다려주세요."
- 결과 저장 완료 후 `/result`로 이동

### 3.9 결과지 `/result`
- "○○ 님의 테스트 결과" / "마인드미러로 들여다본 오늘 내 마음의 상태는 이렇습니다."
- 시안에는 상태 문구 3종(약간의 우울함이 느껴지는 날, 화가 나는 날, 마음이 지친 날)과 마무리 문구가 나란히 있다. **어떤 조건에 어떤 문구를 보여줄지 기준은 미확정**
- 버튼: `공유하기`(Web Share API), `이미지로 저장하기`(결과 영역 캡처)
- **산출 규칙(초안, 발주처 피드백 대기)**: 본조사 응답(①)과 사후 무드미터(②)로 각각 사분면을 정하고, 사분면마다 문구 1개를 보여준다
  - ① 본조사: 건너뛴 응답을 뺀 valence 평균·arousal 저장값 평균(OASIS 방향, 클수록 각성 높음)을 중간값 4 기준으로 판정한다. 한 축 평균이 정확히 4.0이면 그 축은 ②의 사분면을 따르고, 유효 응답이 0개면 ①은 없고 ②만 쓴다
  - ② 사후 무드: 선택한 격자 칸의 사분면
  - 문구: 높음·부정 = "화가 나는 날", 높음·긍정과 낮음·긍정은 초안 문구(시안에 없음, 발주처 피드백 대기), 낮음·부정은 각성으로 나눈다. ①은 arousal 저장값 평균이 기준값(`tiredArousalThreshold`, 초기 2.5) 이하이면 "마음이 지친 날", 아니면 "약간의 우울함이 느껴지는 날"이고, ②는 격자 가장 아래 행이면 "마음이 지친 날", 아니면 "약간의 우울함이 느껴지는 날"이다
  - 표시: ①과 ②의 문구가 같으면 1개만(라벨 없음), 다르면 둘 다 라벨("사진을 볼 때의 마음" / "지금 느끼는 기분")과 함께 보여준다
  - 위치: 문구·라벨은 `src/constants/result.ts`, 기준값은 `src/config/result.ts`, 산출 함수는 `src/lib/result/deriveResult.ts`, 집계 함수는 `src/lib/result/summarizeImageResponses.ts`. 결과 요약에는 ① 계산용 집계값(유효 응답 수, valence 합, arousal 저장값 합)만 남기고 개별 응답은 남기지 않는다
  - 긍정 사분면의 문구는 발주처에 없어 우리가 만든 초안이다. 결과 화면의 임시 안내는 표시하지 않는다(`showTemporaryNotice: false`)
- 공유 텍스트와 저장 이미지에는 참여자 이름을 넣는다(`includeNameInShareText`, `includeNameInImage`). 공유 텍스트에는 결과 내용을 넣지 않는다

### 3.10 공통
- 헤더: 좌측 로고 + "Mind Mirror", 메뉴 아이콘은 1년차 범위에서 제외(메뉴에 담을 기능이 없어 숨김, 시안에는 있음)
- PWA: 홈 화면 아이콘, standalone, 세로 고정, 안전 영역(safe-area) 처리
- 접근성: 척도 버튼에 `aria-label`(예: "불쾌함 3단계"), 터치 영역 44px 이상

## 4. 감정 격자 데이터 (6x6)

행 1~3은 에너지 높음, 행 4~6은 에너지 낮음. 열 1~3은 기분 좋지 않음, 열 4~6은 기분 좋음.

| | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| 1 | 격분한 | 스트레스 받는 | 충격받은 | 놀란 | 흥겨운 | 황홀한 |
| 2 | 화가 치밀어 오른 | 화난 | 안절부절 못하는 | 기운이 넘치는 | 낙관적인 | 흥분한 |
| 3 | 불쾌한 | 근심하는 | 마음이 불편한 | 유쾌한 | 희망찬 | 더없이 행복한 |
| 4 | 역겨운 | 의욕 없는 | 냉담한 | 속 편한 | 자족하는 | 충만한 |
| 5 | 비참한 | 쓸쓸한 | 피곤한 | 여유로운 | 편안한 | 안정적인 |
| 6 | 절망한 | 고독한 | 진이 빠진 | 나른한 | 고요한 | 안온한 |

- 사분면: 상좌 에너지↑·불쾌, 상우 에너지↑·유쾌, 하좌 에너지↓·불쾌, 하우 에너지↓·유쾌
- 색상은 `docs/design-tokens.md` 참고
- 셀 텍스트는 줄바꿈 포함(예: "화가 / 치밀어 오른"). 시안 기준 표기이며 일부 단어는 시안 글자가 작아 오타 가능성이 있으니 확인한다

## 5. 데이터 모델 초안 (Supabase / PostgreSQL)

개인정보 비식별 방식이 확정되기 전까지는 개인 식별 정보를 최소로 저장한다. 테이블명은 다른 프로젝트와 같은 DB를 쓸 경우를 대비해 `mm_` 접두사를 쓴다.

```
mm_sessions
  id uuid pk, created_at, completed_at
  ui_type text            -- "type2"
  image_count int
  -- 참여자 정보 (비식별 정책 확정 후 컬럼 조정)
  participant_name text, birth_date text, gender text, job text, region text

mm_mood_checks
  id, session_id fk, phase text ("pre" | "post")
  row int, col int, emotion text, quadrant text

mm_image_responses
  id, session_id fk, image_id text, order_index int
  valence smallint (1-7), arousal smallint (1-7, OASIS 방향: 1=낮은 각성, 7=높은 각성)
  response_ms int, responded_at
  valence_first_ms int null, arousal_first_ms int null  -- 각 척도를 처음 고른 순간의 누적 표시 시간(ms)
```

- `response_ms`와 `valence_first_ms`, `arousal_first_ms`는 같은 기준으로 잰다: 사진이 화면에 보인 뒤의 누적 시간이며 탭이 숨겨진 시간은 빼고 새로고침 후 이어서 센다. 첫 선택 시간은 척도별로 처음 고른 순간의 값을 한 번만 기록하고 이후 바꿔도 덮어쓰지 않는다. 건너뛴 응답, 사진이 보이기 전에 고르고 바꾸지 않은 척도, 이 열이 생기기 전 행은 null이다. 이전 버전 클라이언트가 값 없이 제출해도 저장되도록 건너뛰지 않은 응답에는 값을 강제하지 않는다(건너뛴 응답에 값이 오는 것만 막는다)
- 익명 인증(`signInAnonymously`)으로 세션 소유자를 구분하고, RLS는 "본인 세션의 INSERT / SELECT만 허용"으로 시작한다
- 클라이언트에서 UPDATE, DELETE는 허용하지 않는다 (연구 데이터 보존)
- 임시로 Supabase 없이 개발할 수 있도록 저장 계층을 `src/lib/storage`의 인터페이스로 분리하고 로컬(메모리) 구현을 먼저 둔다

### 5.1 연구용 데이터 조회 뷰와 CSV 내보내기 (#82)

응답은 제출 즉시 DB에 누적되므로 매번 내보낼 필요 없이 대시보드에서 언제든 최신 상태를 조회할 수 있다. 연구용 분석·전달·백업을 위해 아래 표와 뷰를 제공한다.

- `mm_survey_images`: `src/constants/surveyImages.json`에서 스크립트(`scripts/generate-image-labels-migration.mjs`)로 생성한 이미지 ID·사분면 라벨 표
- `mm_research_participants`: 참여자(세션) 단위 뷰(가명 ID `P0001`-, 사전·사후 무드미터, 성별, 연령대, 동의 버전; 이름·정확한 생년월일 제외)
- `mm_research_trials`: 시행(trial) 단위 long-format 뷰(가명 ID, 시행 순서 1부터, 이미지 ID, 사분면, 기분·각성, 건너뜀 여부, 응답 시간·척도별 첫 선택 시간)
- 권한: `mm_survey_images`와 두 뷰는 모두 `anon`·`authenticated` 접근을 차단해 Supabase 대시보드와 `service_role`에서만 조회한다
- 상세 열 정의·단위·측정 기준(각성 방향 `8 - 화면 단계`, 응답 시간 기준, 임시 비식별 기준)은 `docs/research-codebook.md`를 따른다
- **조회·내보내기 방법**: Supabase 대시보드 **Table Editor**에서 `mm_research_participants` 또는 `mm_research_trials` 뷰를 열어 필터·정렬하거나 우측 상단 Export(CSV)로 내려받는다. 무료 플랜은 자동 백업 내려받기를 지원하지 않으므로, 참여자 모집 시작 후에는 주기적으로(예: 주 1회) 두 뷰를 CSV로 받아 별도 보관하길 권장한다

## 6. 백엔드와 배포 (결정 대기)

- 이미 Supabase 무료 프로젝트 2개가 있다. 무료 플랜은 활성 프로젝트 수가 제한되므로 새로 만들 수 없을 가능성이 높다 (대시보드에서 확인)
  - A. 기존 프로젝트 하나에 `mm_` 테이블로 추가 (무료, 가장 빠름). 다른 서비스와 데이터와 RLS가 섞이는 점에 주의
  - B. 사용하지 않는 프로젝트를 삭제하거나 일시중지하고 새 프로젝트 생성 (분리 깔끔)
  - C. Firebase(Spark 무료) 등 다른 서비스. 정적 export와 호환되나 스키마 설계를 다시 해야 한다
- 무료 프로젝트는 비활성 시 일시중지될 수 있다. 청소년 개인정보를 다루는 운영 단계에서는 기관 승인 인프라나 유료 플랜을 검토한다
- 배포: Vercel로 확정. 정적 export(`output: "export"`) 결과를 배포한다. 무료(Hobby) 플랜은 비상업·개인용 조건이므로, 발주처 납품 단계에서는 약관 확인이나 Pro 전환을 검토한다. `netlify.toml`은 삭제했다

## 7. 미확정 항목

| 항목 | 현재 임시값 | 확인처 |
|---|---|---|
| 결과지 산출 규칙, 문구 세트 | 본조사 평균 + 사후 격자 사분면 초안(3.9) | 발주처 피드백 |
| 개인정보 비식별 방식, 보관 기간 | 최소 저장 | 발주처 |
| 성별, 지역 선택지 | 임시 목록 | 발주처 |
| 개인정보 수집·이용 동의문, 안내 문구 | 임시 텍스트 | 발주처 (#31) |
| 로고 원본, Figma 원본 | 시안 추출본(SVG 역추출) | 키네스트 |
| 백엔드 | 로컬 저장 계층 | 본인 결정 |

## 8. 작업 백로그 (이슈 단위)

1. 프로젝트 초기화 (완료, PR 대기)
2. 공통 컴포넌트: Button, AppHeader, StepIndicator, TextField, Select
3. 스플래시 3단계 화면
4. 정보 입력 화면 + 검증
5. (제외) 카메라 동의 화면 - 1년차 범위에서 제거
6. 감정 격자 컴포넌트 + 사전·사후 무드미터 화면
7. 세션 상태 관리 (Zustand) + 저장 계층 인터페이스
8. 본조사 화면: 7단계 얼굴 척도 컴포넌트, 진행률, 이미지 로딩, 응답 시간 기록
9. 준비, 완료, 로딩 화면
10. 결과지 화면 + 공유, 이미지 저장
11. Supabase 연동 (스키마, 익명 인증, RLS)
12. PWA 마무리 (아이콘 교체, 오프라인 안내, iOS 홈 화면 스플래시)
13. 배포 설정 (Vercel 프로젝트 연결, 환경 변수 등록)
