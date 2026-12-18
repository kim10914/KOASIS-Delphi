-- 본조사 응답마다 두 척도를 처음 고른 시점(ms)을 저장한다. (#80)
-- 측정 기준은 response_ms와 같다: 사진이 화면에 보인 누적 시간이며 탭이 숨겨진 시간은 제외한다.
-- 기존 행과 건너뛴 응답은 null이다. 값 없이 제출하는 이전 버전 클라이언트도 실패하지 않도록
-- 건너뛰지 않은 응답에는 값을 강제하지 않고, 건너뛴 응답에 값이 들어오는 것만 막는다.
-- 이 파일은 운영 DB의 SQL Editor에서 사람이 한 번 실행한다. 다시 실행해도 안전하다.

alter table public.mm_image_responses
  add column if not exists valence_first_ms integer,
  add column if not exists arousal_first_ms integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.mm_image_responses'::regclass
      and conname = 'mm_image_responses_first_ms_check'
  ) then
    alter table public.mm_image_responses
      add constraint mm_image_responses_first_ms_check check (
        (valence_first_ms is null or valence_first_ms between 0 and 3600000)
        and (arousal_first_ms is null or arousal_first_ms between 0 and 3600000)
        and (not skipped or (valence_first_ms is null and arousal_first_ms is null))
      );
  end if;
end $$;

-- 두 값을 함께 저장하도록 제출 함수를 갱신한다. 나머지 동작은 20261125000000과 같다.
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

  insert into mm_mood_checks (session_id, phase, row_index, col_index, emotion, quadrant, checked_at)
  select
    v_session_id, m.phase,
    (m.value ->> 'row')::smallint, (m.value ->> 'col')::smallint,
    m.value ->> 'emotion', m.value ->> 'quadrant',
    (m.value ->> 'checkedAt')::timestamptz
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
