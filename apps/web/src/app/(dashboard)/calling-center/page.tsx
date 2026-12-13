import { PhaseNoticeCard } from "@/components/layout/phase-notice-card";

export default function CallingCenterPage() {
  return (
    <PhaseNoticeCard
      title="Calling Center"
      phase="Phase 3 & Phase 5"
      summary="Browser-based Hindi/Hinglish voice testing (Phase 3) and manually approved Exotel calling (Phase 5)."
      deliverables={[
        "Browser AudioWorklet tester (16kHz PCM in / 24kHz PCM out) clearly labeled as Browser Simulation",
        "Manual single-call approval gate verifying consent_status = verified and DNC clearance",
        "Live call status, duration timer, live transcript stream, and Stop/Cancel controls",
      ]}
    />
  );
}
