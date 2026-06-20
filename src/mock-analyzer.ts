import type { AnalyzeTicketRequest, CustomerRecord, TicketAnalysis, TicketCategory } from "./types.js";
import { calculateUrgency } from "./urgency-engine.js";

const categoryRules: Array<[TicketCategory, RegExp]> = [
  ["refund", /(환불|退款|refund|chargeback)/i],
  ["delivery", /(배송|택배|物流|快递|delivery|shipping)/i],
  ["product_defect", /(고장|불량|충전|작동하지|故障|无法充电|坏了|defect|broken|not charging)/i],
  ["account", /(로그인|비밀번호|账号|密码|login|password)/i],
  ["usage_question", /(사용법|怎么用|how to use|사용 방법)/i],
  ["complaint", /(불만|投诉|complaint|실망|화가)/i]
];

const classify = (text: string): TicketCategory =>
  categoryRules.find(([, rule]) => rule.test(text))?.[0] ?? "other";

function detectLanguage(input: AnalyzeTicketRequest): "ko" | "zh" | "en" {
  if (input.language) return input.language;
  if (/\p{Script=Han}/u.test(input.ticketText)) return "zh";
  if (/\p{Script=Hangul}/u.test(input.ticketText)) return "ko";
  return "en";
}

function buildReply(language: "ko" | "zh" | "en", name: string, repeated: number, critical: boolean): string {
  if (language === "zh") {
    return `您好，${name}。很抱歉给您带来不便。${critical ? "请立即停止使用该产品，并将其远离热源及易燃物。" : ""}${repeated ? "我们已确认您此前就同一问题进行过咨询，将优先交由专员处理。" : "我们已将问题提交给相关团队核查。"}工作人员会尽快向您说明后续处理步骤。`;
  }
  if (language === "en") {
    return `Hello ${name}, we are sorry for the inconvenience. ${critical ? "Please stop using the product immediately and keep it away from heat and flammable materials. " : ""}${repeated ? "We confirmed your previous contacts about the same issue and will prioritize this case. " : "We have forwarded the issue to the relevant team. "}A specialist will contact you with the next steps.`;
  }
  return `안녕하세요, ${name}님. 이용에 불편을 드려 죄송합니다. ${critical ? "제품 사용을 즉시 중단하고 열원 및 인화성 물질과 떨어진 곳에 보관해 주세요. " : ""}${repeated ? "동일 문제의 이전 문의 기록을 확인하여 우선 처리하겠습니다. " : "관련 부서에 확인을 요청했습니다. "}담당자가 확인 후 가능한 조치와 다음 단계를 신속히 안내드리겠습니다.`;
}

