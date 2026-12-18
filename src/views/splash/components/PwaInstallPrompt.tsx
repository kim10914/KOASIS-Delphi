"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/Button";
import Modal from "@/components/Modal";
import { pwaInstallText } from "@/constants/pwaInstall";
import type { InAppBrowserKind } from "@/constants/pwaInstall";
import ExternalBrowserGuide from "./ExternalBrowserGuide";
import IosInstallGuide from "./IosInstallGuide";

type PwaInstallPromptProps = {
  open: boolean;
  isIosDevice: boolean;
  inAppBrowser: InAppBrowserKind | null;
  onInstall: (shouldContinue?: () => boolean) => Promise<boolean>;
  onClose: () => void;
};

export default function PwaInstallPrompt({
  open,
  isIosDevice,
  inAppBrowser,
  onInstall,
  onClose,
}: PwaInstallPromptProps) {
  const [showGuide, setShowGuide] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const handleInstall = async () => {
    if (isIosDevice) {
      setShowGuide(true);
      return;
    }
    // Android Chrome 은 신호가 늦게 올 수 있어 짧게 기다린 뒤 없으면 글 안내로 넘어간다.
    setIsPreparing(true);
    try {
      const prompted = await onInstall(() => openRef.current);
      if (!openRef.current) {
        return;
      }
      if (prompted) {
        onClose();
        return;
      }
      setShowGuide(true);
    } finally {
      setIsPreparing(false);
    }
  };

  if (inAppBrowser) {
    return (
      <Modal
        open={open}
        title={pwaInstallText.externalBrowser.title}
        onClose={onClose}
      >
        <ExternalBrowserGuide
          kind={inAppBrowser}
          isIosDevice={isIosDevice}
          onClose={onClose}
        />
      </Modal>
    );
  }

  return (
    <Modal open={open} title={pwaInstallText.title} onClose={onClose}>
      {showGuide ? (
        <>
          <p className="text-text-muted mt-3 text-base">
            {pwaInstallText.guideTitle}
          </p>
          {isIosDevice ? (
            <IosInstallGuide />
          ) : (
            <ol className="mt-4 flex list-decimal flex-col gap-2 pl-5 text-base">
              {pwaInstallText.fallbackSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
          <Button className="mt-6" onClick={onClose}>
            {pwaInstallText.confirmLabel}
          </Button>
        </>
      ) : (
        <>
          <p className="text-text-muted mt-3 text-base">
            {pwaInstallText.description}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button loading={isPreparing} onClick={handleInstall}>
              {isPreparing
                ? pwaInstallText.installPreparingLabel
                : pwaInstallText.installLabel}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              {pwaInstallText.dismissLabel}
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}
