---
name: customer-ticket-analysis
description: Analyzes CRM customer-support tickets by classifying intent, retrieving customer context, detecting risk, calculating urgency, selecting a responsible team, and drafting a safe brand-aligned reply. Use whenever processing a customer inquiry, complaint, refund request, delivery issue, account issue, or product defect.
---

# Customer Ticket Analysis Skill

## Objective

Transform one customer-support ticket plus verified CRM context into a consistent,
auditable service recommendation.

## Required workflow

1. Detect the ticket language and preserve that language in the customer reply.
2. Summarize the customer's core problem in one sentence.
3. Use only the supplied CRM record. Never invent customer history.
4. Classify the ticket into exactly one primary category:
   - `product_defect`
   - `delivery`
   - `refund`
   - `account`
   - `usage_question`
   - `complaint`
   - `other`
5. Classify sentiment as `positive`, `neutral`, `negative`, or `very_negative`.
6. Detect risk signals:
   - safety risk or injury
   - fire, overheating, explosion, leakage
   - repeated unresolved contact
   - refund or chargeback
   - legal or regulatory threat
   - VIP/high-value customer
7. Call the `calculate_ticket_urgency` tool. Do not estimate the final score yourself.
8. Map the result to a responsible team and concrete next action.
9. Draft a concise reply that:
   - acknowledges the issue;
   - apologizes when appropriate;
   - states the next action;
   - avoids promising an outcome that has not been approved;
   - does not expose internal scoring or customer tier.
10. Return structured JSON requested by the application.

## Priority policy

- `critical`: immediate human escalation; any safety or injury signal.
- `high`: repeated unresolved issue, severe complaint, refund dispute, or high score.
- `medium`: ordinary defect, delivery delay, account issue, or negative sentiment.
- `low`: simple information request with no risk.

## Quality check

Before returning:
- Verify the score came from the extension tool.
- Verify every factual claim is supported by the ticket or CRM record.
- Verify the reply does not disclose internal customer information.
- Verify the output is valid JSON with no surrounding commentary.
