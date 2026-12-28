-- 사후 8x8 레이어드 프리즘(0-7 원점수, 정서 ID, 선택 방식, 직접 입력) 저장 스키마 확장. (#89)
-- 기존 사전 무드미터(6x6)와 이전 버전 사후 무드미터(6x6) 행·클라이언트와 100% 하위 호환된다.
-- 운영 DB SQL Editor 에서 여러 번 실행해도 안전하다(idempotent).

alter table public.mm_mood_checks
  alter column row_index drop not null,
  alter column col_index drop not null,
  alter column emotion drop not null;

alter table public.mm_mood_checks
  add column if not exists valence_score smallint,
  add column if not exists energy_score smallint,
  add column if not exists emotion_id text,
  add column if not exists selection_method text,
  add column if not exists custom_emotion text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.mm_mood_checks'::regclass
      and conname = 'mm_mood_checks_prism_shape_check'
  ) then
    alter table public.mm_mood_checks
      add constraint mm_mood_checks_prism_shape_check check (
        (
          -- 기존 6x6 무드미터(사전 및 이전 버전 사후)
          valence_score is null
          and energy_score is null
          and emotion_id is null
          and selection_method is null
          and custom_emotion is null
          and row_index between 1 and 6
          and col_index between 1 and 6
          and emotion is not null
        )
        or (
          -- 사후 8x8 레이어드 프리즘
          phase = 'post'
          and row_index is null
          and col_index is null
          and valence_score between 0 and 7
          and energy_score between 0 and 7
          and (
            (
              selection_method in ('nearby', 'more', 'search')
              and emotion_id ~ '^[0-9]{3}$'
              and custom_emotion is null
              and emotion is not null
              and char_length(btrim(emotion)) >= 1
            )
            or (
              selection_method = 'custom'
              and emotion_id is null
              and custom_emotion is not null
              and char_length(btrim(custom_emotion)) between 1 and 100
              and emotion is not null
              and char_length(btrim(emotion)) between 1 and 100
            )
            or (
              selection_method = 'none'
              and emotion_id is null
              and custom_emotion is null
              and emotion is null
            )
          )
        )
      );
  end if;
end $$;

-- 기존 6x6 postMood 와 신규 8x8 postMood(valenceScore/energyScore) 를 모두 저장하도록 갱신한다.
create or replace function public.save_survey_submission(p_submission jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_session_id uuid := (p_submission ->> 'sessionId')::uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  insert into mm_sessions (
    id, started_at, completed_at, ui_type, image_count,
    participant_name, birth_date, gender, job, region,
    consent_at, consent_text_version
  )
  values (
    v_session_id,
    (p_submission ->> 'startedAt')::timestamptz,
    (p_submission ->> 'completedAt')::timestamptz,
    p_submission ->> 'uiType',
    jsonb_array_length(p_submission -> 'responses'),
    p_submission #>> '{participant,name}',
    p_submission #>> '{participant,birthDate}',
    p_submission #>> '{participant,gender}',
    p_submission #>> '{participant,job}',
    p_submission #>> '{participant,region}',
    (p_submission #>> '{privacyConsent,at}')::timestamptz,
    p_submission #>> '{privacyConsent,textVersion}'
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
  from jsonb_array_elements(p_submission -> 'responses') as r
  on conflict (session_id, order_index) do nothing;
end;
$$;

revoke all on function public.save_survey_submission(jsonb) from public, anon;
grant execute on function public.save_survey_submission(jsonb) to authenticated;

-- 연구용 참여자 단위 뷰: 자유 텍스트(custom_emotion) 원문은 직접 노출하지 않고
-- 직접 입력 여부(boolean)와 길이만 제공한다. (이미 이전 버전이 적용된 DB에서도 재실행 안전하도록 drop 후 재생성)
drop view if exists public.mm_research_participants;

create view public.mm_research_participants
with (security_invoker = true) as
with ranked_sessions as (
  select
    s.*,
    row_number() over (order by s.created_at, s.id) as rn
  from public.mm_sessions s
)
select
  'P' || case when s.rn < 10000 then lpad(s.rn::text, 4, '0') else s.rn::text end as participant_id,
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
left join public.mm_mood_checks pre
  on pre.session_id = s.id and pre.phase = 'pre'
left join public.mm_mood_checks post
  on post.session_id = s.id and post.phase = 'post'
order by s.rn;

-- 직접 입력 자유 텍스트 검수 전용 뷰: 연구책임자가 개인정보(이름·연락처·소속 등)를 직접 마스킹한 뒤 반출한다.
-- 보관·파기 기한은 동의문(consent_text_version)에 명시된 기준과 일치시킨다.
create or replace view public.mm_research_custom_emotions_review
with (security_invoker = true) as
with ranked_sessions as (
  select
    s.id,
    s.started_at,
    s.consent_text_version,
    row_number() over (order by s.created_at, s.id) as rn
  from public.mm_sessions s
)
select
  'P' || case when s.rn < 10000 then lpad(s.rn::text, 4, '0') else s.rn::text end as participant_id,
  s.started_at as session_started_at,
  s.consent_text_version,
  post.quadrant as post_mood_quadrant,
  post.valence_score as post_valence_score,
  post.energy_score as post_energy_score,
  post.custom_emotion as post_custom_emotion,
  post.checked_at as post_mood_checked_at
from ranked_sessions s
join public.mm_mood_checks post
  on post.session_id = s.id
  and post.phase = 'post'
  and post.selection_method = 'custom'
  and post.custom_emotion is not null
order by s.rn;

revoke all on public.mm_research_participants, public.mm_research_custom_emotions_review from public, anon, authenticated;
