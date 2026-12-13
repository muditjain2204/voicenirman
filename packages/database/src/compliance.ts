import type { ConsentStatus } from "@nirman/shared";

export interface DialEligibilityInput {
  optedOut: boolean;
  inDoNotCallList: boolean;
  consentStatus: ConsentStatus | null;
  liveTelephonyEnabled: boolean;
  isSimulationMode: boolean;
}

export interface DialEligibilityResult {
  allowed: boolean;
  reasons: string[];
}

/**
 * Pure compliance guard enforced before any outbound call or simulation.
 * Opted-out / DNC leads are NEVER allowed for live PSTN dialing.
 * Live PSTN calls additionally require verified consent and ENABLE_LIVE_TELEPHONY=true.
 */
export function evaluateDialEligibility(input: DialEligibilityInput): DialEligibilityResult {
  const reasons: string[] = [];

  if (input.optedOut) {
    reasons.push("Lead has opted out of further calls.");
  }

  if (input.inDoNotCallList) {
    reasons.push("Phone number is on the Do-Not-Call suppression list.");
  }

  if (!input.isSimulationMode) {
    if (input.consentStatus !== "verified") {
      reasons.push("Verified calling consent is required before initiating a live phone call.");
    }
    if (!input.liveTelephonyEnabled) {
      reasons.push(
        "Live telephony is disabled (ENABLE_LIVE_TELEPHONY=false) or Exotel credentials are not configured."
      );
    }
  }

  return {
    allowed: reasons.length === 0,
    reasons,
  };
}
