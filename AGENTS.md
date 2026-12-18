<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

Mind Mirror(K-OASIS 이미지 기반 심리테스트) 참여자용 모바일 웹앱(PWA).
상세 요구사항은 `docs/SPEC.md`, 디자인 토큰은 `docs/design-tokens.md`를 먼저 읽는다.
`docs/mockups/`에 화면 시안 18장이 있으며, UI 작업 전 `docs/SPEC.md`의 화면 흐름 표에 매핑된 시안 이미지를 먼저 확인해야 한다.

## 스택과 제약

- Next.js(App Router) + TypeScript + TailwindCSS v4, **정적 export** (`output: "export"`)
- 정적 export 유지: SSR, Route Handler, Server Action, 미들웨어 사용 금지
- 데이터는 클라이언트에서 Supabase SDK로 직접 호출 (RLS 필수)
- 모바일 퍼스트, 최대 폭 430px, `pageContainer` 유틸리티 사용
- Next.js 16 기준이다. 코드 작성 전 `node_modules/next/dist/docs/`의 관련 가이드를 확인한다

## 코드 컨벤션

- 문자열은 쌍따옴표, 모든 문장 끝에 세미콜론 (ESLint, Prettier로 강제)
- 한 줄에 한 문장
- 변수·함수 camelCase, 컴포넌트·생성자 PascalCase
- 주석은 설명하는 구문의 들여쓰기에 맞춘다
- 문자열 상수와 설정값은 `src/config`, `src/constants`에 둔다 (화면 코드에 하드코딩 금지)

## 폴더 구조

```
src/app/          라우트. page.tsx는 화면 조립만 한다
src/components/   공통 컴포넌트
src/views/[page]/components/   페이지 전용 컴포넌트
src/config/       설문 설정값 (survey.ts)
src/constants/    상수 (routes.ts, 감정 격자 데이터 등)
src/styles/       fonts.css, theme.css(CSS 변수 토큰), base.css(@layer base), utilities.css
src/types/        타입
docs/             SPEC, 디자인 토큰, 시안에서 추출한 임시 에셋
docs/mockups/     화면 시안 18장 (UI 작업 전 해당 화면 시안을 직접 확인)
```

`docs/mockups/` 시안 파일 요약 및 참조 규칙:
- `0. 로딩 화면.png`, `0. 로딩 화면 2.png`, `1. 시작 화면.png`: 스플래시 (`/`)
- `2. 개인정보 입력.png`: 정보 입력 (`/info`, 1단계)
- `3. 화면 공유 메시지.png`: 1년차 범위에서 카메라 동의 단계를 제거해 사용하지 않는다
- `4. 테스트 전 무드미터.png`: 사전 무드미터 (`/mood/pre`, 2단계)
- `5. 테스트 시작.png`: 준비 안내 (`/ready`)
- `6. 본 조사_K-OASIS 이미지 선택_v1.png`, `v2_1.png`~`v2_3.png`: 본 조사 (`/test`)
- `7. 본 조사 마무리.png`: 본 조사 완료 (`/done`)
- `8. 조사 후 무드 미터 v1.png`, `8-1. 조사 후 무드 미터 v2.png`, `8-2. 조사 후 무드 미터 v2.png`: 사후 무드미터 (`/mood/post`)
- `9. 로딩 화면.png`, `10. 결과 화면.png`: 결과 로딩 (`/loading`), 결과 (`/result`)
- `아이콘.png`: 앱 아이콘

`src/pages`는 Next.js Pages Router 경로로 인식되므로 사용하지 않는다. 페이지 전용 컴포넌트는 `src/views`에 둔다.

## 협업 워크플로우

1. 작업 전 이슈 생성 (Tag, Assignees 필수). 이슈 단위로 브랜치 생성
2. 커밋 메시지: `Type: 내용` 형식, 이모지는 쓰지 않는다 (예: `Feat: 정보 입력 화면 구현`)
   - 타입: `Feat`, `Fix`, `Refactor`, `Style`, `Docs`, `Chore`
3. PR: 본문에 작업 설명, UI 변경 시 스크린샷 첨부. Label, Assignees, Reviewer 지정
   - PR을 올리기 전 `pr-review-loop` 스킬(`.claude/skills/pr-review-loop/SKILL.md`)로 로컬 리뷰 루프를 돌려 `must-fix`·`should-fix`를 0건으로 만든다
   - 리뷰 기준은 `docs/pr-review-guidelines.md` 하나다
   - PR 생성 후 Claude 리뷰(`claude-review/must-fix`)가 달리며, 수정 푸시 후에는 처리한 지적마다 인라인 코멘트에 답글(`수정했습니다 (SHA). ...` 또는 `수정하지 않았습니다. 이유`)을 달고 PR 코멘트 `/claude-review`로 재리뷰한다
4. 최소 1명 Approve 후 머지. 머지 전 Vercel Preview에서 라우팅과 화면 동작 확인

## 검증 체크리스트

작업 종료 전 실행한다: `npm run lint`, `npm run format:check`, `npm run build`

- [ ] 모든 문자열이 쌍따옴표인가
- [ ] 세미콜론 누락이 없는가
- [ ] 컴포넌트가 올바른 위치(공통 / 페이지 전용)에 있는가
- [ ] 정적 export 빌드가 통과하는가

## 미확정 사항 (임의로 확정하지 말 것)

설정값은 `src/config/survey.ts` 한 곳에서만 바꾼다. 세션당 이미지 수와 선택 방식은 확정(20장, 사분면 균등)이며, 이미지 위치·라벨 출처·표시용 사본은 `docs/SPEC.md` 3.5.1 을 따른다. 상세는 `docs/SPEC.md`의 "미확정 항목" 참고.

- 결과지 산출 규칙과 문구 (본조사 응답 + 사후 무드미터 초안, 발주처 피드백 대기)
- 개인정보 비식별 처리 방식과 보관 정책
