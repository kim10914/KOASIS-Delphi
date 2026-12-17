import SurveyGuard from "@/components/SurveyGuard";
import InfoScreen from "@/views/info/components/InfoScreen";

export default function Page() {
  return (
    <SurveyGuard route="info">
      <InfoScreen />
    </SurveyGuard>
  );
}
