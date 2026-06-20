# PiCRM Agent

Pi, Skill, MCP, Pi Extension, Web UI를 결합한 CRM 고객 문의 분석 및 응답 지원 AI Agent 웹 서비스입니다.

## 1. 프로젝트 소개

고객센터에서는 반복 문의, 제품 결함, 환불 요청, 안전 위험 문의를 빠르게 분류하고 적절한 담당 부서에 전달해야 합니다. 그러나 상담원이 문의 내용뿐 아니라 고객 등급, 구매 이력, 과거 미해결 티켓, FAQ까지 동시에 확인하려면 많은 시간이 필요합니다.

PiCRM Agent는 고객 문의와 CRM 데이터를 함께 분석하여 다음 결과를 제공합니다.

- 문의 유형 분류
- 고객 감정 분석
- 긴급도 점수 및 등급 산정
- 담당 부서 추천
- 처리 조치 제안
- FAQ 검색
- 고객 응답 초안 생성
- Skill / MCP / Extension / Pi 실행 과정 시각화

## 2. 선택한 시나리오

CRM 고객 문의 처리 및 고객지원 자동화 시나리오를 선택했습니다. 고객 상담원이 반복 업무를 줄이고, 고위험 문의를 우선 처리할 수 있도록 지원하는 서비스형 프로토타입입니다.

## 3. 주요 기능

1. 고객, 제품, 문의 내용 입력
2. CRM 고객 프로필 및 구매 이력 조회
3. 과거 티켓과 미해결 문의 확인
4. FAQ 검색
5. 문의 유형과 고객 감정 분석
6. 0~100 긴급도 점수 계산
7. 담당 부서와 추천 조치 생성
8. 고객 응답 초안 생성
9. MCP 실제 반환 데이터 및 Agent 실행 로그 표시

## 4. 기술 스택

- Node.js 22+
- TypeScript
- Express
- Vanilla HTML / CSS / JavaScript
- Pi SDK (`@earendil-works/pi-coding-agent`)
- Pi Skill
- Pi Extension
- Model Context Protocol TypeScript SDK
- JSON 기반 CRM 테스트 데이터

## 5. 시스템 구조

```text
사용자 Web UI
   ↓
Express Web Server
   ↓
Pi AgentSession
   ├─ Skill: customer-ticket-analysis
   ├─ Extension: calculate_ticket_urgency
   └─ Extension → CRM MCP Client
                    ↓ stdio
              CRM MCP Server
              ├─ get_customer_profile
              ├─ get_purchase_history
              ├─ get_prior_tickets
              └─ search_faq
   ↓
구조화된 분석 결과 및 응답 초안
   ↓
Web UI 결과 시각화
```

## 6. Pi 활용

`src/pi-agent.ts`에서 Pi의 `createAgentSession()`을 이용해 AgentSession을 생성합니다. `DefaultResourceLoader`는 프로젝트의 `AGENTS.md`, `.pi/skills`, `.pi/extensions`를 로드합니다.

Pi는 다음 작업을 조정합니다.

- 고객 문의 분석 계획 수립
- Skill 지침 적용
- MCP 도구 호출
- Extension 도구 호출
- CRM 데이터와 문의 내용을 종합한 최종 결과 생성

최종 평가 모드에서는 실제 Pi 실행이 기본값이며, 화면 상단에 `Real Pi`, provider/model, API key 상태가 표시됩니다.

## 7. Skill 활용

경로:

```text
.pi/skills/customer-ticket-analysis/SKILL.md
```

직접 설계한 Skill은 고객 문의 분석의 반복 가능한 절차와 품질 기준을 정의합니다.

- 문의 유형 분류 기준
- 감정 분류 기준
- 안전 위험 및 환불 신호 확인
- CRM 이력 확인 순서
- 답변 초안 작성 원칙
- 구조화 출력 형식

이를 통해 같은 유형의 문의를 일관된 절차로 분석할 수 있습니다.

## 8. MCP 활용

독립 MCP Server:

```text
mcp/crm-server.ts
```

통신 방식:

```text
stdio transport
```

제공 도구:

- `get_customer_profile`
- `get_purchase_history`
- `get_prior_tickets`
- `search_faq`

Agent는 MCP를 통해 고객 등급, 구매 내역, 과거 티켓, FAQ를 실제로 조회합니다. Web UI의 `CRM MCP 조회 결과` 영역에서는 MCP Server 이름, transport, 호출 도구, 반환 데이터를 직접 확인할 수 있습니다.

## 9. Pi Extension 활용

Extension 경로:

```text
.pi/extensions/crm-tools.ts
.pi/extensions/ticket-urgency.ts
```

주요 기능:

- CRM MCP 도구를 Pi Agent에서 사용할 수 있도록 연결
- `calculate_ticket_urgency` custom tool 등록
- 고객 등급, 미해결 티켓 수, 반복 문의, 부정 감정, 안전 위험, 환불 요청을 종합해 긴급도 계산

