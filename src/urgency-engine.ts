export interface UrgencyInput {
  customerTier: "standard" | "gold" | "vip";
  unresolvedTicketCount: number;
  sentiment: "positive" | "neutral" | "negative" | "very_negative";
  hasSafetyRisk: boolean;
  hasRefundRisk: boolean;
  customerClaimsRepeatContact: boolean;
}

export interface UrgencyResult {
  score: number;
  priority: "low" | "medium" | "high" | "critical";
  reasons: string[];
}

export function calculateUrgency(params: UrgencyInput): UrgencyResult {
  let score = 20;
  const reasons: string[] = ["base:+20"];

  const unresolvedPoints = Math.min(Math.max(params.unresolvedTicketCount, 0) * 12, 24);
  score += unresolvedPoints;
  if (unresolvedPoints) reasons.push(`unresolved_history:+${unresolvedPoints}`);

  if (params.customerTier === "vip") {
    score += 12;
    reasons.push("vip:+12");
  } else if (params.customerTier === "gold") {
    score += 6;
    reasons.push("gold:+6");
  }

  if (params.sentiment === "very_negative") {
    score += 12;
    reasons.push("very_negative:+12");
  } else if (params.sentiment === "negative") {
    score += 6;
    reasons.push("negative:+6");
  }

  if (params.hasSafetyRisk) {
    score += 40;
    reasons.push("safety_risk:+40");
  }
  if (params.hasRefundRisk) {
    score += 15;
    reasons.push("refund_risk:+15");
  }
  if (params.customerClaimsRepeatContact) {
    score += 15;
    reasons.push("repeat_contact:+15");
  }

  score = Math.max(0, Math.min(100, score));
  const priority = score >= 90 ? "critical" : score >= 70 ? "high" : score >= 40 ? "medium" : "low";
  return { score, priority, reasons };
}
