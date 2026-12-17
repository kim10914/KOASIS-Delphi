import type { MoodQuadrant } from "@/types/survey";

export type ResultStateId =
  "melancholy" | "angry" | "tired" | "calmPlaceholder" | "livelyPlaceholder";

export type ResultState = {
  id: ResultStateId;
  title: string;
  body: string;
};

// 상태 문구. 앞의 3종은 시안(10. 결과 화면) 문구이고, Placeholder 항목은 시안에 없는 초안 문구이며 발주처 피드백을 기다린다.
export const resultStates: Record<ResultStateId, ResultState> = {
  melancholy: {
    id: "melancholy",
    title: "약간의 우울함이 느껴지는 날",
    body: "오늘 내 마음에는 약간의 우울함이 느껴져요. 평소 좋아하던 일도 조금 시큰둥하고, 별다른 이유 없이 마음이 가라앉을 수 있어요. 지금의 기분을 서둘러 바꾸려 하기보다, 내 마음이 어떤지 잠시 살펴봐 주세요. 편안한 사람을 만나 소소한 이야기를 나누거나, 좋아하는 길을 천천히 걸어보는 것도 좋겠어요.",
  },
  angry: {
    id: "angry",
    title: "화가 나는 날",
    body: "오늘은 조금 화나는 일이 있었나 봐요. 마음에 걸리는 말이나 상황이 자꾸 떠오르고, 쉽게 진정되지 않을 수도 있어요. 당장 답을 찾거나 무언가를 결정하기보다, 잠시 거리를 두고 숨을 고르는 시간을 가져보세요. 마음이 조금 차분해진 뒤에 무엇이 나를 속상하게 했는지 돌아보면, 하고 싶은 말도 더 또렷해질 수 있어요.",
  },
  tired: {
    id: "tired",
    title: "마음이 지친 날",
    body: "오늘은 내 마음을 지치게 하는 일이 많았나 봐요. 해야 할 일을 하나씩 해내는 동안, 정작 내가 얼마나 피곤한지는 알아차리지 못했을 수도 있어요. 남은 하루에는 무언가를 더 해내려 애쓰기보다, 오롯이 쉬는 시간을 가져보세요. 따뜻하게 씻고 편안히 누워도 좋고, 좋아하는 음악을 들으며 잠시 아무것도 하지 않아도 괜찮아요.",
  },
  livelyPlaceholder: {
    id: "livelyPlaceholder",
    title: "기운이 넘치는 날",
    body: "오늘 내 마음에는 생기가 가득해요. 작은 일에도 웃음이 나고, 무언가 새로 해 보고 싶은 마음이 들 수 있어요. 이 좋은 에너지를 혼자 간직하기보다, 좋아하는 사람과 나누거나 미뤄 두었던 일을 하나 시작해 보세요. 오늘 무엇이 나를 신나게 했는지 기억해 두면, 마음이 가라앉는 날 꺼내 볼 수 있는 힘이 될 거예요.",
  },
  calmPlaceholder: {
    id: "calmPlaceholder",
    title: "마음이 편안한 날",
    body: "오늘 내 마음은 잔잔한 호수처럼 고요해요. 서두르지 않아도 괜찮다는 여유가 느껴지고, 평소에는 지나치던 작은 것들이 눈에 들어올 수 있어요. 이 평온함을 그냥 흘려보내기보다, 따뜻한 차 한 잔이나 좋아하는 노래와 함께 조금 더 머물러 보세요. 나를 편안하게 하는 것이 무엇인지 알아 두면, 마음이 바쁜 날 다시 찾아갈 수 있는 쉼터가 될 거예요.",
  },
};

// 사분면별 상태 문구(초안). 낮음·부정은 각성 수준으로 melancholy와 tired를 나누므로 여기에 두지 않는다.
export const quadrantResultStates: Record<
  Exclude<MoodQuadrant, "lowEnergyNegative">,
  ResultStateId
> = {
  highEnergyNegative: "angry",
  highEnergyPositive: "livelyPlaceholder",
  lowEnergyPositive: "calmPlaceholder",
};

// 두 결과가 다를 때 각 문구 위에 붙이는 라벨
export const resultSourceLabels = {
  image: "사진을 볼 때의 마음",
  mood: "지금 느끼는 기분",
} as const;

export const resultText = {
  titleWithName: (name: string) => `${name} 님의 테스트 결과`,
  titleWithoutName: "오늘의 테스트 결과",
  description: "마인드미러로 들여다본\n오늘 내 마음의 상태는 이렇습니다.",
  closingTitle:
    "지금의 마음이 어떻든,\n오늘도 나를 알아가는 한 걸음을 내디뎠어요.",
  closingBody:
    "작은 감정도 놓치지 않고 바라보다 보면, 나를 조금 더 이해할 수 있을 거예요. 오늘의 기록이 내 마음과 가까워지는 계기가 되길 바라요.",
  temporaryNotice:
    "결과 문구와 산출 기준은 임시예요. 확정되면 달라질 수 있어요.",
  shareLabel: "공유하기",
  saveImageLabel: "이미지로 저장하기",
  // 공유 텍스트에는 결과 내용을 넣지 않는다(결과는 참여자 본인만 보는 개인 정보에 가깝다).
  shareTitle: "마인드 미러",
  shareText: "마인드미러로 오늘 내 마음의 상태를 들여다봤어요.",
  sharedNotice: "공유했어요.",
  copiedNotice: "공유 문구를 복사했어요.",
  shareFailedNotice: "공유하지 못했어요. 잠시 뒤 다시 시도해 주세요.",
  imageSavedNotice: "이미지를 저장했어요.",
  imageOpenedNotice: "이미지를 열었어요. 길게 눌러 저장해 주세요.",
  imageFailedNotice: "이미지를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.",
  // 로딩 화면(/loading) 저장 중 상태. 시안 9번 문구.
  preparingTitle: "테스트 결과 도출 중...",
  preparingDescription: "테스트 결과를 준비 중이에요.\n조금만 기다려주세요.",
} as const;
