import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "../data");

async function readJson<T>(name: string): Promise<T> {
  return JSON.parse(await fs.readFile(path.join(dataDir, name), "utf8")) as T;
}

const server = new McpServer({ name: "picrm-crm-server", version: "1.0.0" });

server.tool(
  "get_customer_profile",
  "Get a verified CRM customer profile by customer ID.",
  { customerId: z.string().min(1) },
  async ({ customerId }) => {
    const customers = await readJson<any[]>("customers.json");
    const customer = customers.find((item) => item.id === customerId) ?? null;
    return { content: [{ type: "text", text: JSON.stringify(customer) }] };
  }
);

server.tool(
  "get_purchase_history",
  "Get purchase history for a CRM customer.",
  { customerId: z.string().min(1) },
  async ({ customerId }) => {
    const customers = await readJson<any[]>("customers.json");
    const purchases = customers.find((item) => item.id === customerId)?.purchases ?? [];
    return { content: [{ type: "text", text: JSON.stringify(purchases) }] };
  }
);

server.tool(
  "get_prior_tickets",
  "Get prior support tickets for a CRM customer.",
  { customerId: z.string().min(1) },
  async ({ customerId }) => {
    const customers = await readJson<any[]>("customers.json");
    const tickets = customers.find((item) => item.id === customerId)?.priorTickets ?? [];
    return { content: [{ type: "text", text: JSON.stringify(tickets) }] };
  }
);

server.tool(
  "search_faq",
  "Search the internal customer-support FAQ knowledge base.",
  { query: z.string().min(1) },
  async ({ query }) => {
    const faqs = await readJson<any[]>("faq.json");
    const q = query.toLowerCase();
    const matches = faqs.filter((faq) =>
      [faq.title, faq.answer, ...faq.keywords].some((value: string) =>
        value.toLowerCase().includes(q) || q.includes(value.toLowerCase())
      )
    );
    return { content: [{ type: "text", text: JSON.stringify(matches.slice(0, 3)) }] };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("PiCRM MCP server connected over stdio");
