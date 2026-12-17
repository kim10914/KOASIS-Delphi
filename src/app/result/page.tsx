import SurveyGuard from "@/components/SurveyGuard";
import ResultScreen from "@/views/result/components/ResultScreen";

export default function Page() {
  return (
    <SurveyGuard route="result">
      <ResultScreen />
    </SurveyGuard>
  );
}
