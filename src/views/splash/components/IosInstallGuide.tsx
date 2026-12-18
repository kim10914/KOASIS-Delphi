import { pwaInstallText } from "@/constants/pwaInstall";

const { iosGuide } = pwaInstallText;

function ShareIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 15V3" />
      <path d="m8 7 4-4 4 4" />
      <path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1" />
    </svg>
  );
}

function PlusSquareIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

// 하단/상단 주소창 배치에서 공유 버튼이 있는 위치를 작은 화면 그림으로 보여 준다.
function BrowserBarDiagram({
  label,
  position,
}: {
  label: string;
  position: "bottom" | "top";
}) {
  const isBottom = position === "bottom";
  return (
    <div className="flex flex-1 flex-col items-center gap-1.5">
      <div className="border-border bg-surface-muted relative flex h-28 w-full max-w-[120px] flex-col overflow-hidden rounded-xl border">
        {isBottom ? <div className="flex-1" /> : null}
        <div className="flex items-center justify-center gap-1 bg-surface px-1.5 py-1.5">
          <span className="bg-surface-muted h-4 flex-1 rounded-full" />
          {!isBottom ? (
            <ShareIcon className="text-primary ring-primary size-5 shrink-0 rounded-md p-0.5 ring-2" />
          ) : null}
        </div>
        {isBottom ? (
          <div className="flex items-center justify-around bg-surface px-2 pb-2">
            <span className="bg-border size-3 rounded-sm" />
            <span className="bg-border size-3 rounded-sm" />
            <ShareIcon className="text-primary ring-primary size-5 rounded-md p-0.5 ring-2" />
            <span className="bg-border size-3 rounded-sm" />
          </div>
        ) : (
          <div className="flex-1" />
        )}
      </div>
      <p className="text-center text-xs">{label}</p>
      <p className="text-text-muted text-center text-xs">
        {iosGuide.shareButtonLabel}
      </p>
    </div>
  );
}

// iOS Safari 는 공유 메뉴의 "홈 화면에 추가"로만 설치할 수 있어 위치를 그림으로 안내한다.
export default function IosInstallGuide() {
  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="flex gap-3">
        <BrowserBarDiagram label={iosGuide.bottomBarLabel} position="bottom" />
        <BrowserBarDiagram label={iosGuide.topBarLabel} position="top" />
      </div>
      <ol className="flex flex-col gap-3">
        <li className="flex items-center gap-3">
          <span className="bg-primary flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white">
            1
          </span>
          <span className="flex flex-1 items-center gap-2 text-base">
            {pwaInstallText.iosSteps[0]}
            <ShareIcon className="text-primary size-6 shrink-0" />
          </span>
        </li>
        <li className="flex items-center gap-3">
          <span className="bg-primary flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white">
            2
          </span>
          <span className="flex flex-1 flex-col gap-2 text-base">
            {pwaInstallText.iosSteps[1]}
            <span className="border-border bg-surface-muted flex items-center justify-between rounded-xl border px-3 py-2 text-sm">
              {iosGuide.addToHomeLabel}
              <PlusSquareIcon className="size-5" />
            </span>
          </span>
        </li>
        <li className="flex items-center gap-3">
          <span className="bg-primary flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white">
            3
          </span>
          <span className="flex flex-1 items-center justify-between gap-2 text-base">
            {pwaInstallText.iosSteps[2]}
            <span className="text-primary shrink-0 text-sm font-semibold">
              {iosGuide.addLabel}
            </span>
          </span>
        </li>
      </ol>
      <p className="text-text-muted text-sm">{iosGuide.missingShareHint}</p>
    </div>
  );
}
