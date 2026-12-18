\set ON_ERROR_STOP on

-- 연구용 이미지 라벨 표와 조회 뷰 권한·데이터 정합성 검증. (#82)

reset role;

-- 1) 이미지 라벨 표 적재 확인 (858장 + 대표 ID)
do $$
declare
  v_count int;
  v_q1 text;
  v_qk1 text;
begin
  select count(*) into v_count from public.mm_survey_images;
  if v_count <> 858 then
    raise exception 'FAIL: mm_survey_images should have 858 rows, got %', v_count;
  end if;
  select quadrant into v_q1 from public.mm_survey_images where image_id = 'I1';
  select quadrant into v_qk1 from public.mm_survey_images where image_id = 'K1';
  if v_q1 is distinct from 'lowEnergyPositive' or v_qk1 is distinct from 'highEnergyNegative' then
    raise exception 'FAIL: unexpected quadrants (I1=%, K1=%)', v_q1, v_qk1;
  end if;
  raise notice 'PASS: mm_survey_images loaded 858 rows';
end $$;

-- 2) 뷰에 개인 식별 열(participant_name, birth_date, owner_id)이 없는지 확인
do $$
declare
  v_pii_cols int;
begin
  select count(*) into v_pii_cols
  from information_schema.columns
  where table_schema = 'public'
    and table_name in ('mm_research_participants', 'mm_research_trials')
    and column_name in ('participant_name', 'birth_date', 'owner_id');
  if v_pii_cols <> 0 then
    raise exception 'FAIL: PII column exposed in research views (%)', v_pii_cols;
  end if;
  raise notice 'PASS: no PII columns in research views';
end $$;

-- 3) 테스트 세션 2건 삽입 (서로 다른 참여자, 정상 생년월일 + 유효하지 않은 달력 날짜 + 미등록 이미지 ID)
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

select public.save_survey_submission($${
  "sessionId": "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1",
  "startedAt": "2026-12-18T09:00:00Z",
  "completedAt": "2026-12-18T09:05:00Z",
  "uiType": "type2",
  "participant": { "name": "홍길동", "birthDate": "19990101", "gender": "남성", "job": "대학생", "region": "서울" },
  "privacyConsent": { "agreed": true, "at": "2026-12-18T09:00:00Z", "textVersion": "v1" },
  "preMood": { "row": 1, "col": 6, "emotion": "기쁜", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-18T09:01:00Z" },
  "postMood": { "row": 5, "col": 4, "emotion": "평온한", "quadrant": "lowEnergyPositive", "checkedAt": "2026-12-18T09:05:00Z" },
  "responses": [
    { "imageId": "I1", "orderIndex": 0, "valence": 6, "arousal": 2, "responseMs": 4100, "valenceFirstMs": 1200, "arousalFirstMs": 2800, "respondedAt": "2026-12-18T09:02:00Z" },
    { "imageId": "K1", "orderIndex": 1, "valence": null, "arousal": null, "skipped": true, "responseMs": 800, "valenceFirstMs": null, "arousalFirstMs": null, "respondedAt": "2026-12-18T09:03:00Z" }
  ]
}$$::jsonb);

select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);

select public.save_survey_submission($${
  "sessionId": "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2",
  "startedAt": "2026-12-18T09:10:00Z",
  "completedAt": "2026-12-18T09:15:00Z",
  "uiType": "type2",
  "participant": { "name": "김영희", "birthDate": "19990230", "gender": "여성", "job": "직장인", "region": "경기" },
  "privacyConsent": { "agreed": true, "at": "2026-12-18T09:10:00Z", "textVersion": "v1" },
  "preMood": { "row": 2, "col": 2, "emotion": "긴장한", "quadrant": "highEnergyNegative", "checkedAt": "2026-12-18T09:11:00Z" },
  "postMood": { "row": 6, "col": 2, "emotion": "지친", "quadrant": "lowEnergyNegative", "checkedAt": "2026-12-18T09:15:00Z" },
  "responses": [
    { "imageId": "legacy-unknown", "orderIndex": 0, "valence": 4, "arousal": 4, "responseMs": 3000, "valenceFirstMs": 1000, "arousalFirstMs": 2000, "respondedAt": "2026-12-18T09:12:00Z" }
  ]
}$$::jsonb);

