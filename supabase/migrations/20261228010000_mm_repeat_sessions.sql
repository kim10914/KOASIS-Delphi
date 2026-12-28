-- 반복 검사(기기 무작위 번호, 검사 종류, 총 소요시간) 저장 스키마 및 연구용 뷰 확장. (#93)
-- - device_id: 기기 저장에 동의한 경우에만 클라이언트가 생성한 UUID 를 저장한다(미동의·이전 버전은 null).
-- - session_type: 'full'(전체 검사) 또는 'quick_mood'(같은 날 2회차 이후 정서 기록).
-- - duration_ms: 검사 시작(정보 입력 완료 또는 재측정 시작)부터 저장까지 총 소요시간(ms, 쉬는 시간 포함).
-- 운영 DB SQL Editor 에서 여러 번 실행해도 안전하다(idempotent).

alter table public.mm_sessions
  add column if not exists device_id uuid,
  add column if not exists session_type text not null default 'full',
  add column if not exists duration_ms integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.mm_sessions'::regclass
      and conname = 'mm_sessions_session_type_check'
  ) then
    alter table public.mm_sessions
      add constraint mm_sessions_session_type_check
      check (session_type in ('full', 'quick_mood'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.mm_sessions'::regclass
      and conname = 'mm_sessions_duration_ms_check'
  ) then
    alter table public.mm_sessions
      add constraint mm_sessions_duration_ms_check
      check (duration_ms is null or duration_ms between 0 and 86400000);
  end if;
end $$;

create index if not exists mm_sessions_device_id_created_at_idx
  on public.mm_sessions (device_id, created_at)
  where device_id is not null;

-- 전체 검사(full)와 정서 기록(quick_mood, 사전 무드미터·본조사 응답 없음)을 모두 저장한다.
create or replace function public.save_survey_submission(p_submission jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_session_id uuid := (p_submission ->> 'sessionId')::uuid;
  v_device_id uuid := nullif(p_submission ->> 'deviceId', '')::uuid;
  v_session_type text := coalesce(nullif(p_submission ->> 'sessionType', ''), 'full');
  v_duration_ms integer := (p_submission ->> 'durationMs')::integer;
  v_responses jsonb := coalesce(p_submission -> 'responses', '[]'::jsonb);
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  if jsonb_typeof(v_responses) <> 'array' then
    raise exception 'responses must be a json array' using errcode = '22023';
  end if;

  -- 검사 종류별 응답 구성을 검증한다. 알 수 없는 session_type 은 아래 insert 의 check 제약이 거부한다.
  if jsonb_typeof(p_submission -> 'postMood') is distinct from 'object' then
    raise exception 'postMood is required' using errcode = '22023';
  end if;

  if v_session_type = 'full' then
    if jsonb_typeof(p_submission -> 'preMood') is distinct from 'object' then
      raise exception 'preMood is required for full session' using errcode = '22023';
    end if;
    if jsonb_array_length(v_responses) = 0 then
      raise exception 'responses are required for full session' using errcode = '22023';
    end if;
  elsif v_session_type = 'quick_mood' then
    if coalesce(jsonb_typeof(p_submission -> 'preMood'), 'null') <> 'null' then
      raise exception 'preMood must be null for quick_mood session' using errcode = '22023';
    end if;
    if jsonb_array_length(v_responses) <> 0 then
      raise exception 'responses must be empty for quick_mood session' using errcode = '22023';
    end if;
  end if;

  insert into mm_sessions (
    id, started_at, completed_at, ui_type, image_count,
    participant_name, birth_date, gender, job, region,
    consent_at, consent_text_version,
    device_id, session_type, duration_ms
  )
  values (
    v_session_id,
    (p_submission ->> 'startedAt')::timestamptz,
    (p_submission ->> 'completedAt')::timestamptz,
    p_submission ->> 'uiType',
    jsonb_array_length(v_responses),
    p_submission #>> '{participant,name}',
    p_submission #>> '{participant,birthDate}',
    p_submission #>> '{participant,gender}',
    p_submission #>> '{participant,job}',
    p_submission #>> '{participant,region}',
    (p_submission #>> '{privacyConsent,at}')::timestamptz,
    p_submission #>> '{privacyConsent,textVersion}',
    v_device_id,
    v_session_type,
    v_duration_ms
  )
  on conflict (id) do nothing;

  insert into mm_mood_checks (
    session_id, phase, row_index, col_index, emotion, quadrant, checked_at,
    valence_score, energy_score, emotion_id, selection_method, custom_emotion
  )
  select
    v_session_id,
    m.phase,
    (m.value ->> 'row')::smallint,
    (m.value ->> 'col')::smallint,
    m.value ->> 'emotion',
    m.value ->> 'quadrant',
    (m.value ->> 'checkedAt')::timestamptz,
    (m.value ->> 'valenceScore')::smallint,
    (m.value ->> 'energyScore')::smallint,
    m.value ->> 'emotionId',
    m.value ->> 'selectionMethod',
    m.value ->> 'customEmotion'
  from (
    values ('pre', p_submission -> 'preMood'), ('post', p_submission -> 'postMood')
  ) as m (phase, value)
  where m.value is not null and jsonb_typeof(m.value) = 'object'
  on conflict (session_id, phase) do nothing;

  insert into mm_image_responses (
    session_id, image_id, order_index, valence, arousal, skipped, response_ms,
    valence_first_ms, arousal_first_ms, responded_at
  )
  select
    v_session_id,
    r ->> 'imageId',
    (r ->> 'orderIndex')::integer,
    (r ->> 'valence')::smallint,
    (r ->> 'arousal')::smallint,
    coalesce((r ->> 'skipped')::boolean, false),
    (r ->> 'responseMs')::integer,
    (r ->> 'valenceFirstMs')::integer,
    (r ->> 'arousalFirstMs')::integer,
    (r ->> 'respondedAt')::timestamptz
  from jsonb_array_elements(v_responses) as r
  on conflict (session_id, order_index) do nothing;
end;
$$;

revoke all on function public.save_survey_submission(jsonb) from public, anon;
grant execute on function public.save_survey_submission(jsonb) to authenticated;

-- 연구용 뷰 갱신: 같은 기기의 반복 검사를 가명 코드(D0001)로 묶어 조회할 수 있게 한다.
drop view if exists public.mm_research_participants;
drop view if exists public.mm_research_trials;
drop view if exists public.mm_research_custom_emotions_review;

create view public.mm_research_participants
with (security_invoker = true) as
with ranked_sessions as (
  select
    s.*,
    row_number() over (order by s.created_at, s.id) as rn
  from public.mm_sessions s
),
ranked_devices as (
  select
    device_id,
    row_number() over (order by min(created_at), device_id) as drn
  from public.mm_sessions
  where device_id is not null
  group by device_id
)
select
  'P' || case when s.rn < 10000 then lpad(s.rn::text, 4, '0') else s.rn::text end as participant_id,
  case
    when d.drn is null then null
    when d.drn < 10000 then 'D' || lpad(d.drn::text, 4, '0')
    else 'D' || d.drn::text
  end as device_code,
  s.session_type,
  s.duration_ms,
  s.started_at as session_started_at,
  s.completed_at as session_completed_at,
  s.ui_type,
  s.image_count,
  s.gender,
  public.mm_research_age_group(s.birth_date, s.started_at) as age_group,
  s.job,
  s.region,
  s.consent_text_version,
  s.consent_at,
  pre.emotion as pre_mood_emotion,
  pre.quadrant as pre_mood_quadrant,
  pre.row_index as pre_mood_row,
  pre.col_index as pre_mood_col,
  pre.checked_at as pre_mood_checked_at,
  case when post.selection_method = 'custom' then null else post.emotion end as post_mood_emotion,
  post.quadrant as post_mood_quadrant,
  post.row_index as post_mood_row,
  post.col_index as post_mood_col,
  post.checked_at as post_mood_checked_at,
  post.valence_score as post_valence_score,
  post.energy_score as post_energy_score,
  post.emotion_id as post_emotion_id,
  post.selection_method as post_selection_method,
  coalesce(post.selection_method = 'custom' and post.custom_emotion is not null, false) as post_has_custom_emotion,
  case when post.selection_method = 'custom' then char_length(post.custom_emotion) else null end as post_custom_emotion_length
from ranked_sessions s
left join ranked_devices d
  on d.device_id = s.device_id
left join public.mm_mood_checks pre
  on pre.session_id = s.id and pre.phase = 'pre'
left join public.mm_mood_checks post
  on post.session_id = s.id and post.phase = 'post'
order by s.rn;

create view public.mm_research_trials
with (security_invoker = true) as
with ranked_sessions as (
  select
    s.id,
    s.device_id,
    s.session_type,
    s.started_at,
    row_number() over (order by s.created_at, s.id) as rn
  from public.mm_sessions s
),
ranked_devices as (
  select
    device_id,
    row_number() over (order by min(created_at), device_id) as drn
  from public.mm_sessions
  where device_id is not null
  group by device_id
)
select
  'P' || case when s.rn < 10000 then lpad(s.rn::text, 4, '0') else s.rn::text end as participant_id,
  case
    when d.drn is null then null
    when d.drn < 10000 then 'D' || lpad(d.drn::text, 4, '0')
    else 'D' || d.drn::text
  end as device_code,
  s.session_type,
  s.started_at as session_started_at,
  r.order_index + 1 as trial,
  r.image_id,
  img.quadrant,
  r.valence,
  r.arousal,
  r.skipped,
  r.response_ms,
  r.valence_first_ms,
  r.arousal_first_ms,
  r.responded_at
from ranked_sessions s
left join ranked_devices d
  on d.device_id = s.device_id
join public.mm_image_responses r
  on r.session_id = s.id
left join public.mm_survey_images img
  on img.image_id = r.image_id
order by s.rn, r.order_index;

create view public.mm_research_custom_emotions_review
with (security_invoker = true) as
with ranked_sessions as (
  select
    s.id,
    s.device_id,
    s.session_type,
    s.started_at,
    s.consent_text_version,
    row_number() over (order by s.created_at, s.id) as rn
  from public.mm_sessions s
),
ranked_devices as (
  select
    device_id,
    row_number() over (order by min(created_at), device_id) as drn
  from public.mm_sessions
  where device_id is not null
  group by device_id
)
select
  'P' || case when s.rn < 10000 then lpad(s.rn::text, 4, '0') else s.rn::text end as participant_id,
  case
    when d.drn is null then null
    when d.drn < 10000 then 'D' || lpad(d.drn::text, 4, '0')
    else 'D' || d.drn::text
  end as device_code,
  s.session_type,
  s.started_at as session_started_at,
  s.consent_text_version,
  post.quadrant as post_mood_quadrant,
  post.valence_score as post_valence_score,
  post.energy_score as post_energy_score,
  post.custom_emotion as post_custom_emotion,
  post.checked_at as post_mood_checked_at
from ranked_sessions s
left join ranked_devices d
  on d.device_id = s.device_id
join public.mm_mood_checks post
  on post.session_id = s.id
  and post.phase = 'post'
  and post.selection_method = 'custom'
  and post.custom_emotion is not null
order by s.rn;

revoke all on public.mm_research_participants, public.mm_research_trials, public.mm_research_custom_emotions_review from public, anon, authenticated;
