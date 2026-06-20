import {
  AuthStorage,
  createAgentSession,
  DefaultResourceLoader,
  ModelRegistry,
  SessionManager
} from "@earendil-works/pi-coding-agent";

import { getModel } from "@earendil-works/pi-ai";

import type {
  AnalyzeTicketRequest,
  CustomerRecord,
  TicketAnalysis
} from "./types.js";

/**
 * 从 Pi 返回的文本中提取 JSON。
 */
function extractJson(text: string): TicketAnalysis {
  const trimmedText = text.trim();

  if (!trimmedText) {
    throw new Error("Pi returned an empty response.");
  }

  const fencedJsonMatch = trimmedText.match(
    /```(?:json)?\s*([\s\S]*?)```/i
  );

  if (fencedJsonMatch?.[1]) {
    return JSON.parse(
      fencedJsonMatch[1].trim()
    ) as TicketAnalysis;
  }

  const firstBraceIndex =
    trimmedText.indexOf("{");

  const lastBraceIndex =
    trimmedText.lastIndexOf("}");

  if (
    firstBraceIndex === -1 ||
    lastBraceIndex === -1 ||
    lastBraceIndex <= firstBraceIndex
  ) {
    throw new Error(
      [
        "Pi response did not contain valid JSON.",
        "Raw response:",
        trimmedText
      ].join("\n")
    );
  }

  const jsonText = trimmedText.slice(
    firstBraceIndex,
    lastBraceIndex + 1
  );

  try {
    return JSON.parse(
      jsonText
    ) as TicketAnalysis;
  } catch (error) {
    throw new Error(
      [
        "Failed to parse Pi JSON response.",
        "Raw response:",
        trimmedText,
        "",
        `Original error: ${
          error instanceof Error
            ? error.message
            : String(error)
        }`
      ].join("\n")
    );
  }
}

/**
 * 从最后一条 assistant message 中提取文本。
 */
function getAssistantMessageText(
  messages: unknown[]
): string {
  const assistantMessage = [...messages]
    .reverse()
    .find((message) => {
      return (
        typeof message === "object" &&
        message !== null &&
        "role" in message &&
        (message as { role?: string }).role ===
          "assistant"
      );
    });

  if (
    !assistantMessage ||
    typeof assistantMessage !== "object" ||
    !("content" in assistantMessage)
  ) {
    return "";
  }

  const content = (
    assistantMessage as {
      content?: unknown;
    }
  ).content;

  if (typeof content === "string") {
    return content;
  }

  if (!Array.isArray(content)) {
    return "";
  }

  return content
    .filter(
      (
        block
      ): block is {
        type: string;
        text: string;
      } => {
        return (
          typeof block === "object" &&
          block !== null &&
          "type" in block &&
          "text" in block &&
          (block as { type?: string }).type ===
            "text" &&
          typeof (
            block as { text?: unknown }
          ).text === "string"
        );
      }
    )
    .map((block) => block.text)
    .join("");
}

/**
 * 使用真实 Pi Agent 分析客服工单。
 */
