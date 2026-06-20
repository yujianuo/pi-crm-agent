import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeWithRules } from "./mock-analyzer.js";
import { analyzeWithPi } from "./pi-agent.js";
import { callCrmTool, listCrmTools } from "./mcp-client.js";
import type { AnalyzeTicketRequest, CustomerRecord } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT ?? 3000);
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "../public")));

app.get("/api/health", async (_req, res) => {
  try {
    const demoMode = String(process.env.USE_MOCK_AGENT ?? "false").toLowerCase() === "true";
    const provider = process.env.PI_PROVIDER ?? "openai";
    const apiKeyName = provider === "openai" ? "OPENAI_API_KEY" : provider === "google" ? "GOOGLE_API_KEY" : "ANTHROPIC_API_KEY";
    res.json({
      ok: true,
      service: "PiCRM Agent",
      runtimeMode: demoMode ? "demo" : "pi",
      provider,
      model: process.env.PI_MODEL ?? "gpt-4.1-mini",
      apiKeyConfigured: Boolean(process.env[apiKeyName]),
      mcpTools: await listCrmTools()
    });
  }
  catch (error) { res.status(503).json({ ok:false, error: error instanceof Error ? error.message : "MCP unavailable" }); }
});

app.get("/api/customers", async (_req, res) => {
  const ids = ["CUST-1001","CUST-1002","CUST-1003"];
  const customers = await Promise.all(ids.map((customerId) => callCrmTool<CustomerRecord | null>("get_customer_profile", { customerId })));
  res.json(customers.filter(Boolean));
});

app.post("/api/analyze", async (req, res) => {
  try {
    const input = req.body as AnalyzeTicketRequest;
    if (!input.customerId || !input.ticketText?.trim()) return res.status(400).json({ error:"customerId and ticketText are required" });
    const [customer, purchases, priorTickets, faqMatches] = await Promise.all([
      callCrmTool<CustomerRecord | null>("get_customer_profile", { customerId: input.customerId }),
      callCrmTool<any[]>("get_purchase_history", { customerId: input.customerId }),
      callCrmTool<any[]>("get_prior_tickets", { customerId: input.customerId }),
      callCrmTool<any[]>("search_faq", { query: input.ticketText })
    ]);
    if (customer) { customer.purchases = purchases; customer.priorTickets = priorTickets; }
    // Real Pi is the default. Demo mode is allowed only when explicitly enabled.
    const useMock = String(process.env.USE_MOCK_AGENT ?? "false").toLowerCase() === "true";
    const result = useMock
      ? analyzeWithRules(input, customer, faqMatches)
      : await analyzeWithPi(input, customer, faqMatches);

    const mcpEvidence = {
      server: "picrm-crm-server",
      transport: "stdio" as const,
      toolsCalled: [
        "get_customer_profile",
        "get_purchase_history",
        "get_prior_tickets",
        "search_faq"
      ],
      customerId: input.customerId,
      customerName: customer?.name ?? null,
      customerTier: customer?.tier ?? null,
      purchases,
      priorTickets,
      unresolvedTicketCount: priorTickets.filter((ticket) => ticket.status === "open").length,
      faqMatchCount: faqMatches.length
    };

    res.json({ ...result, mcpEvidence });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Unknown server error" });
  }
});
app.listen(port, () => {
  const demoMode = String(process.env.USE_MOCK_AGENT ?? "false").toLowerCase() === "true";
  const provider = process.env.PI_PROVIDER ?? "openai";
  const model = process.env.PI_MODEL ?? "gpt-4.1-mini";
  console.log(`PiCRM Agent: http://localhost:${port} | mode=${demoMode ? "Demo" : "Pi"} | model=${provider}/${model}`);
  if (demoMode) console.warn("WARNING: Demo mode is enabled. Set USE_MOCK_AGENT=false for real Pi execution.");
});
