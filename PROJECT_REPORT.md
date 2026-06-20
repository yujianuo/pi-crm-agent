# PiCRM Agent 기말 프로젝트 보고서

## 1. 선택한 시나리오

본 프로젝트는 CRM 고객 문의 처리 및 고객지원 자동화 시나리오를 선택하였다. 고객 상담원이 고객 문의를 빠르게 분류하고, CRM에 저장된 고객 정보와 과거 문의 이력을 확인하여 적절한 담당 부서와 처리 방안을 결정하도록 지원하는 AI Agent 웹 서비스를 구현하였다.

## 2. 문제 정의

고객센터 업무에서는 같은 유형의 문의가 반복적으로 발생하며, 제품 결함이나 환불, 안전 문제와 같이 빠른 처리가 필요한 문의도 함께 유입된다. 상담원이 문의 내용만 확인할 경우 고객의 VIP 등급, 구매 이력, 과거 미해결 티켓을 놓칠 수 있다. 또한 고객 정보 조회, FAQ 검색, 긴급도 판단, 답변 작성이 서로 다른 과정으로 분리되어 있어 처리 시간이 증가한다.

따라서 본 프로젝트는 고객 문의와 CRM 데이터를 통합하여 분석하고, 고위험 문의를 자동으로 우선 처리할 수 있는 Agent 기반 서비스를 목표로 하였다.

## 3. 서비스 대상 사용자

주요 사용자는 다음과 같다.

- 고객센터 상담원
- 고객지원 운영 담당자
- CS 팀 관리자
- 제품 안전 및 환불 담당 부서

상담원은 Web UI에 고객 문의를 입력하고 Agent가 제공하는 분석 결과와 답변 초안을 참고하여 더 빠르고 일관된 고객 응대를 수행할 수 있다.

## 4. 핵심 기능

본 서비스의 핵심 기능은 다음과 같다.

1. 고객 문의 유형 자동 분류
2. 고객 감정 분석
3. CRM 고객 등급 및 구매 이력 조회
4. 과거 티켓 및 미해결 티켓 조회
5. FAQ 검색
6. 0~100 긴급도 점수 계산
7. HIGH, MEDIUM, CRITICAL 등급 산정
8. 담당 부서 및 추천 조치 생성
9. 고객 응답 초안 생성
10. Agent 구성 요소 실행 과정 시각화

## 5. 시스템 구조

시스템은 Web UI, Express Server, Pi AgentSession, Skill, Pi Extension, MCP Client, 독립 CRM MCP Server로 구성된다.

```text
Web UI
  ↓
Express Server
  ↓
Pi AgentSession
  ├─ customer-ticket-analysis Skill
  ├─ CRM tools Extension
  ├─ ticket urgency Extension
  └─ MCP Client
       ↓ stdio
     CRM MCP Server
       ├─ customer profile
       ├─ purchase history
       ├─ prior tickets
       └─ FAQ search
  ↓
분석 결과 및 답변 초안
  ↓
Web UI 시각화
```

사용자가 문의를 입력하면 Web Server가 Pi AgentSession을 실행한다. Pi는 Skill에 정의된 분석 절차를 따르고 Extension을 통해 MCP 도구와 긴급도 계산 도구를 호출한다. MCP Server가 반환한 CRM 데이터와 문의 내용을 종합한 후 최종 결과를 Web UI에 전달한다.

## 6. Pi 활용 방식

본 프로젝트는 단순한 AI API 호출이 아니라 Pi AgentSession을 중심으로 전체 분석 workflow를 구성하였다.

Pi는 다음 역할을 수행한다.

- 분석 단계 계획
- Skill 로드 및 적용
- MCP 도구 호출 여부 결정
- Extension custom tool 호출
- 문의 내용과 CRM context 종합
- 구조화된 최종 결과 생성

실제 실행 화면에는 `Real Pi`, provider/model, API key 상태가 표시되며 분석 결과에는 Pi 실행 표시와 기술 구성 실행 로그가 제공된다.

## 7. Skill 활용 방식

직접 설계한 Skill은 `.pi/skills/customer-ticket-analysis/SKILL.md`에 위치한다.

Skill은 Agent가 고객 문의를 반복 가능하고 일관된 방식으로 분석하도록 다음 절차를 제공한다.

- 문의 유형 분류
- 고객 감정 분류
- 안전 위험 및 환불 신호 탐지
- CRM 데이터 확인
- 긴급도 판단
- 담당 부서 추천
- 답변 초안 작성
- 출력 형식 검증

이를 통해 모델이 매번 임의의 방식으로 분석하지 않고 정해진 업무 절차를 따르도록 하였다.

## 8. MCP 활용 방식

독립 CRM MCP Server는 `mcp/crm-server.ts`에 구현하였다. 공식 MCP TypeScript SDK와 stdio transport를 사용하였다.

구현한 MCP 도구는 다음과 같다.

- `get_customer_profile`: 고객 등급 및 기본 정보 조회
- `get_purchase_history`: 구매 제품, 날짜, 가격 조회
- `get_prior_tickets`: 과거 문의 유형, 상태, 날짜 조회
- `search_faq`: 문의 내용과 관련된 FAQ 검색

MCP는 외부 CRM 데이터 계층 역할을 수행한다. Web UI에서는 MCP Server 이름, stdio transport, 실제 호출된 도구, 고객 등급, 구매 이력, 미해결 티켓, FAQ 검색 결과를 직접 확인할 수 있다.

