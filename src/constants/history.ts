import type { SessionType } from "@/types/survey";

export const repeatSplashText = {
  remeasureLabel: "다시 측정하기",
  historyLabel: "내 마음 기록",
  todayCountLabel: (count: number, recommended: number) =>
    `오늘 ${count}/${recommended}회`,
  nextTypeHint: {
    full: "오늘 첫 측정 · 전체 검사",
    quick_mood: "오늘 추가 측정 · 정서 기록",
  } satisfies Record<SessionType, string>,
} as const;

export const historyText = {
  pageTitle: "내 마음 기록",
  pageDescription: "이 기기에 저장된 지난 측정 기록을 날짜별로 볼 수 있어요.",
  backHomeLabel: "처음으로",
  remeasureLabel: "다시 측정하기",
  resultHistoryButtonLabel: "내 마음 기록 보기",
  emptyTitle: "아직 저장된 기록이 없어요",
  emptyDescription:
    "측정을 시작할 때 기기 저장에 동의하면 이곳에 날짜별 기록이 쌓여요.",
  emptyStartLabel: "측정 시작하기",
  durationPrefix: "소요",
  sessionTypeLabels: {
    full: "전체 검사",
    quick_mood: "정서 기록",
  } satisfies Record<SessionType, string>,
  unselectedEmotionLabel: "정서 미선택",
  customEmotionBadge: "직접 입력",
  detailModalCloseLabel: "닫기",
  detailCustomDescription: "직접 입력해 둔 나의 마음 기록이에요.",
  detailNoneDescription: "정서를 고르지 않고 기분·에너지 점수만 기록했어요.",
  detailMeasuredAtLabel: "측정 일시",
  detailDurationLabel: "검사 시간",
  detailTypeLabel: "검사 종류",
  safariNoticeTitle: "기기 기록 보관 안내",
  safariNoticeItems: [
    "기록은 이 기기의 브라우저 안에만 저장되며, 기능 적용 이전의 검사 결과는 표시되지 않아요.",
    "아이폰 Safari는 7일 동안 사이트를 열지 않으면 기기 기록을 자동으로 지울 수 있어요.",
    "홈 화면에 추가한 앱과 Safari 브라우저의 기록은 서로 분리되어 저장돼요.",
  ],
  deleteSectionButton: "내 정보 삭제",
  deleteModalTitle: "내 정보를 삭제할까요?",
  deleteModalDescription:
    "이 기기에 저장된 참여자 정보와 지난 마음 기록이 모두 삭제돼요. 삭제 후에는 다음 측정 시 정보 입력부터 다시 시작합니다.",
  deleteModalCancel: "취소",
  deleteModalConfirm: "삭제하기",
  deletedNotice: "기기에 저장된 참여자 정보와 기록을 삭제했어요.",
  todayBadge: "오늘",
  yesterdayBadge: "어제",
} as const;
