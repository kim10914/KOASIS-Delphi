-- 연구용 데이터 조회 뷰(참여자 단위·시행 단위)와 임시 비식별 헬퍼 함수. (#82)
-- 대시보드(Table Editor / SQL Editor) 및 service_role 전용이며, anon·authenticated 접근은 모두 막는다.
-- 비식별 정책(#31)은 미확정이므로 연령대 변환(mm_research_age_group)과 job·region 포함 여부는
-- 임시 기준이다. 정책 확정 시 이 파일의 함수와 뷰 정의 한 곳에서 수정한다.
-- 운영 DB SQL Editor 에서 여러 번 실행해도 안전하다(idempotent).

-- 임시 비식별 기준(#31 미확정): 생년월일(YYYYMMDD)과 세션 시작 시각(KST)으로 만 나이 연령대를 계산한다.
-- 유효하지 않은 달력 날짜(예: 19990230)나 비정상 범위가 들어 있어도 뷰 조회가 실패하지 않도록 null 을 반환한다.
create or replace function public.mm_research_age_group(
  p_birth_date text,
  p_reference_at timestamptz
)
returns text
language plpgsql
stable
set search_path = public
as $$
declare
  v_birth date;
  v_ref date;
  v_age integer;
begin
  if p_birth_date is null or p_reference_at is null or p_birth_date !~ '^[0-9]{8}$' then
    return null;
  end if;

  begin
    v_birth := make_date(
      substring(p_birth_date from 1 for 4)::integer,
      substring(p_birth_date from 5 for 2)::integer,
      substring(p_birth_date from 7 for 2)::integer
    );
  exception
    when others then
      return null;
  end;

  v_ref := (p_reference_at at time zone 'Asia/Seoul')::date;
  v_age := extract(year from age(v_ref, v_birth))::integer;

  if v_age < 0 or v_age > 130 then
    return null;
  elsif v_age < 10 then
    return '10대 미만';
  elsif v_age < 20 then
    return '10대';
  elsif v_age < 30 then
    return '20대';
  elsif v_age < 40 then
    return '30대';
  elsif v_age < 50 then
    return '40대';
  elsif v_age < 60 then
    return '50대';
  elsif v_age < 70 then
    return '60대';
  else
    return '70대 이상';
  end if;
end;
$$;

revoke all on function public.mm_research_age_group(text, timestamptz) from public, anon, authenticated;

-- 참여자(세션) 단위 뷰: 한 줄 = 한 세션.
-- 이름(participant_name)과 정확한 생년월일(birth_date), owner_id 는 제외한다.
-- job·region 포함 여부와 age_group 구간은 #31 확정 전 임시 기준이다.
create or replace view public.mm_research_participants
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
  post.emotion as post_mood_emotion,
  post.quadrant as post_mood_quadrant,
  post.row_index as post_mood_row,
  post.col_index as post_mood_col,
  post.checked_at as post_mood_checked_at
from ranked_sessions s
left join public.mm_mood_checks pre
  on pre.session_id = s.id and pre.phase = 'pre'
left join public.mm_mood_checks post
  on post.session_id = s.id and post.phase = 'post'
order by s.rn;

-- 시행(trial) 단위 뷰(long format): 한 줄 = 한 이미지 응답.
-- participant_id 는 mm_research_participants 와 동일한 규칙으로 생성되어 1:1 로 연결된다.
-- arousal 은 OASIS 방향(1=낮은 각성, 7=높은 각성; 저장값 = 8 - 화면 단계)이다.
create or replace view public.mm_research_trials
with (security_invoker = true) as
with ranked_sessions as (
  select
    s.id,
    s.started_at,
    row_number() over (order by s.created_at, s.id) as rn
  from public.mm_sessions s
)
select
  'P' || case when s.rn < 10000 then lpad(s.rn::text, 4, '0') else s.rn::text end as participant_id,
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
join public.mm_image_responses r
  on r.session_id = s.id
left join public.mm_survey_images img
  on img.image_id = r.image_id
order by s.rn, r.order_index;

-- 대시보드(postgres)·service_role 전용. 클라이언트 역할에는 조회·쓰기 모두 막는다.
revoke all on public.mm_research_participants, public.mm_research_trials from public, anon, authenticated;
