import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { callCrmTool } from "../../src/mcp-client.js";

export default function (pi: ExtensionAPI) {
  for (const spec of [
    ["get_customer_profile", "Get verified CRM customer profile"],
    ["get_purchase_history", "Get customer purchase history"],
    ["get_prior_tickets", "Get customer prior support tickets"]
  ] as const) {
    pi.registerTool({
      name: spec[0], label: spec[0], description: `${spec[1]} through the CRM MCP server.`,
      parameters: Type.Object({ customerId: Type.String() }),
      async execute(_id, params) {
        const result = await callCrmTool(spec[0], { customerId: params.customerId });
        return { content:[{type:"text",text:JSON.stringify(result)}], details:{source:"CRM MCP Server"} };
      }
    });
  }
  pi.registerTool({
    name:"search_faq", label:"Search CRM FAQ", description:"Search internal FAQ through the CRM MCP server.",
    parameters:Type.Object({query:Type.String()}),
    async execute(_id, params) {
      const result = await callCrmTool("search_faq", {query:params.query});
      return {content:[{type:"text",text:JSON.stringify(result)}],details:{source:"CRM MCP Server"}};
    }
  });
}
