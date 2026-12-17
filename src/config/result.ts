// 결과지 산출 규칙과 문구는 발주처 피드백 전 초안이다. 확정되면 이 파일과 src/constants/result.ts만 수정한다.
export const resultConfig = {
  // 임시 규칙(SPEC 3.9) 사용 중임을 결과 화면에 표시한다. 사용자 결정으로 표시하지 않는다.
  showTemporaryNotice: false,
  // 공유 텍스트에 참여자 이름을 넣을지(2026-12-17 사용자 결정: 포함)
  includeNameInShareText: true,
  // 저장 이미지에 참여자 이름을 넣을지(2026-12-17 사용자 결정: 포함)
  includeNameInImage: true,
  // 저장 이미지 배율(선명도)
  imagePixelRatio: 2,
  // 저장 이미지 파일 이름
  imageFileName: "mind-mirror-result.png",
  // 7점 척도의 중간값. 본조사 평균이 이보다 크면 긍정·높음, 작으면 부정·낮음이다.
  scaleMidpoint: 4,
  // 본조사 낮음·부정에서 arousal 저장값(OASIS 방향: 1=낮은 각성, 7=높은 각성) 평균이 이 값 이하이면 "마음이 지친 날", 크면 "약간의 우울함"(초안)
  tiredArousalThreshold: 2.5,
} as const;
