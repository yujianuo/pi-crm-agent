export type TicketCategory =
  | "product_defect" | "delivery" | "refund" | "account"
  | "usage_question" | "complaint" | "other";

export interface AnalyzeTicketRequest {
  customerId: string;
  ticketText: string;
  product?: string;
  language?: "ko" | "zh" | "en";
}

export interface CustomerRecord {
  id: string;
  name: string;
  tier: "standard" | "gold" | "vip";
  purchases: Array<{ product: string; purchasedAt: string; amount: number }>;
  priorTickets: Array<{ category: string; status: "resolved" | "open"; createdAt: string }>;
}

export interface AuditEvent {
  component: "Web UI" | "Pi" | "Skill" | "MCP" | "Extension";
  status: "completed" | "simulated";
  detail: string;
}

export interface McpEvidence {
  server: string;
  transport: "stdio";
  toolsCalled: string[];
  customerId: string;
  customerName: string | null;
  customerTier: string | null;
  purchases: CustomerRecord["purchases"];
  priorTickets: CustomerRecord["priorTickets"];
  unresolvedTicketCount: number;
  faqMatchCount: number;
}

export interface TicketAnalysis {
  summary: string;
  category: TicketCategory;
  sentiment: "positive" | "neutral" | "negative" | "very_negative";
  urgencyScore: number;
  priority: "low" | "medium" | "high" | "critical";
  recommendedTeam: string;
  riskFlags: string[];
  evidence: string[];
  suggestedAction: string;
  replyDraft: string;
  customer: CustomerRecord | null;
  faqMatches: Array<{ id: string; title: string; answer: string }>;
  agentSteps: string[];
  auditTrail: AuditEvent[];
  mcpEvidence: McpEvidence;
  mode: "pi" | "mock";
}