## 9. Pi Extension 활용 방식

두 개의 Pi Extension을 활용하였다.

### 9.1 CRM Tools Extension

CRM MCP Server의 도구를 Pi Agent가 호출할 수 있도록 연결한다. 이를 통해 Agent는 고객 정보와 과거 이력을 실시간으로 조회한다.

### 9.2 Ticket Urgency Extension

`calculate_ticket_urgency` custom tool을 등록하였다. 다음 요소를 종합하여 긴급도를 계산한다.

- 고객 등급
- 미해결 티켓 수
- 반복 문의 여부
- 고객 감정
- 제품 결함 여부
- 과열, 연기, 타는 냄새 등 안전 위험
- 환불 요청

긴급도는 0~100 점수로 반환되며 점수에 따라 우선순위 등급이 결정된다.

## 10. Web UI 설명

Web UI는 고객이 아닌 상담원이 사용하는 업무 화면을 기준으로 설계하였다.

입력 영역:

- 고객 선택
- 제품 정보
- 고객 문의 입력
- 분석 시작 버튼

결과 영역:

- 긴급도 점수 및 등급
- 문의 유형
- 고객 감정
- 추천 부서
- 판단 근거
- 추천 조치
- AI 답변 초안
- FAQ 검색 결과
- CRM MCP 조회 결과
- Pi / Skill / MCP / Extension 실행 로그

CLI만으로 실행되는 프로젝트가 아니며, 사용자는 모든 핵심 기능을 Web UI에서 직접 실행하고 결과를 확인할 수 있다.

## 11. 구현 결과

세 가지 대표 테스트를 수행하였다.

### 11.1 일반 사용 문의

입력 내용은 제품이 정상 작동하는 상태에서 배터리 사용 시간을 묻는 중립적 문의였다. 그러나 MCP 조회 결과 고객이 VIP이고 미해결 제품 결함 티켓이 2건 존재하였다. 결과는 MEDIUM 56으로 산정되었다.

이 결과는 Agent가 현재 문의 문장만 보는 것이 아니라 CRM context를 함께 반영한다는 점을 보여준다.

### 11.2 반복 충전 결함 문의

고객이 제품 충전 불가 문제로 이미 두 번 문의했지만 해결되지 않았다고 입력하였다. 결과는 HIGH 83으로 산정되었다.

반복 문의, 제품 결함, VIP 고객, 미해결 티켓이 긴급도에 반영되었다.

### 11.3 안전 위험 및 환불 문의

충전 중 심한 과열과 타는 냄새가 발생했고, 고객이 사용을 중단하고 환불을 요청한 사례이다. 결과는 CRITICAL 100으로 산정되었고 담당 부서는 Safety & Refund Resolution Team으로 추천되었다.

이 결과는 안전 위험 신호를 탐지하고 즉시 escalation하는 Extension의 기능을 검증한다.

## 12. 평가 기준 대응

### 아이디어와 문제 정의

반복적인 CS 분류, CRM 정보 조회, 긴급도 판단, 답변 작성 문제를 하나의 Agent workflow로 통합하였다.

### Pi 활용도

Pi AgentSession이 Skill을 적용하고 MCP 및 Extension 도구를 호출한 후 최종 결과를 생성한다.

### Skill / MCP / Pi Extension 활용도

직접 설계한 Skill, 독립 MCP Server와 4개 도구, CRM 연결 및 긴급도 계산 Extension을 구현하였다.

### Web UI 완성도

사용자 입력, 결과 카드, CRM 데이터, FAQ, 답변 초안, 실행 로그를 한 화면에서 제공한다.

### GitHub Repository 품질

README에 프로젝트 소개, 설치, 실행, 주요 기능, 기술 스택, 구성 요소 설명, 스크린샷, 테스트, 보안 주의사항을 포함하였다.

## 13. 한계점

- 현재 CRM 데이터는 JSON 형식의 테스트 데이터이다.
- 실제 CRM 인증 및 사용자 권한 관리가 구현되지 않았다.
- 운영 환경의 대규모 상담 데이터로 긴급도 규칙을 검증하지 못했다.
- 실시간 티켓 생성과 담당자 배정 기능은 포함하지 않았다.
- 현재는 단일 Web Server 기반 프로토타입이다.

## 14. 개선 방향

- 실제 CRM API 및 데이터베이스 연동
- 상담원 로그인과 역할 기반 접근 제어
- Agent 결과 수정 및 피드백 저장
- 상담원 피드백을 활용한 긴급도 기준 개선
- 다국어 문의 및 답변 지원 강화
- 이메일 또는 메신저를 통한 자동 티켓 생성
- 상담 품질 및 처리 시간 분석 대시보드 추가

## 15. 결론

PiCRM Agent는 Pi, Skill, MCP, Pi Extension, Web UI를 하나의 실제 서비스 workflow로 통합한 고객지원 AI Agent 프로토타입이다. 고객 문의뿐 아니라 CRM 고객 정보와 과거 이력을 함께 분석하여 상황에 맞는 긴급도와 처리 방안을 제시한다. 특히 안전 위험 문의를 CRITICAL로 자동 분류하고 관련 부서로 escalation하는 기능을 통해 단순 답변 생성 이상의 Agent 서비스 가능성을 확인하였다.
