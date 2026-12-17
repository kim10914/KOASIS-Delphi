// 결과지 산출 규칙과 문구는 발주처 확인 전 임시 상태다. 확정되면 이 파일과 src/constants/result.ts만 수정한다.
export const resultConfig = {
  // 임시 규칙(SPEC 3.9) 사용 중임을 결과 화면에 표시한다. 확정되면 false로 바꾼다.
  showTemporaryNotice: false,
  // 공유 텍스트에 참여자 이름을 넣을지(미확정, 보수적으로 제외)
  includeNameInShareText: false,
  // 저장 이미지에 참여자 이름을 넣을지(미확정, 보수적으로 제외)
  includeNameInImage: false,
  // 저장 이미지 배율(선명도)
  imagePixelRatio: 2,
  // 저장 이미지 파일 이름
  imageFileName: "mind-mirror-result.png",
} as const;
