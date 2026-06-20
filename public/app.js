async function loadRuntimeStatus() {
  const status = document.querySelector("#runtime-status");
  try {
    const health = await fetch("/api/health").then((r) => r.json());
    const isPi = health.runtimeMode === "pi";
    const keyState = health.apiKeyConfigured ? "API KEY OK" : "API KEY 필요";
    status.textContent = `● ${isPi ? "Real Pi" : "Demo"} · ${health.provider}/${health.model} · ${keyState}`;
    document.querySelector("#mode").textContent = isPi ? "PI" : "DEMO";
    if (isPi && !health.apiKeyConfigured) {
      errorText.textContent = "실제 Pi 모드이지만 API Key가 설정되지 않았습니다. .env 파일을 확인하세요.";
    }
  } catch (error) {
    status.textContent = "● Runtime 연결 실패";
  }
}

const customerSelect = document.querySelector("#customer");
const analyzeButton = document.querySelector("#analyze");
const errorText = document.querySelector("#error");

async function loadCustomers() {
  const customers = await fetch("/api/customers").then((r) => r.json());
  customerSelect.innerHTML = customers
    .map((c) => `<option value="${c.id}">${c.id} · ${c.name} · ${c.tier.toUpperCase()}</option>`)
    .join("");
}

function fillList(id, items) {
  document.querySelector(id).innerHTML = items.map((item) => `<li>${item}</li>`).join("");
}

analyzeButton.addEventListener("click", async () => {
  errorText.textContent = "";
  analyzeButton.disabled = true;
  analyzeButton.textContent = "Agent 분석 중...";

  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: customerSelect.value,
        product: document.querySelector("#product").value,
        ticketText: document.querySelector("#ticket").value
      })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "분석 실패");

    document.querySelector("#empty").hidden = true;
    document.querySelector("#result").hidden = false;
    document.querySelector("#score").textContent = data.urgencyScore;
    document.querySelector("#priority").textContent = data.priority.toUpperCase();
    document.querySelector("#category").textContent = data.category;
    document.querySelector("#sentiment").textContent = data.sentiment;
    document.querySelector("#team").textContent = data.recommendedTeam;
    document.querySelector("#action").textContent = data.suggestedAction;
    document.querySelector("#reply").textContent = data.replyDraft;
    document.querySelector("#mode").textContent = data.mode.toUpperCase();
    fillList("#evidence", data.evidence.length ? data.evidence : ["추가 위험 근거 없음"]);
    fillList("#steps", data.agentSteps);
    fillList("#faq", data.faqMatches?.length ? data.faqMatches.map((f) => `${f.title}: ${f.answer}`) : ["관련 FAQ 없음"]);

    const mcp = data.mcpEvidence ?? {};
    document.querySelector("#mcp-server").textContent = mcp.server ?? "picrm-crm-server";
    document.querySelector("#mcp-transport").textContent = `${mcp.transport ?? "stdio"} transport · ${mcp.customerId ?? ""}`;
    document.querySelector("#mcp-tier").textContent = (mcp.customerTier ?? "-").toUpperCase();
    document.querySelector("#mcp-purchases").textContent = `${mcp.purchases?.length ?? 0}건`;
    document.querySelector("#mcp-tickets").textContent = `${mcp.priorTickets?.length ?? 0}건`;
    document.querySelector("#mcp-open").textContent = `${mcp.unresolvedTicketCount ?? 0}건`;
    document.querySelector("#mcp-faq").textContent = `${mcp.faqMatchCount ?? 0}건`;
    fillList("#mcp-purchase-list", mcp.purchases?.length
      ? mcp.purchases.map((purchase) => `${purchase.product} · ${purchase.purchasedAt} · ₩${Number(purchase.amount).toLocaleString()}`)
      : ["구매 기록 없음"]);
    fillList("#mcp-ticket-list", mcp.priorTickets?.length
      ? mcp.priorTickets.map((ticket) => `${ticket.category} · ${ticket.status.toUpperCase()} · ${ticket.createdAt}`)
      : ["과거 문의 없음"]);
    document.querySelector("#mcp-tools").innerHTML = (mcp.toolsCalled ?? [])
      .map((tool) => `<span class="tool-badge">${tool}</span>`).join("");

    document.querySelector("#audit").innerHTML = (data.auditTrail ?? []).map((e) => `<div class="audit-row"><b>${e.component}</b><span>${e.status}</span><p>${e.detail}</p></div>`).join("");
  } catch (error) {
    errorText.textContent = error.message;
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.textContent = "AI Agent 분석 시작";
  }
});

document.querySelector("#copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText(document.querySelector("#reply").textContent);
  document.querySelector("#copy").textContent = "복사됨";
  setTimeout(() => (document.querySelector("#copy").textContent = "복사"), 1000);
});

Promise.all([loadCustomers(), loadRuntimeStatus()]);
