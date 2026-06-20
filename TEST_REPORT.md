# PiCRM Agent 기능 검증 보고서

## 1. 검증 목적

PiCRM Agent가 Web UI, 실제 Pi AgentSession, Skill, MCP Server, Extension을 결합해 고객 문의를 분석하고 CRM 문맥을 반영하는지 확인하였다.

## 2. 실행 환경

- Runtime: Node.js 20 권장
- Agent mode: Real Pi
- Provider / model: OpenAI / gpt-4.1-mini
- MCP transport: stdio
- MCP server: `picrm-crm-server`

## 3. 핵심 구성 검증

| 구성 | 검증 방법 | 결과 |
|---|---|---|
| Web UI | 브라우저에서 문의 입력 및 구조화 결과 출력 | PASS |
| Real Pi | 헤더의 `Real Pi`, 결과의 `PI`, AgentSession 실행 로그 확인 | PASS |
| Skill | `customer-ticket-analysis` 로드 및 적용 로그 확인 | PASS |
| MCP | 4개 CRM tool 단독 테스트 및 실제 데이터 반환 확인 | PASS |
| Extension | `calculate_ticket_urgency` 호출 및 점수 산정 확인 | PASS |
| TypeScript | `npm run check` | PASS |

## 4. MCP 도구 검증

`npm run test:mcp` 실행 결과 다음 도구가 확인되었다.

1. `get_customer_profile`
2. `get_purchase_history`
3. `get_prior_tickets`
4. `search_faq`

Web UI의 `CRM MCP 조회 결과` 영역은 서버 이름, stdio transport, 고객 등급, 구매 이력, 과거 문의, 미해결 티켓, FAQ 검색 결과와 실제 호출 도구를 표시한다.

## 5. 시나리오 테스트

### TC-01: 일반 사용 문의 + CRM 이력 반영

- 입력: 정상 작동 중인 제품의 배터리 사용 시간 문의
- CRM 문맥: VIP 고객, 미해결 제품 결함 티켓 2건
- 실제 결과: `MEDIUM`, 56/100, `usage_question`, `neutral`
- 판정: PASS
- 의미: 현재 문의만 보면 저위험이지만 MCP에서 조회한 고객 등급과 미해결 이력이 긴급도에 반영됨

### TC-02: 반복 충전 장애

- 입력: 충전 불가, 동일 문제로 두 차례 문의, 미해결
- 실제 결과: `HIGH`, 83/100, `product_defect`, `very_negative`
- 판정: PASS
- 의미: 반복 문의 및 과거 티켓 이력을 바탕으로 우선 처리 판단

### TC-03: 안전 위험 및 환불

- 입력: 충전 중 심한 과열, 타는 냄새, 두 차례 미해결, 사용 중단, 환불 요청
- 실제 결과: `CRITICAL`, 100/100, `product_defect`, `very_negative`
- 추천 부서: `Safety & Refund Resolution Team`
- 판정: PASS
- 의미: 안전 위험, 반복 문의, 환불 요청을 결합해 즉시 에스컬레이션

## 6. 결론

핵심 과제 요구인 Pi, Skill, MCP, Extension, Web UI가 모두 실제 실행 흐름에 포함되어 있다. 특히 동일한 문의라도 CRM 고객 문맥에 따라 긴급도가 달라지며, MCP 조회 결과를 UI에서 직접 확인할 수 있다.
