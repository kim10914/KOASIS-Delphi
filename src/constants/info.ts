import type { Participant } from "@/types/survey";

export type InfoFieldName = keyof Participant;

export const infoText = {
  title: "참여자의 간단한 정보를 입력해주세요.",
  // 처리 방식 확정 전까지 익명 저장, 비식별 완료를 보장하지 않는 임시 문구
  privacyNotice:
    "입력해주신 정보는 연구 조사 진행과 통계 활용 목적으로만 사용됩니다.",
  restoredNotice: "이전에 입력한 정보입니다. 다른 참여자라면 지워주세요.",
  reconsentNotice:
    "동의 내용이 바뀌었어요. 저장된 정보를 확인하고 다시 동의해 주세요.",
  clearSaved: "입력 지우기",
  submit: "제출하기",
  formLabel: "참여자 정보 입력",
} as const;

export const infoFields = {
  name: {
    label: "이름",
    placeholder: "이름을 입력해주세요.",
  },
  birthDate: {
    label: "생년월일",
    placeholder: "8자리를 입력하세요.",
    helperText: "예: 20100315",
    maxLength: 8,
  },
  gender: {
    label: "성별",
    placeholder: "성별을 선택해주세요.",
  },
  job: {
    label: "직업",
    placeholder: "직업을 입력해주세요.",
  },
  region: {
    label: "지역",
    placeholder: "지역을 선택해주세요.",
  },
} as const;

export const infoRules = {
  nameMax: 20,
  jobMax: 50,
  minBirthYear: 1900,
} as const;

export const genderOptions = [
  { value: "남성", label: "남성" },
  { value: "여성", label: "여성" },
  { value: "응답하지 않음", label: "응답하지 않음" },
] as const;

export const regionOptions = [
  "서울특별시",
  "부산광역시",
  "대구광역시",
  "인천광역시",
  "광주광역시",
  "대전광역시",
  "울산광역시",
  "세종특별자치시",
  "경기도",
  "강원특별자치도",
  "충청북도",
  "충청남도",
  "전북특별자치도",
  "전라남도",
  "경상북도",
  "경상남도",
  "제주특별자치도",
].map((region) => ({ value: region, label: region }));

export const infoErrors = {
  nameRequired: "이름을 입력해주세요.",
  nameTooLong: `이름은 ${infoRules.nameMax}자 이하로 입력해주세요.`,
  birthDateRequired: "생년월일을 입력해주세요.",
  birthDateFormat: "생년월일은 숫자 8자리(예: 20100315)로 입력해주세요.",
  birthDateInvalid: "존재하는 날짜를 입력해주세요.",
  birthDateRange: "1900년 이후 오늘까지의 날짜를 입력해주세요.",
  genderRequired: "성별을 선택해주세요.",
  jobRequired: "직업을 입력해주세요.",
  jobTooLong: `직업은 ${infoRules.jobMax}자 이하로 입력해주세요.`,
  regionRequired: "지역을 선택해주세요.",
} as const;

// 발주처(#31) 최종 동의문(교수님 확정본) 수령 전 임시 안내문이다. 확정본 수령 시 이 상수만 교체한다.
// 이 동의문이나 아래 기기 저장 동의문(infoDeviceConsent)의 문구를 바꾸면 textVersion 을 함께 올린다.
// 버전이 바뀌면 기기 기록이 있는 참여자도 다음 측정 전에 다시 동의한다.
export const infoPrivacyConsent = {
  textVersion: "v3-temp",
  label: "(필수) 개인정보 수집 및 이용에 동의합니다.",
  toggleShow: "내용 보기",
  toggleHide: "내용 닫기",
  details: [
    "수집 항목: 이름, 생년월일, 성별, 직업, 지역",
    "이용 목적: 연구 조사 진행 및 통계 분석",
    "반복 참여 연결: 아래 기기 저장에 동의한 경우, 기기 무작위 번호를 검사 결과와 함께 저장해 연구 데이터에서 같은 기기의 반복 기록을 묶습니다.",
    "보유 및 이용 기간: 연구 종료 후 3년간 보관 후 파기",
    "동의를 거부할 권리가 있으며, 거부 시 조사에 참여할 수 없습니다.",
  ],
} as const;

export const infoDeviceConsent = {
  label: "(선택) 이 기기에 내 정보와 검사 기록 저장에 동의합니다.",
  toggleShow: "내용 보기",
  toggleHide: "내용 닫기",
  details: [
    "이 기기에 참여자 정보, 기기 무작위 번호, 지난 검사 기록(완료 일시·검사 시간·선택한 정서·점수)을 저장합니다.",
    "다음 측정부터 정보 입력을 건너뛰고 ‘내 마음 기록’에서 날짜별 기록을 다시 볼 수 있습니다.",
    "동의하지 않아도 이번 검사는 지금처럼 끝까지 진행할 수 있습니다.",
    "보관 기간: ‘내 정보 삭제’를 누르거나 브라우저 데이터를 지울 때까지 이 기기에 보관합니다.",
    "저장된 기기 정보와 기록은 ‘내 마음 기록’ 화면에서 언제든 삭제할 수 있습니다.",
  ],
} as const;
