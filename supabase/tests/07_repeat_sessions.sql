-- 반복 검사(device_id, session_type, duration_ms) 저장 및 연구용 뷰(device_code) 검증. (#93)

begin;

insert into auth.users (id)
values ('93000000-0000-4000-8000-000000000001')
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '93000000-0000-4000-8000-000000000001', true);

-- 1) 같은 기기(device_id)로 첫 전체 검사(full) 저장
select public.save_survey_submission('{
  "sessionId": "93100000-0000-4000-8000-000000000001",
  "deviceId": "93990000-0000-4000-8000-000000000001",
  "sessionType": "full",
  "durationMs": 95000,
  "startedAt": "2026-12-28T01:00:00Z",
  "completedAt": "2026-12-28T01:01:35Z",
  "uiType": "type2",
  "participant": {
    "name": "반복참여자",
    "birthDate": "19960412",
    "gender": "여성",
    "job": "연구원",
    "region": "서울특별시"
  },
  "privacyConsent": {
    "agreed": true,
    "at": "2026-12-28T01:00:00Z",
    "textVersion": "v3-temp"
  },
  "preMood": {
    "quadrant": "lowEnergyPositive",
    "emotion": "편안한",
    "row": 5,
    "col": 5,
    "checkedAt": "2026-12-28T01:00:10Z"
  },
  "imageOrder": ["I10"],
  "responses": [
    {
      "imageId": "I10",
      "orderIndex": 0,
      "valence": 5,
      "arousal": 4,
      "responseMs": 2300,
      "valenceFirstMs": 900,
      "arousalFirstMs": 1700,
      "respondedAt": "2026-12-28T01:00:25Z"
    }
  ],
  "postMood": {
    "quadrant": "lowEnergyPositive",
    "valenceScore": 5,
    "energyScore": 2,
    "selectionMethod": "nearby",
    "emotionId": "204",
    "emotion": "고요한",
    "customEmotion": null,
    "checkedAt": "2026-12-28T01:01:30Z"
  }
}'::jsonb);

-- 2) 같은 기기(device_id)로 같은 날 2회차 정서 기록(quick_mood: preMood=null, responses=[]) 저장
select public.save_survey_submission('{
  "sessionId": "93100000-0000-4000-8000-000000000002",
  "deviceId": "93990000-0000-4000-8000-000000000001",
  "sessionType": "quick_mood",
  "durationMs": 24000,
  "startedAt": "2026-12-28T05:00:00Z",
  "completedAt": "2026-12-28T05:00:24Z",
  "uiType": "type2",
  "participant": {
    "name": "반복참여자",
    "birthDate": "19960412",
    "gender": "여성",
    "job": "연구원",
    "region": "서울특별시"
  },
  "privacyConsent": {
    "agreed": true,
    "at": "2026-12-28T01:00:00Z",
    "textVersion": "v3-temp"
  },
  "preMood": null,
  "imageOrder": [],
  "responses": [],
  "postMood": {
    "quadrant": "highEnergyPositive",
    "valenceScore": 6,
    "energyScore": 5,
    "selectionMethod": "nearby",
    "emotionId": "244",
    "emotion": "기쁜",
    "customEmotion": null,
    "checkedAt": "2026-12-28T05:00:20Z"
  }
}'::jsonb);

-- 3) 기기 저장 미동의(deviceId=null) 1회성 검사 저장
select public.save_survey_submission('{
  "sessionId": "93100000-0000-4000-8000-000000000003",
  "deviceId": null,
  "sessionType": "full",
  "durationMs": 61000,
  "startedAt": "2026-12-28T06:00:00Z",
  "completedAt": "2026-12-28T06:01:01Z",
  "uiType": "type2",
  "participant": {
    "name": "일회성참여자",
    "birthDate": "19980101",
    "gender": "남성",
    "job": "학생",
    "region": "경기도"
  },
  "privacyConsent": {
    "agreed": true,
    "at": "2026-12-28T06:00:00Z",
    "textVersion": "v3-temp"
  },
  "preMood": {
    "quadrant": "lowEnergyPositive",
    "emotion": "평온한",
    "row": 5,
    "col": 6,
    "checkedAt": "2026-12-28T06:00:10Z"
  },
  "imageOrder": ["I10"],
  "responses": [
    {
      "imageId": "I10",
      "orderIndex": 0,
      "valence": 4,
      "arousal": 3,
      "responseMs": 1800,
      "valenceFirstMs": 800,
      "arousalFirstMs": 1400,
      "respondedAt": "2026-12-28T06:00:25Z"
    }
  ],
  "postMood": {
    "quadrant": "lowEnergyPositive",
    "valenceScore": 4,
    "energyScore": 2,
    "selectionMethod": "none",
    "emotionId": null,
    "emotion": null,
    "customEmotion": null,
    "checkedAt": "2026-12-28T06:00:55Z"
  }
}'::jsonb);

-- 4) 잘못된 sessionType 거부 확인
do $$
begin
  perform public.save_survey_submission('{
    "sessionId": "93100000-0000-4000-8000-000000000099",
    "sessionType": "invalid_type",
    "startedAt": "2026-12-28T07:00:00Z",
    "completedAt": "2026-12-28T07:01:00Z",
    "uiType": "type2",
    "participant": {"name": "오류", "birthDate": "19980101", "gender": "남성", "job": "학생", "region": "경기도"},
    "privacyConsent": {"agreed": true, "at": "2026-12-28T07:00:00Z", "textVersion": "v3-temp"},
    "preMood": null,
    "responses": [],
    "postMood": {"quadrant": "lowEnergyPositive", "valenceScore": 4, "energyScore": 2, "selectionMethod": "none", "emotionId": null, "emotion": null, "customEmotion": null, "checkedAt": "2026-12-28T07:00:55Z"}
  }'::jsonb);
  raise exception '잘못된 sessionType 이 허용되었습니다';
