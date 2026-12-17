-- CI 검증용 최소 Supabase auth 스텁
create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key
);

insert into auth.users (id) values
  ('11111111-1111-1111-1111-111111111111'),
  ('22222222-2222-2222-2222-222222222222')
on conflict (id) do nothing;

create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end $$;

grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;

-- 운영 Supabase 와 같은 기본 권한: public 스키마에 새로 만드는 함수의 EXECUTE 를 anon, authenticated 에 자동 부여한다.
-- 마이그레이션보다 먼저 실행되어야 마이그레이션의 revoke 가 실제로 검증된다.
alter default privileges in schema public grant execute on functions to anon, authenticated;
