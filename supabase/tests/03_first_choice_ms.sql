\set ON_ERROR_STOP on

-- 척도별 첫 선택 시간(valence_first_ms, arousal_first_ms) 저장과 제약 검증. (#80)

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

-- 1) 새 형식 제출: 정상 응답은 두 값 저장, 건너뛴 응답은 null
select public.save_survey_submission($${
  "sessionId": "cccccccc-cccc-cccc-cccc-cccccccccccc",
  "startedAt": "2026-12-18T08:00:00Z",
  "completedAt": "2026-12-18T08:05:00Z",
  "uiType": "type2",
  "participant": { "name": "tester", "birthDate": "19990101", "gender": "female", "job": "student", "region": "Seoul" },
  "privacyConsent": { "agreed": true, "at": "2026-12-18T08:00:00Z", "textVersion": "v1" },
  "preMood": { "row": 2, "col": 3, "emotion": "joy", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-18T08:01:00Z" },
  "postMood": { "row": 4, "col": 4, "emotion": "calm", "quadrant": "lowEnergyPositive", "checkedAt": "2026-12-18T08:05:00Z" },
  "responses": [
    { "imageId": "img-1", "orderIndex": 0, "valence": 5, "arousal": 4, "responseMs": 4200, "valenceFirstMs": 1500, "arousalFirstMs": 3100, "respondedAt": "2026-12-18T08:02:00Z" },
    { "imageId": "img-2", "orderIndex": 1, "valence": null, "arousal": null, "skipped": true, "responseMs": 950, "valenceFirstMs": null, "arousalFirstMs": null, "respondedAt": "2026-12-18T08:03:00Z" },
    { "imageId": "img-3", "orderIndex": 2, "valence": 3, "arousal": 2, "responseMs": 2000, "valenceFirstMs": 0, "arousalFirstMs": 800, "respondedAt": "2026-12-18T08:04:00Z" }
  ]
}$$::jsonb);

do $$
declare
  v1 int; a1 int; v2 int; a2 int; v3 int; a3 int;
begin
  select valence_first_ms, arousal_first_ms into v1, a1
    from public.mm_image_responses where session_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and order_index = 0;
  select valence_first_ms, arousal_first_ms into v2, a2
    from public.mm_image_responses where session_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and order_index = 1;
  select valence_first_ms, arousal_first_ms into v3, a3
    from public.mm_image_responses where session_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and order_index = 2;
  if v1 is distinct from 1500 or a1 is distinct from 3100 then
    raise exception 'FAIL: first_ms not stored (%, %)', v1, a1;
  end if;
  if v2 is not null or a2 is not null then
    raise exception 'FAIL: skipped response should have null first_ms (%, %)', v2, a2;
  end if;
  if v3 is distinct from 0 or a3 is distinct from 800 then
    raise exception 'FAIL: zero first_ms not stored (%, %)', v3, a3;
  end if;
  raise notice 'PASS: first_ms stored, skipped is null';
end $$;

-- 2) 이전 버전 클라이언트(두 값 없이 제출)도 실패하지 않고 null로 저장
select public.save_survey_submission($${
  "sessionId": "dddddddd-dddd-dddd-dddd-dddddddddddd",
  "startedAt": "2026-12-18T08:00:00Z",
  "completedAt": "2026-12-18T08:05:00Z",
  "uiType": "type2",
  "participant": { "name": "tester", "birthDate": "19990101", "gender": "female", "job": "student", "region": "Seoul" },
  "privacyConsent": { "agreed": true, "at": "2026-12-18T08:00:00Z", "textVersion": "v1" },
  "preMood": { "row": 2, "col": 3, "emotion": "joy", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-18T08:01:00Z" },
  "postMood": { "row": 4, "col": 4, "emotion": "calm", "quadrant": "lowEnergyPositive", "checkedAt": "2026-12-18T08:05:00Z" },
  "responses": [
    { "imageId": "img-1", "orderIndex": 0, "valence": 5, "arousal": 4, "responseMs": 1200, "respondedAt": "2026-12-18T08:02:00Z" }
  ]
}$$::jsonb);

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.mm_image_responses
    where session_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd' and valence_first_ms is null and arousal_first_ms is null;
  if v_count <> 1 then
    raise exception 'FAIL: legacy payload should store null first_ms (%)', v_count;
  end if;
  raise notice 'PASS: legacy payload without first_ms accepted';
end $$;

-- 3) 같은 세션 재전송(멱등)은 기존 값을 덮어쓰지 않는다
select public.save_survey_submission($${
  "sessionId": "cccccccc-cccc-cccc-cccc-cccccccccccc",
  "startedAt": "2026-12-18T08:00:00Z",
  "completedAt": "2026-12-18T08:05:00Z",
  "uiType": "type2",
  "participant": { "name": "tester", "birthDate": "19990101", "gender": "female", "job": "student", "region": "Seoul" },
  "privacyConsent": { "agreed": true, "at": "2026-12-18T08:00:00Z", "textVersion": "v1" },
  "preMood": { "row": 2, "col": 3, "emotion": "joy", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-18T08:01:00Z" },
  "postMood": { "row": 4, "col": 4, "emotion": "calm", "quadrant": "lowEnergyPositive", "checkedAt": "2026-12-18T08:05:00Z" },
  "responses": [
    { "imageId": "img-1", "orderIndex": 0, "valence": 5, "arousal": 4, "responseMs": 4200, "valenceFirstMs": 9999, "arousalFirstMs": 9999, "respondedAt": "2026-12-18T08:02:00Z" }
  ]
}$$::jsonb);

do $$
declare
  v1 int;
begin
  select valence_first_ms into v1 from public.mm_image_responses
    where session_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and order_index = 0;
  if v1 is distinct from 1500 then
    raise exception 'FAIL: retry overwrote first_ms (%)', v1;
  end if;
  raise notice 'PASS: retry keeps first_ms';
end $$;

-- 4) 범위 밖 값, 건너뛴 응답의 값은 거부(23514)
do $outer$
begin
  begin
    perform public.save_survey_submission($${
      "sessionId": "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee",
      "startedAt": "2026-12-18T08:00:00Z",
      "completedAt": "2026-12-18T08:05:00Z",
      "uiType": "type2",
      "participant": { "name": "tester", "birthDate": "19990101", "gender": "female", "job": "student", "region": "Seoul" },
      "privacyConsent": { "agreed": true, "at": "2026-12-18T08:00:00Z", "textVersion": "v1" },
      "preMood": { "row": 2, "col": 3, "emotion": "joy", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-18T08:01:00Z" },
      "postMood": { "row": 4, "col": 4, "emotion": "calm", "quadrant": "lowEnergyPositive", "checkedAt": "2026-12-18T08:05:00Z" },
      "responses": [
        { "imageId": "img-1", "orderIndex": 0, "valence": 5, "arousal": 4, "responseMs": 1200, "valenceFirstMs": 3600001, "arousalFirstMs": 10, "respondedAt": "2026-12-18T08:02:00Z" }
      ]
    }$$::jsonb);
    raise exception 'FAIL: out-of-range valence_first_ms should have been rejected';
  exception when check_violation then
    raise notice 'PASS: out-of-range first_ms rejected (23514)';
  end;

  begin
    perform public.save_survey_submission($${
      "sessionId": "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee",
      "startedAt": "2026-12-18T08:00:00Z",
      "completedAt": "2026-12-18T08:05:00Z",
      "uiType": "type2",
      "participant": { "name": "tester", "birthDate": "19990101", "gender": "female", "job": "student", "region": "Seoul" },
      "privacyConsent": { "agreed": true, "at": "2026-12-18T08:00:00Z", "textVersion": "v1" },
      "preMood": { "row": 2, "col": 3, "emotion": "joy", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-18T08:01:00Z" },
      "postMood": { "row": 4, "col": 4, "emotion": "calm", "quadrant": "lowEnergyPositive", "checkedAt": "2026-12-18T08:05:00Z" },
      "responses": [
        { "imageId": "img-1", "orderIndex": 0, "valence": null, "arousal": null, "skipped": true, "responseMs": 1200, "valenceFirstMs": 500, "arousalFirstMs": null, "respondedAt": "2026-12-18T08:02:00Z" }
      ]
    }$$::jsonb);
    raise exception 'FAIL: skipped response with first_ms should have been rejected';
  exception when check_violation then
    raise notice 'PASS: skipped response with first_ms rejected (23514)';
  end;
end $outer$;
