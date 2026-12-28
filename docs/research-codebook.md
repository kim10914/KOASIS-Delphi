# Mind Mirror 연구용 데이터 코드북

연구 분석·전달·백업을 위해 Supabase DB에 제공하는 연구용 조회 뷰 2종의 열 정의, 단위, 값 범위, 측정 기준을 정리한다. (#82)

- **권한**: 두 뷰와 이미지 라벨 표(`mm_survey_images`)는 모두 `anon`·`authenticated` 접근이 차단되어 있으며, Supabase 대시보드(`postgres`) 및 `service_role`에서만 조회할 수 있다.
- **임시 비식별 기준(#31 미확정)**: 비식별 정책이 확정되기 전까지 이름(`participant_name`)과 정확한 생년월일(`birth_date`)은 뷰에서 제외하고, 생년월일은 만 나이 기준 연령대(`age_group`)로 변환한다. `job`과 `region`은 임시로 포함한다. 이 기준은 `supabase/migrations/20261218030000_mm_research_views.sql`의 `mm_research_age_group` 함수와 뷰 정의 한 곳에서 바꿀 수 있다.

---

## 1. 참여자(세션) 단위 뷰 — `public.mm_research_participants`

한 줄이 한 번의 조사 세션에 해당한다. `participant_id`로 시행 단위 뷰(`mm_research_trials`)와 1:N 연결한다.

| 열 이름 | 타입 | 단위 / 형식 | 값 범위 / 설명 | 결측(null) 조건 |
| --- | --- | --- | --- | --- |
| `participant_id` | text | `P0001`, `P0002`, ... | 세션 생성 시각(`created_at`, 동률 시 `id`) 순 가명 ID. 10,000건 이상은 `P10000` 형태로 확장 | 없음 |
| `device_code` | text | `D0001`, `D0002`, ... | 기기 저장에 동의한 반복 참여자의 가명 기기 코드(최초 등장 순). 같은 휴대폰의 반복 검사를 묶는 키 | 기기 저장 미동의 또는 기능 도입 전 세션 |
| `session_type` | text | `full` / `quick_mood` | 검사 종류(`full`: 사전 무드미터+본조사+사후 프리즘, `quick_mood`: 같은 날 2회차 이후 정서 기록) | 없음 |
| `duration_ms` | integer | ms (0-86400000) | 검사 시작(정보 입력 완료 또는 `다시 측정하기` 클릭)부터 결과 저장까지 총 소요시간(쉬는 시간 포함) | 기능 도입 전 세션 |
| `session_started_at` | timestamptz | ISO 8601 (UTC) | 조사 세션 시작 시각 | 없음 |
| `session_completed_at` | timestamptz | ISO 8601 (UTC) | 조사 세션 완료 시각 | 없음 |
| `ui_type` | text | 문자열 | 본조사 UI 유형(현재 `"type2"`) | 없음 |
| `image_count` | integer | 장 | 해당 세션에 제출된 이미지 응답 수(전체 검사 20, 정서 기록 0) | 없음 |
| `gender` | text | 문자열 | 참여자가 선택한 성별 | 없음 |
| `age_group` | text | 문자열 | **임시 비식별 기준(#31)**: `session_started_at`(KST) 기준 만 나이 연령대(`10대 미만`, `10대`, `20대`, `30대`, `40대`, `50대`, `60대`, `70대 이상`) | 유효하지 않은 달력 날짜이거나 만 나이가 0-130 범위를 벗어날 때 |
| `job` | text | 문자열 | **임시 포함(#31)**: 참여자가 입력한 직업 | 없음 |
| `region` | text | 문자열 | **임시 포함(#31)**: 참여자가 선택한 지역 | 없음 |
| `consent_text_version` | text | 문자열 | 개인정보 수집·이용 동의문 버전 | 없음 |
| `consent_at` | timestamptz | ISO 8601 (UTC) | 개인정보 동의 시각 | 없음 |
| `pre_mood_emotion` | text | 문자열 | 사전 무드미터 선택 감정명 | 사전 무드미터 행이 없을 때 |
| `pre_mood_quadrant` | text | 문자열 | 사전 무드미터 사분면(`highEnergyPositive`, `highEnergyNegative`, `lowEnergyPositive`, `lowEnergyNegative`) | 사전 무드미터 행이 없을 때 |
| `pre_mood_row` | smallint | 1-6 | 사전 무드미터 격자 행(위 1 - 아래 6) | 사전 무드미터 행이 없을 때 |
| `pre_mood_col` | smallint | 1-6 | 사전 무드미터 격자 열(왼쪽 1 - 오른쪽 6) | 사전 무드미터 행이 없을 때 |
| `pre_mood_checked_at` | timestamptz | ISO 8601 (UTC) | 사전 무드미터 선택 시각 | 사전 무드미터 행이 없을 때 |
| `post_mood_emotion` | text | 문자열 | 사후 무드미터·프리즘 선택 감정명(`custom` 직접 입력 원문은 비식별 보호를 위해 이 열에 노출하지 않음) | 사후 행이 없거나 `selection_method`가 `custom`·`none`일 때 |
| `post_mood_quadrant` | text | 문자열 | 사후 무드미터 사분면 | 사후 무드미터 행이 없을 때 |
| `post_mood_row` | smallint | 1-6 | 사후 무드미터 격자 행(이전 6×6 버전 전용) | 사후 무드미터가 없거나 사후 8×8 프리즘 응답일 때 |
| `post_mood_col` | smallint | 1-6 | 사후 무드미터 격자 열(이전 6×6 버전 전용) | 사후 무드미터가 없거나 사후 8×8 프리즘 응답일 때 |
| `post_mood_checked_at` | timestamptz | ISO 8601 (UTC) | 사후 무드미터·프리즘 선택 시각 | 사후 행이 없을 때 |
| `post_valence_score` | smallint | 0-7 | 사후 레이어드 프리즘 기분 원점수(0 = 매우 불쾌, 7 = 매우 쾌적). 검색·직접입력으로 변경되지 않음 | 이전 6×6 사후 응답이거나 사후 행이 없을 때 |
| `post_energy_score` | smallint | 0-7 | 사후 레이어드 프리즘 에너지 원점수(0 = 매우 낮음, 7 = 매우 높음). 검색·직접입력으로 변경되지 않음 | 이전 6×6 사후 응답이거나 사후 행이 없을 때 |
| `post_emotion_id` | text | `001`-`297` | 사용자가 직접 선택한 프리즘 정서 고유 ID | 직접 입력(`custom`), 미선택(`none`), 이전 6×6 응답일 때 |
| `post_selection_method` | text | `nearby`, `more`, `search`, `custom`, `none` | 사후 정서 선택 경로(주변 8개 / 같은 사분면 더 보기 / 전체 검색 / 직접 입력 / 미선택) | 이전 6×6 사후 응답이거나 사후 행이 없을 때 |
| `post_has_custom_emotion` | boolean | `true` / `false` | 직접 입력 자유 텍스트 존재 여부(원문은 별도 검수 전용 뷰로 분리) | 없음 |
| `post_custom_emotion_length` | integer | 글자 수(1-100) | 직접 입력 자유 텍스트 길이 | `post_selection_method <> 'custom'`일 때 |

---

## 2. 시행(trial) 단위 뷰 — `public.mm_research_trials`

한 줄이 본조사 이미지 1장에 대한 응답(long format)에 해당한다. 참여자 1명이 20장을 보면 20줄이 생성된다.

| 열 이름 | 타입 | 단위 / 형식 | 값 범위 / 설명 | 결측(null) 조건 |
| --- | --- | --- | --- | --- |
| `participant_id` | text | `P0001`, `P0002`, ... | `mm_research_participants.participant_id`와 동일한 가명 ID | 없음 |
| `device_code` | text | `D0001`, `D0002`, ... | `mm_research_participants.device_code`와 동일한 가명 기기 코드 | 기기 저장 미동의 또는 기능 도입 전 세션 |
| `session_type` | text | `full` / `quick_mood` | 소속 세션의 검사 종류(본조사 응답이 있는 세션만 행 생성) | 없음 |
| `session_started_at` | timestamptz | ISO 8601 (UTC) | 소속 세션의 시작 시각 | 없음 |
| `trial` | integer | 1-100 | 제시 순서(`order_index + 1`, 1부터 시작) | 없음 |
| `image_id` | text | 문자열 | K-OASIS 이미지 ID(`I1`-`I900`, 추가 4장 `K1`-`K4`) | 없음 |
| `quadrant` | text | 문자열 | `mm_survey_images`에서 조인한 이미지 사분면(`highEnergyPositive`, `highEnergyNegative`, `lowEnergyPositive`, `lowEnergyNegative`) | `mm_survey_images`에 없는 과거·임시 ID일 때(행은 유지) |
| `valence` | smallint | 1-7 | 기분(긍정·부정) 응답값. 1 = 부정적, 7 = 긍정적 | `skipped = true`일 때 |
| `arousal` | smallint | 1-7 | 자극(각성) 응답값(**OASIS 표준 방향**: 1 = 낮은 각성, 7 = 높은 각성). 화면 단계(좌 1 = 자극적 - 우 7 = 평온한)를 역전해 `8 - 화면 단계`로 저장한 값 | `skipped = true`일 때 |
| `skipped` | boolean | `true` / `false` | 해당 이미지를 건너뛰었는지 여부 | 없음 |
| `response_ms` | integer | ms (0-3600000) | 사진이 화면에 보인 시점부터 "다음 사진" 또는 "테스트 완료"를 누를 때까지의 누적 머문 시간 | 없음 |
| `valence_first_ms` | integer | ms (0-3600000) | 기분 척도를 처음 고른 시점의 누적 표시 시간 | `skipped = true`, 사진 표시 전 선택 후 미변경, 이전 버전 클라이언트 제출 행 |
| `arousal_first_ms` | integer | ms (0-3600000) | 자극 척도를 처음 고른 시점의 누적 표시 시간 | `skipped = true`, 사진 표시 전 선택 후 미변경, 이전 버전 클라이언트 제출 행 |
| `responded_at` | timestamptz | ISO 8601 (UTC) | 해당 이미지 응답 확정 시각 | 없음 |

---

## 3. 측정 기준과 분석 시 주의 사항

1. **응답 시간(`response_ms`, `valence_first_ms`, `arousal_first_ms`) 측정 방식**
   - **시작**: 이미지 로딩이 끝나 화면에 실제로 표시된 순간부터 측정한다(네트워크 다운로드 시간 제외).
   - **제외 시간**: 다른 앱·탭으로 이동하거나 화면이 꺼진 시간(`document.visibilityState !== "visible"`)은 누적에서 뺀다.
   - **새로고침**: 새로고침해도 이전까지 누적된 시간에 이어서 측정한다.
   - **첫 선택 시간**: 척도별로 처음 선택한 순간의 값을 한 번만 기록하며, 이후 다른 값으로 수정해도 덮어쓰지 않는다.
2. **각성(`arousal`) 값 방향**
   - 화면은 왼쪽 1(자극적) - 오른쪽 7(평온한)으로 제시하지만, DB 저장값과 뷰의 `arousal`은 OASIS 원논문 방향(`1 = 낮은 각성`, `7 = 높은 각성`, 즉 `8 - 화면 단계`)이다. 분석 시 재역전하지 않도록 주의한다.
3. **이상값 보존 원칙**
   - 지나치게 짧거나 긴 응답 시간(예: 200ms 미만)이나 건너뛴 행(`skipped = true`)은 DB·뷰에서 임의로 제거하지 않는다. 필터링 기준은 분석 단계에서 연구자가 적용한다.
4. **엑셀에서 CSV 열기**
   - Supabase Table Editor에서 내려받은 CSV는 UTF-8이다. Windows 엑셀에서 한글이 깨지면 엑셀의 **데이터 → 텍스트/CSV에서** 메뉴로 UTF-8(65001)을 지정해 불러온다.
5. **직접 입력 자유 텍스트(`custom_emotion`) 검수 및 보관·파기 원칙**
   - 원본 테이블(`mm_mood_checks.custom_emotion`)에는 1-100자 길이 제한과 공백·제어문자 정리만 거쳐 원문을 보존한다(정서 표현 손상을 막기 위해 자동 정규식 치환을 하지 않음).
   - 비식별 연구용 뷰(`mm_research_participants`)에는 자유 텍스트 원문을 노출하지 않고 `post_has_custom_emotion`·`post_custom_emotion_length`만 제공한다.
   - 자유 텍스트 원문은 대시보드·연구책임자 전용 검수 뷰 `public.mm_research_custom_emotions_review`(`participant_id`, `session_started_at`, `consent_text_version`, `post_mood_quadrant`, `post_valence_score`, `post_energy_score`, `post_custom_emotion`, `post_mood_checked_at`)에서만 조회하며, 연구책임자가 이름·연락처·소속 등 개인정보를 직접 마스킹한 뒤 분석용으로 반출한다.
   - 보관·파기 기한은 `consent_text_version` 동의문에 적힌 기준과 일치시킨다(기한 만료 시 자유 텍스트 컬럼 NULL 처리 또는 원본 행 파기 후 완전 비식별 코드·통계 데이터만 유지).