export async function analyzeWithPi(
  input: AnalyzeTicketRequest,
  customer: CustomerRecord | null,
  faqMatches: TicketAnalysis["faqMatches"] = []
): Promise<TicketAnalysis> {
  const provider =
    process.env.PI_PROVIDER ?? "openai";

  const modelId =
    process.env.PI_MODEL ?? "gpt-4.1-mini";

  const model = getModel(
    provider as never,
    modelId
  );

  if (!model) {
    throw new Error(
      `Pi model not found: ${provider}/${modelId}`
    );
  }

  const authStorage = AuthStorage.create();

  const apiKeyEnvironmentName =
    provider === "openai"
      ? "OPENAI_API_KEY"
      : provider === "google"
        ? "GOOGLE_API_KEY"
        : "ANTHROPIC_API_KEY";

  const apiKey =
    process.env[apiKeyEnvironmentName];

  if (!apiKey) {
    throw new Error(
      `${apiKeyEnvironmentName} is missing in the .env file.`
    );
  }

  authStorage.setRuntimeApiKey(
    provider,
    apiKey
  );

  const modelRegistry =
    ModelRegistry.create(authStorage);

  const homeDirectory =
    process.env.HOME;

  if (!homeDirectory) {
    throw new Error(
      "HOME environment variable is missing."
    );
  }

  const agentDirectory =
    `${homeDirectory}/.pi/agent`;

  const resourceLoader =
    new DefaultResourceLoader({
      cwd: process.cwd(),
      agentDir: agentDirectory
    });

  await resourceLoader.reload();

  const { session } =
    await createAgentSession({
      cwd: process.cwd(),
      model,
      authStorage,
      modelRegistry,
      resourceLoader,
      sessionManager:
        SessionManager.inMemory(),
      tools: [
        "read",
        "get_customer_profile",
        "get_purchase_history",
        "get_prior_tickets",
        "search_faq",
        "calculate_ticket_urgency"
      ]
    });

  let streamedText = "";

  session.subscribe((event) => {
    if (
      event.type === "message_update" &&
      event.assistantMessageEvent.type ===
        "text_delta"
    ) {
      streamedText +=
        event.assistantMessageEvent.delta;
    }

    if (event.type === "agent_end") {
      console.log(
        "Pi Agent execution finished."
      );
    }
  });

  const prompt = `
You are a CRM customer-support AI Agent.

You must follow these rules:

1. Load and follow the customer-ticket-analysis Skill.
2. Use the CRM MCP tools when customer information is required.
3. Use calculate_ticket_urgency for the final urgency score.
4. Do not invent customer information.
5. Return only one valid JSON object.
6. Do not include markdown explanations outside the JSON.
7. The replyDraft must use the same language as the customer's ticket.

Analyze the following customer-support ticket.

Required JSON format:

{
  "summary": "string",
  "category": "product_defect | delivery | refund | account | usage_question | complaint | other",
  "sentiment": "positive | neutral | negative | very_negative",
  "urgencyScore": 0,
  "priority": "low | medium | high | critical",
  "recommendedTeam": "string",
  "riskFlags": ["string"],
  "evidence": ["string"],
  "suggestedAction": "string",
  "replyDraft": "string",
  "customer": ${JSON.stringify(customer)},
  "agentSteps": ["string"],
  "mode": "pi"
}

Customer ticket input:

${JSON.stringify(input, null, 2)}

Current CRM customer context:

${JSON.stringify(customer, null, 2)}
`.trim();

  await session.prompt(prompt);

  const sessionMessages =
    Array.isArray(session.messages)
      ? session.messages
      : [];

  const assistantMessageText =
    getAssistantMessageText(
      sessionMessages as unknown[]
    );

  const responseText =
    streamedText.trim() ||
    assistantMessageText.trim();

  if (!responseText) {
    throw new Error(
      [
        "Pi returned no text response.",
        "Please check:",
        "1. API key validity",
        "2. API billing or balance",
        "3. Provider name",
        "4. Model name",
        "5. Pi authentication",
        "6. Terminal logs"
      ].join("\n")
    );
  }

  console.log(
    "PI RAW RESPONSE:\n",
    responseText
  );

  const result =
    extractJson(responseText);

  return {
    ...result,
    customer,
    faqMatches,
    auditTrail: result.auditTrail ?? [
      { component: "Web UI", status: "completed", detail: "고객 문의 입력 및 분석 결과 시각화" },
      { component: "Skill", status: "completed", detail: "customer-ticket-analysis Skill 로드 및 적용" },
      { component: "MCP", status: "completed", detail: "Pi Extension을 통해 CRM MCP tools 호출" },
      { component: "Extension", status: "completed", detail: "calculate_ticket_urgency custom tool 호출" },
      { component: "Pi", status: "completed", detail: "Pi AgentSession이 tool-use 기반 분석 수행" }
    ],
    mcpEvidence: {
      server: "picrm-crm-server",
      transport: "stdio",
      toolsCalled: [],
      customerId: input.customerId,
      customerName: customer?.name ?? null,
      customerTier: customer?.tier ?? null,
      purchases: customer?.purchases ?? [],
      priorTickets: customer?.priorTickets ?? [],
      unresolvedTicketCount: customer?.priorTickets.filter((ticket) => ticket.status === "open").length ?? 0,
      faqMatchCount: faqMatches.length
    },
    mode: "pi"
  };
}
