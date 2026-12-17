import { stepIndicatorText } from "@/constants/ui";

type StepIndicatorProps = {
  currentStep: number;
  totalSteps?: number;
};

export default function StepIndicator({
  currentStep,
  totalSteps = stepIndicatorText.defaultTotalSteps,
}: StepIndicatorProps) {
  const steps = Array.from({ length: totalSteps }, (_, index) => index + 1);
  return (
    <ol className="flex items-center" aria-label={stepIndicatorText.label}>
      {steps.map((step) => {
        const isCurrent = step === currentStep;
        const isCompleted = step < currentStep;
        return (
          <li
            key={step}
            aria-current={isCurrent ? "step" : undefined}
            className="flex items-center"
          >
            {step > 1 ? (
              <span className="mx-1.5 h-px w-5 bg-border" aria-hidden="true" />
            ) : null}
            <span
              aria-hidden="true"
              className={`flex size-8.5 items-center justify-center rounded-full border text-sm font-semibold ${
                isCurrent ? "animate-step-in motion-reduce:animate-none" : ""
              } ${
                isCurrent
                  ? "border-text-strong bg-text-strong text-white"
                  : isCompleted
                    ? "border-text-strong bg-surface text-text-strong"
                    : "border-border bg-surface text-text-muted"
              }`}
            >
              {isCompleted ? (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              ) : (
                step
              )}
            </span>
            <span className="sr-only">
              {isCompleted
                ? stepIndicatorText.completedStepLabel(step, totalSteps)
                : stepIndicatorText.stepLabel(step, totalSteps)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