export function analyzeWithRules(
  input: AnalyzeTicketRequest,
  customer: CustomerRecord | null,
  faqMatches: TicketAnalysis["faqMatches"]
): TicketAnalysis {
  const text = input.ticketText.trim();
  const category = classify(text);
  const riskFlags: string[] = [];
  const evidence: string[] = [];
  const unresolved = customer?.priorTickets.filter((ticket) => ticket.status === "open").length ?? 0;
  const hasSafetyRisk = /(폭발|화재|과열|누액|다쳤|위험|爆炸|起火|过热|漏液|受伤|danger|fire|overheat|leak|injury)/i.test(text);
  const hasRefundRisk = /(환불|退款|refund|chargeback)/i.test(text);
  const repeatClaim = /(두 번|세 번|여러 번|2次|两次|多次|again|multiple times)/i.test(text);
  const sentiment: TicketAnalysis["sentiment"] = /(최악|화가|법적|投诉|垃圾|angry|unacceptable|legal)/i.test(text)
    ? "very_negative"
    : /(불편|실망|안 돼|안 됐|못|坏|无法|problem|issue|지연)/i.test(text)
      ? "negative"
      : "neutral";

  if (unresolved) { riskFlags.push("repeated_unresolved_contact"); evidence.push(`미해결 과거 문의 ${unresolved}건`); }
  if (customer?.tier === "vip") evidence.push("CRM 확인: VIP 고객");
  else if (customer?.tier === "gold") evidence.push("CRM 확인: Gold 고객");
  if (hasSafetyRisk) { riskFlags.push("safety_risk"); evidence.push("문의에서 안전 위험 신호 탐지"); }
  if (hasRefundRisk) { riskFlags.push("refund_risk"); evidence.push("환불 또는 결제 분쟁 신호 탐지"); }
  if (repeatClaim) { riskFlags.push("repeat_contact_claim"); evidence.push("고객이 반복 문의 사실을 명시"); }
  if (sentiment === "very_negative") evidence.push("강한 부정 감정 탐지");
  else if (sentiment === "negative") evidence.push("부정 감정 탐지");

  const urgency = calculateUrgency({
    customerTier: customer?.tier ?? "standard",
    unresolvedTicketCount: unresolved,
    sentiment,
    hasSafetyRisk,
    hasRefundRisk,
    customerClaimsRepeatContact: repeatClaim
  });

  const teamMap: Record<TicketCategory, string> = {
    product_defect: "Technical Support / After-sales",
    delivery: "Logistics",
    refund: "Billing & Refund",
    account: "Account Support",
    usage_question: "General Support",
    complaint: "Customer Experience",
    other: "General Support"
  };
  const language = detectLanguage(input);
  const name = customer?.name ?? (language === "zh" ? "顾客" : language === "en" ? "Customer" : "고객");

  return {
    summary: text.length > 90 ? `${text.slice(0, 87)}...` : text,
    category,
    sentiment,
    urgencyScore: urgency.score,
    priority: urgency.priority,
    recommendedTeam: teamMap[category],
    riskFlags,
    evidence,
    suggestedAction: urgency.priority === "critical"
      ? "즉시 상담원에게 에스컬레이션하고 제품 사용 중지 및 안전 지침 안내"
      : urgency.priority === "high"
        ? "우선 처리 큐에 배정하고 2시간 이내 1차 회신"
        : "담당 부서의 일반 처리 큐에 배정하고 표준 SLA 내 회신",
    replyDraft: buildReply(language, name, unresolved, urgency.priority === "critical"),
    customer,
    faqMatches,
    agentSteps: [
      "customer-ticket-analysis Skill의 표준 절차 적용",
      "CRM MCP Server에서 고객 프로필 조회",
      "CRM MCP Server에서 구매 및 과거 문의 이력 조회",
      "문의 유형·감정·위험 신호 분석",
      "Extension과 동일한 urgency engine으로 점수 산출",
      "담당 부서·처리 액션·고객 답변 초안 생성"
    ],
    mcpEvidence: {
      server: "picrm-crm-server",
      transport: "stdio",
      toolsCalled: ["get_customer_profile", "get_purchase_history", "get_prior_tickets", "search_faq"],
      customerId: input.customerId,
      customerName: customer?.name ?? null,
      customerTier: customer?.tier ?? null,
      purchases: customer?.purchases ?? [],
      priorTickets: customer?.priorTickets ?? [],
      unresolvedTicketCount: unresolved,
      faqMatchCount: faqMatches.length
    },
    auditTrail: [
      { component: "Web UI", status: "completed", detail: "고객 문의 입력 및 구조화 결과 시각화" },
      { component: "Skill", status: "completed", detail: "customer-ticket-analysis workflow와 품질 기준 적용" },
      { component: "MCP", status: "completed", detail: "독립 stdio MCP server의 4개 CRM tool 실제 호출" },
      { component: "Extension", status: "completed", detail: `calculate_ticket_urgency와 공용 계산 엔진 사용 (${urgency.reasons.join(", ")})` },
      { component: "Pi", status: "simulated", detail: "Demo mode: API 비용 없이 Pi와 동일한 구조화 workflow 실행" }
    ],
    mode: "mock"
  };
}
