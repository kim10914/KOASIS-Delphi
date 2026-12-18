# KOASIS-Delphi (Mind Mirror)

K-OASIS 이미지 풀 기반 심리테스트 앱 **Mind Mirror**의 참여자용 모바일 웹앱(PWA).

## 스택

- Next.js (App Router, 정적 export) + TypeScript
- TailwindCSS v4
- Supabase (예정)

## 시작하기

```bash
npm install
npm run dev      # 개발 서버
npm run build    # 정적 빌드 (out/)
npm run lint
npm run format
```

## 화면 흐름

`/` 스플래시 → `/info` → `/mood/pre` → `/ready` → `/test` → `/done` → `/mood/post` → `/loading` → `/result`

## 구조

```
src/
  app/          라우트 (page.tsx는 화면 조립만)
  components/   공통 컴포넌트
  config/       설문 설정값 (survey.ts)
  constants/    상수 (routes.ts)
  styles/       fonts / theme / base / utilities
  types/        타입
```

## 설정값 (임시, 발주처 확인 후 확정)

`src/config/survey.ts` 에서 관리한다.

- 세션당 이미지 수: 20장, 사분면 균등 (확정)
- 본조사 UI: Type 2 (캐릭터 아이콘)

`src/config/result.ts` 에서 결과지 설정(이름 포함 여부, 저장 이미지 배율·파일 이름, 중간값 기준, 임시 안내 표시 등)을 관리한다. 결과지 산출 규칙과 문구는 발주처 피드백 전 초안이다(`src/constants/result.ts`).

`src/config/supabase.ts` 에서 Supabase 공개 값과 이미지 버킷(`survey-images`) 설정을 관리한다.

## 이미지

본조사 이미지는 Supabase Storage 공개 버킷 `survey-images` 의 표시용 사본(`<이미지ID>.jpg`)이다. 상세는 `docs/SPEC.md` 3.5.1. 버킷 이름·확장자·크기 제한은 `src/config/imageStorage.json` 에서만 바꾼다(앱과 스크립트가 함께 읽는다).

```bash
# 1. 매니페스트와 표시용 사본 생성 (원본 폴더는 읽기만 한다)
node scripts/build-survey-images.mjs <라벨CSV> <원본폴더> <사본출력폴더>
# 2. 매니페스트와 사본 폴더 대조
node scripts/check-survey-images.mjs <사본출력폴더>
# 3. 업로드 (service_role 키는 환경 변수로만 전달한다. 저장소와 클라이언트에 넣지 않는다)
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/upload-survey-images.mjs <사본출력폴더>
```

`NEXT_PUBLIC_SUPABASE_URL` 이 비어 있고 `NEXT_PUBLIC_SURVEY_IMAGE_BASE_URL` 도 없으면 본조사 이미지는 모두 불러오지 못한다(오류 화면). 이미지 확인에는 둘 중 하나가 필요하다. `check:images` 는 사본 폴더 인자가 필요해 CI 에서는 돌리지 않는다(`npm run check:images -- <사본폴더>`).

로컬 개발에서 Storage 없이 보려면 사본 폴더를 정적 서버로 띄우고(`npx serve <사본폴더> -p 3137 --cors`) `.env.local` 에 `NEXT_PUBLIC_SURVEY_IMAGE_BASE_URL=http://localhost:3137` 을 넣는다.

## 코드 컨벤션

- 쌍따옴표, 세미콜론 필수 (ESLint/Prettier로 검사)
- 변수·함수 camelCase, 컴포넌트 PascalCase
- 정적 export 유지: SSR, API route, 서버 액션 사용 금지. 데이터는 Supabase 클라이언트로 직접 호출
