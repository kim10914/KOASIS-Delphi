// 조사 시작(스플래시)부터 쌓인 history 엔트리 거리를 정확히 알기 위한 표식.
// 각 엔트리의 history.state 에 시작 기준 인덱스를 기록하고, "처음으로"에서 그만큼 history.go 로 되돌아간다.
// History API 만 사용하므로 Safari(iOS)와 Chrome 에서 같게 동작한다.
const markKey = "mindMirrorHistoryIndex";

// 현재 문서에서 마지막으로 확인한 엔트리 인덱스. 새로고침해도 history.state 에서 복원된다.
let currentIndex = 0;
// 기준(스플래시에서 시작한 엔트리, 인덱스 0)을 정했는지. 스플래시가 아닌 곳에서 시작하면 기준이 없다.
let hasBase = false;
// 다음에 생기는 엔트리가 push 로 쌓인 것인지(replace 는 같은 위치)
let pendingPush = false;
let listening = false;

function readIndex(): number | null {
  const value = (window.history.state as Record<string, unknown> | null)?.[
    markKey
  ];
  return typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : null;
}

function handlePopState() {
  const index = readIndex();
  if (index !== null) {
    currentIndex = index;
  }
  pendingPush = false;
}

/** router.push 로 새 엔트리를 쌓기 직전에 호출한다. */
export function markPush() {
  pendingPush = true;
}

/**
 * 현재 엔트리에 시작 기준 인덱스 표식을 남긴다. 화면이 마운트될 때 호출한다.
 * 기준(인덱스 0)은 스플래시에서만 만든다. 다른 화면에서 시작하면 기준이 없어 returnToStart 가 false 를 돌려준다.
 */
export function stampHistoryEntry(isStart = false) {
  if (!listening) {
    listening = true;
    window.addEventListener("popstate", handlePopState);
  }
  const existing = readIndex();
  if (existing !== null) {
    currentIndex = existing;
    hasBase = true;
    pendingPush = false;
    return;
  }
  if (!hasBase && !isStart) {
    pendingPush = false;
    return;
  }
  const index = !hasBase ? 0 : pendingPush ? currentIndex + 1 : currentIndex;
  hasBase = true;
  pendingPush = false;
  currentIndex = index;
  window.history.replaceState(
    { ...(window.history.state as object | null), [markKey]: index },
    "",
  );
}

/**
 * 시작 엔트리까지 한 번에 되돌아간다. 거리를 신뢰할 수 없으면 false 를 반환하며
 * 호출한 쪽은 replace 로 대체한다.
 */
export function returnToStart() {
  const index = readIndex();
  if (
    index === null ||
    index !== currentIndex ||
    index < 1 ||
    index >= window.history.length
  ) {
    return false;
  }
  window.history.go(-index);
  return true;
}
