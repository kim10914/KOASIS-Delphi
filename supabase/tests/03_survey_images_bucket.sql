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
  -- src/config/imageStorage.json 의 maxBytes 와 같은 값이어야 한다.
  if v_bucket.file_size_limit is distinct from 2097152 then
    raise exception 'FAIL: survey-images file_size_limit should be 2097152 (imageStorage.json maxBytes)';
  end if;
  raise notice 'PASS: survey-images bucket is public with jpeg-only and size limit';
end $$;

-- 다른 버킷용 허용 정책이 생겨도 survey-images 쓰기는 막혀야 한다. (restrictive 정책 검증)
create policy "test_permissive_all"
  on storage.objects for all to anon, authenticated using (true) with check (true);

insert into storage.buckets (id, name) values ('other-bucket', 'other-bucket');
insert into storage.objects (bucket_id, name) values ('survey-images', 'I1.jpg');

-- 대조군: 다른 버킷에는 허용 정책대로 insert 가 된다.
set role anon;
insert into storage.objects (bucket_id, name) values ('other-bucket', 'x.jpg');

do $outer$
begin
  begin
    insert into storage.objects (bucket_id, name) values ('survey-images', 'I2.jpg');
    raise exception 'FAIL: anon INSERT into survey-images should have been blocked';
  exception when insufficient_privilege then
    raise notice 'PASS: anon INSERT into survey-images blocked';
  end;
end $outer$;

do $$
declare
  v_count integer;
begin
  update storage.objects set name = 'I9.jpg' where bucket_id = 'survey-images';
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'FAIL: anon UPDATE on survey-images affected % rows', v_count;
  end if;
  delete from storage.objects where bucket_id = 'survey-images';
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'FAIL: anon DELETE on survey-images affected % rows', v_count;
  end if;
  raise notice 'PASS: anon UPDATE and DELETE on survey-images blocked';
end $$;

reset role;
set role authenticated;

do $outer$
begin
  begin
    insert into storage.objects (bucket_id, name) values ('survey-images', 'I2.jpg');
    raise exception 'FAIL: authenticated INSERT into survey-images should have been blocked';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated INSERT into survey-images blocked';
  end;
end $outer$;

reset role;
