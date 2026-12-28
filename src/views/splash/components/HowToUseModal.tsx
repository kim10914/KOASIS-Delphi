"use client";

import Image from "next/image";
import { useRef, useState, type TouchEvent } from "react";
import Button from "@/components/Button";
import Modal from "@/components/Modal";
import { howToUseText } from "@/constants/prism";

const swipeThresholdPx = 40;

type HowToUseModalProps = {
  open: boolean;
  onClose: () => void;
};

export default function HowToUseModal({ open, onClose }: HowToUseModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const touchStartXRef = useRef<number | null>(null);
  const totalSteps = howToUseText.steps.length;
  const step = howToUseText.steps[currentStep];
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === totalSteps - 1;

  const handleClose = () => {
    setCurrentStep(0);
    onClose();
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setCurrentStep((prev) => Math.min(totalSteps - 1, prev + 1));
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    if (startX === null) {
      return;
    }
    const endX = event.changedTouches[0]?.clientX;
    if (typeof endX !== "number") {
      return;
    }
    const deltaX = endX - startX;
    if (deltaX <= -swipeThresholdPx) {
      handleNext();
      return;
    }
    if (deltaX >= swipeThresholdPx) {
      handlePrev();
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title={howToUseText.modalTitle}>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-[15px] font-semibold text-text-strong">
          {step.title}
        </p>
        <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-semibold text-text-muted">
          {currentStep + 1} / {totalSteps}
        </span>
      </div>

      <div
        className="mt-3 overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${currentStep * 100}%)` }}
        >
          {howToUseText.steps.map((item, index) => {
            const isActive = index === currentStep;
            return (
              <div
                key={item.stepNumber}
                aria-hidden={!isActive}
                className={`w-full shrink-0 transition-opacity duration-300 ease-out motion-reduce:transition-none ${
                  isActive ? "opacity-100" : "opacity-40"
                }`}
              >
                <div className="flex h-[280px] w-full items-center justify-center overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface-muted p-2.5 sm:h-[320px]">
                  <Image
                    src={item.imageSrc}
                    alt={item.imageAlt}
                    width={item.imageWidth}
                    height={item.imageHeight}
                    className="h-full w-auto rounded-xl object-contain shadow-xs"
                  />
                </div>

                <p className="mt-3 min-h-[84px] text-left text-[14px] leading-relaxed break-keep text-text-strong">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div
        role="group"
        aria-label={howToUseText.stepNavLabel}
        className="mt-3 flex items-center justify-center gap-2"
      >
        {howToUseText.steps.map((item, index) => {
          const isActive = index === currentStep;
          return (
            <button
              key={item.stepNumber}
              type="button"
              onClick={() => setCurrentStep(index)}
              aria-label={`${item.stepNumber}${howToUseText.stepButtonSuffix}`}
              aria-current={isActive ? "step" : undefined}
              className={`h-2 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isActive ? "w-6 bg-primary" : "w-2 bg-border"
              }`}
            />
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Button
          variant="secondary"
          onClick={isFirstStep ? handleClose : handlePrev}
        >
          {isFirstStep ? howToUseText.dismissLabel : howToUseText.prevLabel}
        </Button>
        <Button onClick={isLastStep ? handleClose : handleNext}>
          {isLastStep ? howToUseText.closeLabel : howToUseText.nextLabel}
        </Button>
      </div>
    </Modal>
  );
}