긴급도는 고정 결과가 아니라 문의 및 CRM context에 따라 동적으로 계산됩니다.

## 10. Web UI

사용자는 브라우저에서 다음 작업을 수행할 수 있습니다.

- 고객 선택
- 제품 및 문의 입력
- AI Agent 분석 실행
- 긴급도, 유형, 감정, 담당 부서 확인
- 판단 근거와 추천 조치 확인
- AI 답변 초안 복사
- FAQ 검색 결과 확인
- MCP 조회 데이터 확인
- Pi / Skill / MCP / Extension 실행 로그 확인

CLI만 제공하지 않으며, 전체 기능을 Web UI에서 사용할 수 있습니다.

## 11. 실행 화면

### 실제 Pi 실행 상태

![Real Pi input](docs/screenshots/01-real-pi-input.png)

### 안전 위험 문의 분석 결과

![Critical result](docs/screenshots/02-critical-result.png)

### MCP 실제 조회 데이터

![MCP evidence](docs/screenshots/03-mcp-evidence.png)

## 12. 설치 방법

```bash
npm install
cp .env.example .env
```

`.env`에 실제 API key를 입력합니다.

```env
PORT=3000
USE_MOCK_AGENT=false
PI_PROVIDER=openai
PI_MODEL=gpt-4.1-mini
OPENAI_API_KEY=your_api_key
```

> 실제 `.env` 파일은 GitHub에 업로드하지 않습니다.

## 13. 실행 방법

TypeScript 검사:

```bash
npm run check
```

MCP 단독 테스트:

```bash
npm run test:mcp
```

Web 서비스 실행:

```bash
npm run dev
```

브라우저에서 접속:

```text
http://localhost:3000
```

성공적으로 실행되면 터미널에 `mode=Pi`가 표시되고, Web UI 상단에 `Real Pi`가 표시됩니다.

## 14. 테스트 결과

| 테스트 | 입력 특징 | 결과 | 검증 항목 |
|---|---|---:|---|
| 일반 사용 문의 | 정상 작동, 중립 감정, VIP, 미해결 티켓 2건 | MEDIUM 56 | MCP context 반영 |
| 반복 충전 결함 | 충전 불가, 동일 문제 2회 문의 | HIGH 83 | 반복 문의 및 결함 가중치 |
| 안전 위험 및 환불 | 과열, 타는 냄새, 사용 중단, 환불 요청 | CRITICAL 100 | 안전 위험 탐지 및 자동 escalation |

상세 내용은 [`TEST_REPORT.md`](./TEST_REPORT.md)를 참고하세요.

## 15. 프로젝트 구조

```text
pi-crm-support-agent/
├── .pi/
│   ├── extensions/
│   │   ├── crm-tools.ts
│   │   └── ticket-urgency.ts
│   └── skills/
│       └── customer-ticket-analysis/SKILL.md
├── data/
│   ├── customers.json
│   └── faq.json
├── docs/
│   └── screenshots/
├── mcp/
│   └── crm-server.ts
├── public/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── scripts/
│   └── test-mcp.ts
├── src/
│   ├── mcp-client.ts
│   ├── pi-agent.ts
│   ├── server.ts
│   ├── types.ts
│   └── urgency-engine.ts
├── AGENTS.md
├── PROJECT_REPORT.md
├── TEST_REPORT.md
└── README.md
```

## 16. 한계점 및 개선 방향

- 현재 CRM 데이터는 JSON 기반 테스트 데이터입니다.
- 실제 운영 환경에서는 CRM API 및 데이터베이스 인증이 필요합니다.
- 여러 상담원이 동시에 사용하는 경우 권한 관리와 로그 저장 기능이 필요합니다.
- 긴급도 규칙은 실제 상담 데이터로 추가 검증 및 조정할 수 있습니다.
- 향후 다국어 답변, 상담원 피드백 학습, 티켓 자동 생성 기능을 확장할 수 있습니다.

## 17. 보안 및 제출 주의사항

- `.env`와 실제 API key는 GitHub에 업로드하지 않습니다.
- `.gitignore`에 `.env`, `node_modules`, session 파일이 포함되어 있습니다.
- 공개 Repository에는 `.env.example`만 포함합니다.

## 18. 평가 기준 대응

| 평가 항목 | 프로젝트 구현 내용 |
|---|---|
| 아이디어와 문제 정의 | CRM 반복 문의와 고위험 티켓 우선 처리 문제 해결 |
| Pi 활용도 | AgentSession 기반 분석, tool-use 및 최종 응답 생성 |
| Skill / MCP / Extension | 직접 설계한 Skill, 독립 MCP Server, 2개 Extension |
| Web UI 완성도 | 입력, 분석, MCP 데이터, 응답, 실행 로그를 한 화면에서 제공 |
| GitHub 품질 | 설치·실행·구조·스크린샷·테스트·보안 설명 제공 |
| 보고서 및 발표 | `PROJECT_REPORT.md` 및 발표 영상용 시연 흐름 준비 |
