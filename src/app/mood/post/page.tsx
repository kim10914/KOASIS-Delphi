import SurveyGuard from "@/components/SurveyGuard";
import PostPrismScreen from "@/views/mood/components/PostPrismScreen";

export default function Page() {
  return (
    <SurveyGuard route="moodPost">
      <PostPrismScreen />
    </SurveyGuard>
  );
}
