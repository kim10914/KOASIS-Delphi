"use client";

import { useEffect, useState } from "react";
import Button from "@/components/Button";
import { pwaConfig, pwaInstallText } from "@/constants/pwaInstall";
import type { InAppBrowserKind } from "@/constants/pwaInstall";
import { copyText, buildExternalOpenPlan } from "@/lib/pwa/externalBrowser";

const { externalBrowser } = pwaInstallText;

const openLabels = {
  chrome: externalBrowser.openChromeLabel,
  safari: externalBrowser.openSafariLabel,
  external: externalBrowser.openExternalLabel,
} as const;

type ExternalBrowserGuideProps = {
  kind: InAppBrowserKind;
  isIosDevice: boolean;
  onClose: () => void;
};

type CopyState = "idle" | "copied" | "failed";

// 인앱 브라우저에서는 홈 화면 추가가 어려워 외부 브라우저로 넘기는 버튼과 주소 복사를 제공한다.
export default function ExternalBrowserGuide({
  kind,
  isIosDevice,
  onClose,
}: ExternalBrowserGuideProps) {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const [hasTriedOpen, setHasTriedOpen] = useState(false);
  const plan = buildExternalOpenPlan(kind, isIosDevice, window.location.href);

  useEffect(() => {
    if (copyState === "idle") {
      return;
    }
    const timerId = window.setTimeout(
      () => setCopyState("idle"),
      pwaConfig.copyFeedbackMs,
    );
    return () => window.clearTimeout(timerId);
  }, [copyState]);

  const handleOpen = () => {
    if (!plan.href) {
      return;
    }
    setHasTriedOpen(true);
    window.location.href = plan.href;
  };

  const handleCopy = async () => {
    const copied = await copyText(window.location.href);
    setCopyState(copied ? "copied" : "failed");
  };

  const feedback =
    copyState === "copied"
      ? `${externalBrowser.copiedLabel} ${externalBrowser.copyGuide}`
      : copyState === "failed"
        ? externalBrowser.copyFailedLabel
        : hasTriedOpen
          ? externalBrowser.fallbackGuide
          : plan.href
            ? null
            : externalBrowser.copyGuide;

  return (
    <>
      <p className="text-text-muted mt-3 text-base">
        {externalBrowser.description}
      </p>
      <div className="mt-6 flex flex-col gap-3">
        {plan.href ? (
          <Button onClick={handleOpen}>{openLabels[plan.label]}</Button>
        ) : null}
        <Button
          variant={plan.href ? "secondary" : "primary"}
          onClick={handleCopy}
        >
          {externalBrowser.copyLabel}
        </Button>
        <Button variant="secondary" onClick={onClose}>
          {pwaInstallText.dismissLabel}
        </Button>
      </div>
      <p
        role="status"
        aria-live="polite"
        className="text-text-muted mt-3 min-h-5 text-sm"
      >
        {feedback}
      </p>
    </>
  );
}
