-- K-OASIS 표시용 이미지 공개 버킷 (#36).
-- 객체 이름은 <이미지ID>.jpg 이며, 표시용 사본(긴 변 1080px JPEG)만 올린다. 원본은 올리지 않는다.
-- 공개 버킷이므로 객체 URL(/storage/v1/object/public/survey-images/<ID>.jpg)은 누구나 읽을 수 있다.
-- 쓰기(업로드·수정·삭제)는 service_role 키로만 한다. anon, authenticated 에는 허용하지 않는다.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'survey-images',
  'survey-images',
  true,
  2097152,
  array['image/jpeg']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- storage.objects 는 RLS 가 켜져 있고 허용 정책이 없으면 anon, authenticated 쓰기는 이미 거부된다.
-- 이후 다른 버킷용 허용 정책이 추가되어도 이 버킷은 쓰지 못하도록 restrictive 정책으로 명시한다.
create policy "survey_images_no_client_insert"
  on storage.objects
  as restrictive
  for insert
  to anon, authenticated
  with check (bucket_id <> 'survey-images');

create policy "survey_images_no_client_update"
  on storage.objects
  as restrictive
  for update
  to anon, authenticated
  using (bucket_id <> 'survey-images')
  with check (bucket_id <> 'survey-images');

create policy "survey_images_no_client_delete"
  on storage.objects
  as restrictive
  for delete
  to anon, authenticated
  using (bucket_id <> 'survey-images');
