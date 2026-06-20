import { callCrmTool, listCrmTools } from "../src/mcp-client.js";

console.log("TOOLS", await listCrmTools());
console.log("CUSTOMER", await callCrmTool("get_customer_profile", { customerId: "CUST-1001" }));
console.log("FAQ", await callCrmTool("search_faq", { query: "충전" }));
process.exit(0);
