import surveyConfigJson from "@/config/survey.json";
import { supabaseConfig } from "@/config/supabase";
import rawSurveyImages from "@/constants/surveyImages.json";
import type { ImageQuadrant, SurveyImageItem } from "@/types/survey";

// 사분면 목록. src/config/survey.json에서 읽어 검사 스크립트와 같은 기준을 공유한다.
export const imageQuadrants: readonly ImageQuadrant[] =
  surveyConfigJson.quadrants as readonly ImageQuadrant[];

// K-OASIS 이미지 풀. 앱과 검사 스크립트가 동일한 src/constants/surveyImages.json을 사용한다.
export const imagePool: readonly SurveyImageItem[] =
  rawSurveyImages as readonly SurveyImageItem[];

export const imagePoolSize = imagePool.length;

// 이미지 ID를 화면에 표시할 주소로 바꾼다.
// 표시용 사본은 Supabase Storage 공개 버킷의 <이미지ID>.jpg 이다. (정적 export 유지: 브라우저가 직접 불러온다)
// NEXT_PUBLIC_SUPABASE_URL 과 NEXT_PUBLIC_SURVEY_IMAGE_BASE_URL 이 모두 비어 있으면 상대 경로가 되어 이미지를 불러오지 못한다.
export function getImageSrc(imageId: string): string {
  const { url, imageBucket, imageExtension, imageBaseUrlOverride } =
    supabaseConfig;
  const base =
    imageBaseUrlOverride !== ""
      ? imageBaseUrlOverride
      : `${url}/storage/v1/object/public/${imageBucket}`;
  return `${base.replace(/\/+$/, "")}/${encodeURIComponent(imageId)}.${imageExtension}`;
}
