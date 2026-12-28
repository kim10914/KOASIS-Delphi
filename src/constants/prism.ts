import type { MoodQuadrant, PrismAxisScore } from "@/types/survey";

export const prismAxisScores: readonly PrismAxisScore[] = [
  0, 1, 2, 3, 4, 5, 6, 7,
];

export const prismCustomEmotionMaxLength = 100;

export type HowToUseStep = {
  stepNumber: number;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
};

export const howToUseText = {
  buttonLabel: "사용방법",
  modalTitle: "사용방법",
  closeLabel: "확인",
  dismissLabel: "닫기",
  prevLabel: "이전",
  nextLabel: "다음",
  stepNavLabel: "사용방법 단계 선택",
  stepButtonSuffix: "단계 보기",
  steps: [
    {
      stepNumber: 1,
      title: "사전 무드미터",
      description:
        "① 사진을 보기 전, 지금 느끼는 마음을 무드미터에 기록해 주세요.",
      imageSrc: "/images/guide/step-1-pre-mood.jpg",
      imageAlt: "사전 무드미터에서 현재 감정을 선택하는 화면 예시",
      imageWidth: 420,
      imageHeight: 742,
    },
    {
      stepNumber: 2,
      title: "사진 보고 응답",
      description:
        "② 사진을 보고 화면 안내에 따라 응답해 주세요. 정답은 없어요.",
      imageSrc: "/images/guide/step-2-test.jpg",
      imageAlt: "예시 이미지와 기분·자극 7점 척도 응답 화면 예시",
      imageWidth: 420,
      imageHeight: 855,
    },
    {
      stepNumber: 3,
      title: "사후 무드미터",
      description:
        "③ 사진을 본 뒤에는 지금 기분이 얼마나 쾌적한지, 에너지가 얼마나 높은지 각각 0-7점으로 골라 주세요. ‘내 위치 주변 정서 보기’에서 마음에 가까운 말을 선택할 수 있어요. 맞는 말이 없다면 전체 검색이나 직접 입력을 이용해 주세요.",
      imageSrc: "/images/guide/step-3-post-prism.jpg",
      imageAlt:
        "사후 무드미터에서 기분과 에너지 점수(0-7)를 고르고 8x8 프리즘에서 위치를 확인하는 화면 예시",
      imageWidth: 420,
      imageHeight: 889,
    },
    {
      stepNumber: 4,
      title: "정서리포트 확인",
      description:
        "④ 기록을 저장한 뒤, 안내된 시점에 내가 고른 정서의 설명을 볼 수 있어요.",
      imageSrc: "/images/guide/step-4-report.jpg",
      imageAlt:
        "기록 저장 후 선택한 정서의 설명을 확인하는 정서리포트 화면 예시",
      imageWidth: 420,
      imageHeight: 757,
    },
  ] satisfies readonly HowToUseStep[],
} as const;

export const prismText = {
  stepSelectLabel: "03 / 사후 무드미터",
  selectTitle: "이미지를 본 지금 어떤가요?",
  selectDescription: "지금 기분과 몸·마음의 에너지를 각각 골라 주세요.",
  valenceQuestion: "지금 기분은 어떤가요?",
  valenceMin: "매우 불쾌",
  valenceMax: "매우 쾌적",
  energyQuestion: "에너지는 얼마나 높나요?",
  energyMin: "매우 낮음",
  energyMax: "매우 높음",
  axisEnergyTop: "에너지 높음 ↑",
  axisValenceLeft: "← 불쾌",
  axisValenceRight: "쾌적 →",
  axisHelper: "두 점수를 모두 고르면 내 위치가 표시돼요.",
  openNearbyButton: "내 위치 주변 정서 보기",
  stepNearbyLabel: "03 / 주변 정서",
  nearbyTitle: "내 위치 주변 정서",
  nearbyGuide: "마음에 가까운 표현을 직접 골라 주세요.",
  myPositionMarker: "• 내 위치",
  backToAxesButton: "점수 다시 고르기",
  moreButton: "더 보기",
  moreHideButton: "주변 8개만 보기",
  moreSectionTitle: "같은 사분면의 다른 표현",
  openSearchButton: "전체 단어 검색 · 직접 입력",
  stepSearchLabel: "03 / 전체 단어 검색",
  searchTitle: "마음에 맞는 말 찾기",
  searchPlaceholder: "정서 단어나 기본형을 입력하세요 (예: 시원섭섭한)",
  searchEmpty: "일치하는 정서가 없어요. 아래에서 직접 입력할 수 있어요.",
  selectedLabel: "선택한 표현",
  saveSelectedButton: "이 정서로 기록하기",
  openCustomButton: "직접 입력",
  customPlaceholder: "지금 느끼는 마음을 자유롭게 적어 주세요.",
  saveCustomButton: "직접 입력한 내용으로 기록하기",
  saveNoneButton: "또는 정서를 고르지 않고 저장할 수 있어요.",
  backToNearbyButton: "주변 정서로 돌아가기",
} as const;

export const emotionReportText = {
  stepLabel: "04 / 정서리포트",
  pageTitle: "지금 고른 마음 알아보기",
  summaryHeading: "어떤 마음인가요?",
  questionHeading: "내 마음에 질문",
  signalsHeading: "몸과 마음의 신호",
  situationsHeading: "어떤 상황일 수 있나요?",
  actionHeading: "지금 해볼 행동",
  similarHeading: "비슷한 정서 더 알아보기",
  moreButton: "더 알아보기",
  collapseButton: "간단히 보기",
  completeButton: "기록 완료",
  customTitle: "직접 기록한 마음",
  customDescription: "지금 느낀 마음을 나의 말로 기록해 두었어요.",
  noneTitle: "기록이 완료되었어요",
  noneDescription: "선택한 기분과 에너지 점수가 안전하게 저장되었어요.",
  quadrantLabels: {
    highEnergyNegative: "빨강 (불쾌 · 높은 에너지)",
    highEnergyPositive: "노랑 (쾌적 · 높은 에너지)",
    lowEnergyNegative: "파랑 (불쾌 · 낮은 에너지)",
    lowEnergyPositive: "초록 (쾌적 · 낮은 에너지)",
  } satisfies Record<MoodQuadrant, string>,
} as const;
