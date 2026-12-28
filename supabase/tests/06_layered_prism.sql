\set ON_ERROR_STOP on

-- 사후 8x8 레이어드 프리즘 저장·제약·하위 호환·연구용 뷰 검증. (#89)

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

-- 1) 사후 프리즘(주변 정서 선택: (3,3) -> ID 155 시원섭섭한) 저장 확인
select public.save_survey_submission($${
  "sessionId": "ffffffff-ffff-ffff-ffff-fffffffffff1",
  "startedAt": "2026-12-28T06:00:00Z",
  "completedAt": "2026-12-28T06:05:00Z",
  "uiType": "type2",
  "participant": { "name": "테스터", "birthDate": "19980101", "gender": "남성", "job": "학생", "region": "서울특별시" },
  "privacyConsent": { "agreed": true, "at": "2026-12-28T06:00:00Z", "textVersion": "v2-temp" },
  "preMood": { "row": 2, "col": 3, "emotion": "기쁜", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-28T06:01:00Z" },
  "postMood": {
    "quadrant": "lowEnergyNegative",
    "valenceScore": 3,
    "energyScore": 3,
    "selectionMethod": "nearby",
    "emotionId": "155",
    "emotion": "시원섭섭한",
    "customEmotion": null,
    "checkedAt": "2026-12-28T06:05:00Z"
  },
  "responses": [
    { "imageId": "I1", "orderIndex": 0, "valence": 5, "arousal": 3, "responseMs": 2000, "valenceFirstMs": 900, "arousalFirstMs": 1500, "respondedAt": "2026-12-28T06:02:00Z" }
  ]
}$$::jsonb);

-- 2) 사후 프리즘(전체 검색: (4,3) 초록 사분면에서 ID 155 선택, 원점수 유지)
select public.save_survey_submission($${
  "sessionId": "ffffffff-ffff-ffff-ffff-fffffffffff2",
  "startedAt": "2026-12-28T06:10:00Z",
  "completedAt": "2026-12-28T06:15:00Z",
  "uiType": "type2",
  "participant": { "name": "테스터", "birthDate": "19980101", "gender": "남성", "job": "학생", "region": "서울특별시" },
  "privacyConsent": { "agreed": true, "at": "2026-12-28T06:10:00Z", "textVersion": "v2-temp" },
  "preMood": { "row": 2, "col": 3, "emotion": "기쁜", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-28T06:11:00Z" },
  "postMood": {
    "quadrant": "lowEnergyPositive",
    "valenceScore": 4,
    "energyScore": 3,
    "selectionMethod": "search",
    "emotionId": "155",
    "emotion": "시원섭섭한",
    "customEmotion": null,
    "checkedAt": "2026-12-28T06:15:00Z"
  },
  "responses": [
    { "imageId": "I1", "orderIndex": 0, "valence": 5, "arousal": 3, "responseMs": 2000, "respondedAt": "2026-12-28T06:12:00Z" }
  ]
}$$::jsonb);

-- 3) 사후 프리즘(직접 입력: emotionId = null, customEmotion 저장)
select public.save_survey_submission($${
  "sessionId": "ffffffff-ffff-ffff-ffff-fffffffffff3",
  "startedAt": "2026-12-28T06:20:00Z",
  "completedAt": "2026-12-28T06:25:00Z",
  "uiType": "type2",
  "participant": { "name": "테스터", "birthDate": "19980101", "gender": "남성", "job": "학생", "region": "서울특별시" },
  "privacyConsent": { "agreed": true, "at": "2026-12-28T06:20:00Z", "textVersion": "v2-temp" },
  "preMood": { "row": 2, "col": 3, "emotion": "기쁜", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-28T06:21:00Z" },
  "postMood": {
    "quadrant": "lowEnergyNegative",
    "valenceScore": 0,
    "energyScore": 0,
    "selectionMethod": "custom",
    "emotionId": null,
    "emotion": "복잡미묘한 마음",
    "customEmotion": "복잡미묘한 마음",
    "checkedAt": "2026-12-28T06:25:00Z"
  },
  "responses": [
    { "imageId": "I1", "orderIndex": 0, "valence": 5, "arousal": 3, "responseMs": 2000, "respondedAt": "2026-12-28T06:22:00Z" }
  ]
}$$::jsonb);

-- 4) 사후 프리즘(정서 미선택: emotionId = null, customEmotion = null, emotion = null, 원점수 0 보존)
select public.save_survey_submission($${
  "sessionId": "ffffffff-ffff-ffff-ffff-fffffffffff4",
  "startedAt": "2026-12-28T06:30:00Z",
  "completedAt": "2026-12-28T06:35:00Z",
  "uiType": "type2",
  "participant": { "name": "테스터", "birthDate": "19980101", "gender": "남성", "job": "학생", "region": "서울특별시" },
  "privacyConsent": { "agreed": true, "at": "2026-12-28T06:30:00Z", "textVersion": "v2-temp" },
  "preMood": { "row": 2, "col": 3, "emotion": "기쁜", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-28T06:31:00Z" },
  "postMood": {
    "quadrant": "highEnergyPositive",
    "valenceScore": 7,
    "energyScore": 7,
    "selectionMethod": "none",
    "emotionId": null,
    "emotion": null,
    "customEmotion": null,
    "checkedAt": "2026-12-28T06:35:00Z"
  },
  "responses": [
    { "imageId": "I1", "orderIndex": 0, "valence": 5, "arousal": 3, "responseMs": 2000, "respondedAt": "2026-12-28T06:32:00Z" }
  ]
}$$::jsonb);

-- 5) 잘못된 조합 거부 확인: custom 에 emotionId 부여 금지, 범위 밖 점수(8) 거부
do $$
begin
  begin
    perform public.save_survey_submission($j${
      "sessionId": "ffffffff-ffff-ffff-ffff-fffffffffff5",
      "startedAt": "2026-12-28T06:40:00Z",
      "completedAt": "2026-12-28T06:45:00Z",
      "uiType": "type2",
      "participant": { "name": "테스터", "birthDate": "19980101", "gender": "남성", "job": "학생", "region": "서울특별시" },
      "privacyConsent": { "agreed": true, "at": "2026-12-28T06:40:00Z", "textVersion": "v2-temp" },
      "preMood": { "row": 2, "col": 3, "emotion": "기쁜", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-28T06:41:00Z" },
      "postMood": {
        "quadrant": "lowEnergyNegative",
        "valenceScore": 3,
        "energyScore": 3,
        "selectionMethod": "custom",
        "emotionId": "155",
        "emotion": "직접입력",
        "customEmotion": "직접입력",
        "checkedAt": "2026-12-28T06:45:00Z"
      },
      "responses": [
        { "imageId": "I1", "orderIndex": 0, "valence": 5, "arousal": 3, "responseMs": 2000, "respondedAt": "2026-12-28T06:42:00Z" }
      ]
    }$j$::jsonb);
    raise exception 'FAIL: custom with emotionId should be rejected';
  exception when check_violation then null;
  end;

  begin
    perform public.save_survey_submission($j${
      "sessionId": "ffffffff-ffff-ffff-ffff-fffffffffff6",
      "startedAt": "2026-12-28T06:40:00Z",
      "completedAt": "2026-12-28T06:45:00Z",
      "uiType": "type2",
      "participant": { "name": "테스터", "birthDate": "19980101", "gender": "남성", "job": "학생", "region": "서울특별시" },
      "privacyConsent": { "agreed": true, "at": "2026-12-28T06:40:00Z", "textVersion": "v2-temp" },
      "preMood": { "row": 2, "col": 3, "emotion": "기쁜", "quadrant": "highEnergyPositive", "checkedAt": "2026-12-28T06:41:00Z" },
      "postMood": {
        "quadrant": "highEnergyPositive",
        "valenceScore": 8,
        "energyScore": 3,
        "selectionMethod": "none",
        "emotionId": null,
        "emotion": null,
        "customEmotion": null,
        "checkedAt": "2026-12-28T06:45:00Z"
      },
      "responses": [
        { "imageId": "I1", "orderIndex": 0, "valence": 5, "arousal": 3, "responseMs": 2000, "respondedAt": "2026-12-28T06:42:00Z" }
      ]
    }$j$::jsonb);
    raise exception 'FAIL: valence_score 8 should be rejected';
  exception when check_violation then null;
  end;

  raise notice 'PASS: invalid prism payloads rejected';
end $$;

-- 6) 연구용 뷰·검수 전용 뷰 권한 유지 확인(authenticated·anon 차단) 및 대시보드 조회 확인
do $$
begin
  begin
    perform * from public.mm_research_participants limit 1;
    raise exception 'FAIL: authenticated read mm_research_participants after view replace';
  exception when insufficient_privilege then null;
  end;

  begin
    perform * from public.mm_research_custom_emotions_review limit 1;
    raise exception 'FAIL: authenticated read mm_research_custom_emotions_review';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
