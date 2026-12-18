// 클라이언트 번들에 포함되는 공개 값만 쓴다. service_role 키는 절대 넣지 않는다.
export const supabaseConfig = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  // 설문 전체를 한 트랜잭션으로 저장하는 RPC 함수 이름
  saveSubmissionRpc: "save_survey_submission",
  // 표시용 이미지 공개 버킷과 객체 확장자. 객체 이름은 <이미지ID>.<확장자> 이다.
  imageBucket: "survey-images",
  imageExtension: "jpg",
  // 로컬 개발에서 Storage 없이 이미지를 보려면 표시용 사본 폴더를 정적 서버로 띄우고 그 주소를 넣는다.
  // 값이 있으면 <주소>/<이미지ID>.jpg 를 쓰고, 없으면 Supabase 공개 버킷 주소를 쓴다.
  imageBaseUrlOverride: process.env.NEXT_PUBLIC_SURVEY_IMAGE_BASE_URL ?? "",
} as const;

export const isSupabaseConfigured =
  supabaseConfig.url !== "" && supabaseConfig.anonKey !== "";
