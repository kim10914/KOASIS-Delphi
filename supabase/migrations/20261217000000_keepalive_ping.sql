-- Supabase 일시정지 방지용 keep-alive 함수.
-- 테이블을 읽거나 쓰지 않고 select 1 만 수행한다. 참여자 데이터와 무관하다.
-- SECURITY INVOKER이므로 호출자(anon) 권한으로 실행되며, anon은 테이블 권한이 없다.
-- 기존 테이블 권한과 RLS는 변경하지 않는다.

create or replace function public.keepalive_ping()
returns integer
language sql
stable
security invoker
set search_path = public
as $$
  select 1;
$$;

revoke all on function public.keepalive_ping() from public, anon, authenticated;
grant execute on function public.keepalive_ping() to anon;
