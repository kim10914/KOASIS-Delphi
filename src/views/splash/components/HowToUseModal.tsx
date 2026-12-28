"use client";

import Button from "@/components/Button";
import Modal from "@/components/Modal";
import { howToUseText } from "@/constants/prism";

type HowToUseModalProps = {
  open: boolean;
  onClose: () => void;
};

export default function HowToUseModal({ open, onClose }: HowToUseModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={howToUseText.modalTitle}>
      <ol className="flex flex-col gap-3 text-left text-[15px] leading-relaxed break-keep text-text-strong">
        {howToUseText.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <div className="mt-6">
        <Button onClick={onClose}>{howToUseText.closeLabel}</Button>
      </div>
    </Modal>
  );
}
