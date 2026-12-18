\set ON_ERROR_STOP on

-- survey-images 버킷 검증: 공개 버킷, 크기·MIME 제한, anon/authenticated 쓰기 거부.

reset role;

do $$
declare
  v_bucket storage.buckets%rowtype;
begin
  select * into v_bucket from storage.buckets where id = 'survey-images';
  if not found then
    raise exception 'FAIL: survey-images bucket missing';
  end if;
  if v_bucket.public is not true then
    raise exception 'FAIL: survey-images bucket should be public';
  end if;
  if v_bucket.allowed_mime_types is distinct from array['image/jpeg'] then
    raise exception 'FAIL: survey-images allowed_mime_types should be image/jpeg only';
  end if;
  if v_bucket.file_size_limit is null or v_bucket.file_size_limit > 5242880 then
    raise exception 'FAIL: survey-images file_size_limit should be set (<= 5MB)';
  end if;
  raise notice 'PASS: survey-images bucket is public with jpeg-only and size limit';
end $$;

-- 허용 정책이 있는 다른 버킷이 생겨도 survey-images 쓰기는 막혀야 한다. (restrictive 정책 검증)
create policy "test_permissive_insert_all"
  on storage.objects for insert to anon, authenticated with check (true);

insert into storage.buckets (id, name) values ('other-bucket', 'other-bucket');

set role anon;

do $outer$
begin
  begin
    insert into storage.objects (bucket_id, name) values ('survey-images', 'I1.jpg');
    raise exception 'FAIL: anon INSERT into survey-images should have been blocked';
  exception when insufficient_privilege then
    raise notice 'PASS: anon INSERT into survey-images blocked';
  end;
end $outer$;

reset role;
set role authenticated;

do $outer$
begin
  begin
    insert into storage.objects (bucket_id, name) values ('survey-images', 'I1.jpg');
    raise exception 'FAIL: authenticated INSERT into survey-images should have been blocked';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated INSERT into survey-images blocked';
  end;
end $outer$;

reset role;
