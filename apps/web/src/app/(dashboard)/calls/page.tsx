import { PhaseNoticeCard } from "@/components/layout/phase-notice-card";

export default function CallHistoryPage() {
  return (
    <PhaseNoticeCard
      title="Call History & Analytics"
      phase="Phase 6"
      summary="Completed call logs, turn-by-turn transcripts, Zod-validated AI summaries, and follow-ups."
      deliverables={[
        "Structured post-call JSON extraction (interest level, objections, requested services, callback time)",
        "Automatic lead status updates and verbal opt-out DNC propagation",
        "Recording URL playback strictly gated to consented sessions",
      ]}
    />
  );
}