-- 4) authenticated 는 라벨 표·연구용 뷰·헬퍼 함수를 모두 조회·실행할 수 없다
do $$
begin
  begin
    perform * from public.mm_survey_images limit 1;
    raise exception 'FAIL: authenticated read mm_survey_images';
  exception when insufficient_privilege then null;
  end;

  begin
    perform * from public.mm_research_participants limit 1;
    raise exception 'FAIL: authenticated read mm_research_participants';
  exception when insufficient_privilege then null;
  end;

  begin
    perform * from public.mm_research_trials limit 1;
    raise exception 'FAIL: authenticated read mm_research_trials';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.mm_research_age_group('19990101', '2026-12-18T09:00:00Z');
    raise exception 'FAIL: authenticated called mm_research_age_group';
  exception when insufficient_privilege then null;
  end;

  raise notice 'PASS: authenticated blocked from research table, views, and helper';
end $$;

-- 5) anon 도 라벨 표·연구용 뷰·헬퍼 함수를 모두 조회·실행할 수 없다
reset role;
set role anon;
do $$
begin
  begin
    perform * from public.mm_survey_images limit 1;
    raise exception 'FAIL: anon read mm_survey_images';
  exception when insufficient_privilege then null;
  end;

  begin
    perform * from public.mm_research_participants limit 1;
    raise exception 'FAIL: anon read mm_research_participants';
  exception when insufficient_privilege then null;
  end;

  begin
    perform * from public.mm_research_trials limit 1;
    raise exception 'FAIL: anon read mm_research_trials';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.mm_research_age_group('19990101', '2026-12-18T09:00:00Z');
    raise exception 'FAIL: anon called mm_research_age_group';
  exception when insufficient_privilege then null;
  end;

  raise notice 'PASS: anon blocked from research table, views, and helper';
end $$;

-- 6) 대시보드 역할(postgres)로 조회 시 participant_id 일치, 연령대 변환, 사분면 조인, 미등록 이미지·잘못된 날짜 안전성 확인
reset role;
do $$
declare
  v_p1 text;
  v_p2 text;
  v_age1 text;
  v_age2 text;
  v_trial1 int;
  v_q1 text;
  v_vf1 int;
  v_af1 int;
  v_q2 text;
  v_skip2 boolean;
  v_legacy_q text;
  v_legacy_count int;
begin
  select participant_id, age_group into v_p1, v_age1
  from public.mm_research_participants
  where session_started_at = '2026-12-18T09:00:00Z';

  select participant_id, age_group into v_p2, v_age2
  from public.mm_research_participants
  where session_started_at = '2026-12-18T09:10:00Z';

  if v_p1 is null or v_p1 !~ '^P[0-9]{4,}$' then
    raise exception 'FAIL: unexpected participant_id format (%)', v_p1;
  end if;
  if v_p1 = v_p2 then
    raise exception 'FAIL: distinct sessions got same participant_id (%)', v_p1;
  end if;
  if v_age1 is distinct from '20대' then
    raise exception 'FAIL: expected 20대 for 19990101 at 2026-12-18, got %', v_age1;
  end if;
  if v_age2 is not null then
    raise exception 'FAIL: invalid calendar date 19990230 should return null, got %', v_age2;
  end if;

  select trial, quadrant, valence_first_ms, arousal_first_ms
  into v_trial1, v_q1, v_vf1, v_af1
  from public.mm_research_trials
  where participant_id = v_p1 and image_id = 'I1';

  if v_trial1 <> 1 or v_q1 is distinct from 'lowEnergyPositive' or v_vf1 <> 1200 or v_af1 <> 2800 then
    raise exception 'FAIL: trial 1 mismatch (trial=%, q=%, vf=%, af=%)', v_trial1, v_q1, v_vf1, v_af1;
  end if;

  select quadrant, skipped into v_q2, v_skip2
  from public.mm_research_trials
  where participant_id = v_p1 and image_id = 'K1';

  if v_q2 is distinct from 'highEnergyNegative' or v_skip2 is not true then
    raise exception 'FAIL: trial 2 mismatch (q=%, skipped=%)', v_q2, v_skip2;
  end if;

  select count(*), max(quadrant) into v_legacy_count, v_legacy_q
  from public.mm_research_trials
  where participant_id = v_p2 and image_id = 'legacy-unknown';

  if v_legacy_count <> 1 or v_legacy_q is not null then
    raise exception 'FAIL: unknown image should remain with null quadrant (count=%, q=%)', v_legacy_count, v_legacy_q;
  end if;

  if public.mm_research_age_group('20200501', '2026-12-18T09:00:00Z') is distinct from '10대 미만' then
    raise exception 'FAIL: under-10 age group mismatch';
  end if;
  if public.mm_research_age_group('19500101', '2026-12-18T09:00:00Z') is distinct from '70대 이상' then
    raise exception 'FAIL: 70+ age group mismatch';
  end if;

  raise notice 'PASS: research views join, pseudonym, age_group, and edge cases verified';
end $$;
