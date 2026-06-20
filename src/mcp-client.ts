import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";

let clientPromise: Promise<Client> | null = null;

async function createClient(): Promise<Client> {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.resolve("node_modules/tsx/dist/cli.mjs"), path.resolve("mcp/crm-server.ts")],
    stderr: "pipe"
  });
  const client = new Client({ name: "picrm-web-client", version: "1.0.0" });
  await client.connect(transport);
  return client;
}

export async function getMcpClient(): Promise<Client> {
  clientPromise ??= createClient();
  return clientPromise;
}

export async function callCrmTool<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const client = await getMcpClient();
  const result = await client.callTool({ name, arguments: args });
  const content = (result.content ?? []) as Array<{ type: string; text?: string }>;
  const text = content
    .filter((item: any) => item.type === "text")
    .map((item: any) => item.text)
    .join("\n");
  if (!text) throw new Error(`MCP tool ${name} returned no text`);
  return JSON.parse(text) as T;
}

export async function listCrmTools(): Promise<string[]> {
  const client = await getMcpClient();
  const result = await client.listTools();
  return result.tools.map((tool) => tool.name);
}
