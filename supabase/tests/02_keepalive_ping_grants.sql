\set ON_ERROR_STOP on

-- keep-alive 함수 권한 검증.
-- anon은 public.keepalive_ping()만 실행할 수 있고, 테이블 접근은 여전히 거부되어야 한다.

reset role;

-- 1) 권한 목록 확인: anon만 EXECUTE 가능, authenticated는 불가
do $$
begin
  if not has_function_privilege('anon', 'public.keepalive_ping()', 'EXECUTE') then
    raise exception 'FAIL: anon should be able to execute keepalive_ping()';
  end if;
  if has_function_privilege('authenticated', 'public.keepalive_ping()', 'EXECUTE') then
    raise exception 'FAIL: authenticated should not be able to execute keepalive_ping()';
  end if;
  raise notice 'PASS: keepalive_ping() EXECUTE granted to anon only';
end $$;

-- 2) anon 역할로 keep-alive 함수 실행 성공 (select 1 결과 = 1)
set role anon;

do $$
declare
  v_result integer;
begin
  select public.keepalive_ping() into v_result;
  if v_result is distinct from 1 then
    raise exception 'FAIL: keepalive_ping() returned % (expected 1)', v_result;
  end if;
  raise notice 'PASS: anon can execute keepalive_ping()';
end $$;

-- 3) anon 역할의 응답 테이블 접근은 여전히 차단
do $outer$
begin
  begin
    perform 1 from public.mm_image_responses limit 1;
    raise exception 'FAIL: anon SELECT on mm_image_responses should have been blocked';
  exception when insufficient_privilege then
    raise notice 'PASS: anon SELECT on mm_image_responses still blocked';
  end;

  begin
    perform 1 from public.mm_mood_checks limit 1;
    raise exception 'FAIL: anon SELECT on mm_mood_checks should have been blocked';
  exception when insufficient_privilege then
    raise notice 'PASS: anon SELECT on mm_mood_checks still blocked';
  end;
end $outer$;

reset role;