set role anon;
do $$
begin
  begin
    perform * from public.mm_research_custom_emotions_review limit 1;
    raise exception 'FAIL: anon read mm_research_custom_emotions_review';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
do $$
declare
  v_val smallint;
  v_eng smallint;
  v_eid text;
  v_method text;
  v_mood_emotion text;
  v_has_custom boolean;
  v_custom_len int;
  v_custom_col_count int;
  v_review_text text;
  v_review_consent text;
begin
  -- 비식별 연구용 뷰(mm_research_participants)에는 post_custom_emotion 원문 열이 없어야 한다.
  select count(*) into v_custom_col_count
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'mm_research_participants'
    and column_name = 'post_custom_emotion';
  if v_custom_col_count <> 0 then
    raise exception 'FAIL: post_custom_emotion should not be exposed in mm_research_participants';
  end if;

  select post_valence_score, post_energy_score, post_emotion_id, post_selection_method, post_has_custom_emotion, post_custom_emotion_length
  into v_val, v_eng, v_eid, v_method, v_has_custom, v_custom_len
  from public.mm_research_participants
  where session_started_at = '2026-12-28T06:10:00Z';

  if v_val <> 4 or v_eng <> 3 or v_eid is distinct from '155' or v_method is distinct from 'search' or v_has_custom is not false or v_custom_len is not null then
    raise exception 'FAIL: view prism columns mismatch (%, %, %, %, %, %)', v_val, v_eng, v_eid, v_method, v_has_custom, v_custom_len;
  end if;

  select post_valence_score, post_energy_score, post_emotion_id, post_selection_method, post_mood_emotion, post_has_custom_emotion, post_custom_emotion_length
  into v_val, v_eng, v_eid, v_method, v_mood_emotion, v_has_custom, v_custom_len
  from public.mm_research_participants
  where session_started_at = '2026-12-28T06:20:00Z';

  if v_val <> 0 or v_eng <> 0 or v_eid is not null or v_method is distinct from 'custom' or v_mood_emotion is not null or v_has_custom is not true or v_custom_len <> 8 then
    raise exception 'FAIL: custom prism row mismatch (%, %, %, %, %, %, %)', v_val, v_eng, v_eid, v_method, v_mood_emotion, v_has_custom, v_custom_len;
  end if;

  select post_custom_emotion, consent_text_version
  into v_review_text, v_review_consent
  from public.mm_research_custom_emotions_review
  where session_started_at = '2026-12-28T06:20:00Z';

  if v_review_text is distinct from '복잡미묘한 마음' or v_review_consent is distinct from 'v2-temp' then
    raise exception 'FAIL: custom review view mismatch (%, %)', v_review_text, v_review_consent;
  end if;

  raise notice 'PASS: layered prism storage, constraints, de-identified view, and custom review view verified';
end $$;
