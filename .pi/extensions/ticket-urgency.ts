import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { calculateUrgency } from "../../src/urgency-engine.js";

export default function (pi: ExtensionAPI) {
  pi.registerTool({
    name: "calculate_ticket_urgency",
    label: "Calculate Ticket Urgency",
    description: "Calculates an auditable 0-100 urgency score from CRM history and ticket risk signals.",
    promptSnippet: "Calculate final customer-ticket urgency using CRM tier, unresolved contacts, sentiment, refund, and safety risk.",
    parameters: Type.Object({
      customerTier: Type.Union([Type.Literal("standard"), Type.Literal("gold"), Type.Literal("vip")]),
      unresolvedTicketCount: Type.Integer({ minimum: 0 }),
      sentiment: Type.Union([Type.Literal("positive"), Type.Literal("neutral"), Type.Literal("negative"), Type.Literal("very_negative")]),
      hasSafetyRisk: Type.Boolean(),
      hasRefundRisk: Type.Boolean(),
      customerClaimsRepeatContact: Type.Boolean()
    }),
    async execute(_toolCallId, params) {
      const result = calculateUrgency(params);
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
        details: result
      };
    }
  });
}