exception
  when check_violation then
    null;
end $$;

-- 4-1) 검사 종류와 맞지 않는 응답 구성 거부 확인 (errcode 22023)
do $$
declare
  v_base jsonb := '{
    "sessionId": "93100000-0000-4000-8000-000000000098",
    "startedAt": "2026-12-28T08:00:00Z",
    "completedAt": "2026-12-28T08:01:00Z",
    "uiType": "type2",
    "participant": {"name": "오류", "birthDate": "19980101", "gender": "남성", "job": "학생", "region": "경기도"},
    "privacyConsent": {"agreed": true, "at": "2026-12-28T08:00:00Z", "textVersion": "v3-temp"}
  }';
  v_pre jsonb := '{"preMood": {"quadrant": "lowEnergyPositive", "emotion": "편안한", "row": 5, "col": 5, "checkedAt": "2026-12-28T08:00:10Z"}}';
  v_no_pre jsonb := '{"preMood": null}';
  v_responses jsonb := '{"responses": [{"imageId": "I10", "orderIndex": 0, "valence": 5, "arousal": 4, "responseMs": 2300, "valenceFirstMs": 900, "arousalFirstMs": 1700, "respondedAt": "2026-12-28T08:00:25Z"}]}';
  v_no_responses jsonb := '{"responses": []}';
  v_post jsonb := '{"postMood": {"quadrant": "lowEnergyPositive", "valenceScore": 4, "energyScore": 2, "selectionMethod": "none", "emotionId": null, "emotion": null, "customEmotion": null, "checkedAt": "2026-12-28T08:00:55Z"}}';
  v_full jsonb := '{"sessionType": "full"}';
  v_quick jsonb := '{"sessionType": "quick_mood"}';
  v_case record;
  v_rejected boolean;
begin
  for v_case in
    select * from (values
      ('full: preMood null', v_base || v_full || v_no_pre || v_responses || v_post),
      ('full: preMood 누락', v_base || v_full || v_responses || v_post),
      ('full: responses 0건', v_base || v_full || v_pre || v_no_responses || v_post),
      ('full: responses 누락', v_base || v_full || v_pre || v_post),
      ('full: postMood 누락', v_base || v_full || v_pre || v_responses),
      ('sessionType 누락(full 취급): preMood null', v_base || v_no_pre || v_responses || v_post),
      ('quick_mood: postMood 누락', v_base || v_quick || v_no_pre || v_no_responses),
      ('quick_mood: postMood null', v_base || v_quick || v_no_pre || v_no_responses || '{"postMood": null}'),
      ('quick_mood: preMood 있음', v_base || v_quick || v_pre || v_no_responses || v_post),
      ('quick_mood: responses 있음', v_base || v_quick || v_no_pre || v_responses || v_post)
    ) as c (label, payload)
  loop
    v_rejected := false;
    begin
      perform public.save_survey_submission(v_case.payload);
    exception
      when invalid_parameter_value then
        v_rejected := true;
    end;
    if not v_rejected then
      raise exception '잘못된 응답 구성이 허용되었습니다: %', v_case.label;
    end if;
  end loop;
end $$;

-- 5) 클라이언트 역할(authenticated)은 연구용 뷰에 접근 불가 확인
do $$
begin
  perform * from public.mm_research_participants limit 1;
  raise exception 'authenticated 가 mm_research_participants 를 조회했습니다';
exception
  when insufficient_privilege then
    null;
end $$;

-- 6) 관리자 역할로 저장 데이터 및 device_code 묶음 검증
reset role;

do $$
declare
  v_full_code text;
  v_quick_code text;
  v_single_code text;
  v_quick_pre_count integer;
  v_quick_img_count integer;
  v_quick_duration integer;
begin
  select device_code into v_full_code
  from public.mm_research_participants
  where session_started_at = '2026-12-28T01:00:00Z' and session_type = 'full';

  select device_code, duration_ms into v_quick_code, v_quick_duration
  from public.mm_research_participants
  where session_started_at = '2026-12-28T05:00:00Z' and session_type = 'quick_mood';

  select device_code into v_single_code
  from public.mm_research_participants
  where session_started_at = '2026-12-28T06:00:00Z' and session_type = 'full';

  if v_full_code is null or v_full_code !~ '^D[0-9]{4,}$' then
    raise exception 'device_code 생성 실패: %', v_full_code;
  end if;
  if v_full_code <> v_quick_code then
    raise exception '같은 기기 반복 검사의 device_code 불일치: % vs %', v_full_code, v_quick_code;
  end if;
  if v_single_code is not null then
    raise exception '미동의 세션의 device_code 가 null 이 아닙니다: %', v_single_code;
  end if;
  if v_quick_duration <> 24000 then
    raise exception 'duration_ms 저장 불일치: %', v_quick_duration;
  end if;

  select count(*) into v_quick_pre_count
  from public.mm_mood_checks
  where session_id = '93100000-0000-4000-8000-000000000002' and phase = 'pre';

  select count(*) into v_quick_img_count
  from public.mm_image_responses
  where session_id = '93100000-0000-4000-8000-000000000002';

  if v_quick_pre_count <> 0 or v_quick_img_count <> 0 then
    raise exception 'quick_mood 에 불필요한 pre/image 행 존재: pre=%, img=%', v_quick_pre_count, v_quick_img_count;
  end if;
end $$;

rollback;
