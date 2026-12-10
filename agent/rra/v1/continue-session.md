# RRA v1 session continuation

첫 작업의 성공과 세션을 확인한 뒤, 같은 세션으로 새 요청을 보냅니다. [기능 목록](../../capabilities.json)에서 호출 방식을 고르고 [버전과 호환 범위](../../releases/index.md)를 확인하세요. 아래 절차는 [합성 예제 JSON](examples.json)과 함께 읽습니다.

## External HTTP

**시작 조건** · 접속 권한이 있는 대상 Worker의 HTTPS 주소, 활성화된 RRA v1, 대상의 API Key, 전송 범위 승인이 필요합니다. 자세한 요청·응답 형식은 [OpenAPI 계약](openapi.json)에 있습니다.

1. **첫 요청을 제출합니다.** `POST /api/v1/requests`에 `Authorization: Bearer <RRA_API_KEY>`, `Content-Type: application/json`과 새 `Idempotency-Key`를 붙입니다. 예제의 `http.first`를 사용합니다. 본문에서 `sessionId`를 생략하면 새 세션이 시작됩니다.
2. **같은 요청의 완료 결과를 확인합니다.** `202`는 접수된 상태입니다. `sessionId`가 표시될 수 있으므로, 이어갈 세션은 완료 결과에서 확정하세요. `requestId`로 `GET /api/v1/requests/{requestId}/result`를 일정 간격으로 조회합니다. `202` 또는 `terminal: false`이면 대기합니다. `200`, `terminal: true`, `state: "completed"`를 모두 확인하고 비어 있지 않은 `sessionId`를 저장합니다. 첫 POST가 이미 `200`을 반환해도 같은 GET에서 완료와 세션을 확인할 수 있습니다.
3. **새 후속 요청을 제출합니다.** 예제의 `http.followUp`에 첫 완료 결과의 `sessionId`를 넣습니다. 같은 대상과 API Key를 사용하고, 새 작업에 새 `Idempotency-Key`를 붙입니다. 새 응답의 `requestId`를 기록하고 2단계와 같은 방식으로 완료를 확인합니다.
4. **세션이 유지됐는지 확인합니다.** 두 `requestId`는 서로 다르고, 두 성공 결과의 `sessionId`는 같아야 합니다. 같은 API Key로 `GET /api/v1/sessions/{sessionId}`를 조회합니다. `messages` 배열에서 각 `requestId`의 `role: "user"`와 `role: "assistant"`를 한 개씩 확인하고, 두 assistant 메시지가 `status: "completed"`이며 내용이 있는지 확인합니다.

## Worker to Worker

**시작 조건** · 사용자가 현재 Console Chat에서 원격 작업을 요청했고, 허용된 대상 Connector가 있어야 합니다. Worker 도구의 `sessionAnchorId`는 현재 Chat에서 사용하는 연결 값입니다. 외부 HTTP의 대상 `sessionId`와 바꿔 쓸 수 없습니다.

1. `rra.targets({})`로 사용할 Connector와 기존 세션을 찾습니다.
2. `rra.preview`에 목표 `connectorId`와 첫 `prompt`를 넣습니다. 이 단계에서 원격 전송은 시작되지 않습니다. 반환된 `outboundRequestId`와 `sessionAnchorId`를 보관합니다.
3. 콘솔에서 사용자가 대상과 내용을 확인하고 **첫 요청을 승인**합니다. `rra.status`에 첫 `outboundRequestId`를 넣어 첫 작업의 완료와 `remoteSessionId`를 확인합니다.
4. **같은 Chat과 Connector**에서 새 `rra.preview`에 이전 `sessionAnchorId`와 새 `prompt`를 넣습니다. 사용자가 **후속 요청도 별도로 승인**합니다.
5. 새 `outboundRequestId`로 최종 상태를 조회합니다. 두 작업의 요청 ID가 다르고 `sessionAnchorId`와 대상 `remoteSessionId`가 유지된 것을 확인합니다.

## Failure and recovery

| 결과 | 에이전트의 행동 |
| --- | --- |
| `blocked`, `failed`, `cancelled`, `expired` 등 성공 이외의 최종 상태 | 결과와 원인을 보고하고 세션 이어가기를 중지합니다. |
| `reconciliation_required` 또는 `auditReconciliationRequired: true` | 원래 요청의 상태를 다시 확인하고, 대조가 끝날 때까지 새 요청을 보류합니다. |
| 결과 조회 시간이 많이 걸림 | 조회 간격과 총 대기 시간을 제한합니다. 중단해도 원래 요청 ID를 보존합니다. |
| `409 REMOTE_SESSION_BUSY` 또는 `RRA_REMOTE_SESSION_BUSY` | 대상 세션의 진행 중 요청이 끝났는지 먼저 확인합니다. |
| HTTP 전송 결과가 불명확함 | `requestId`가 있으면 그 요청을 조회합니다. 요청 ID를 얻지 못했고 재시도가 허용될 때만 같은 본문과 기존 `Idempotency-Key`로 확인합니다. |
| `409 REMOTE_IDEMPOTENCY_CONFLICT` | 키와 원래 본문을 대조합니다. 같은 키로 내용을 바꾸어 보내지 않습니다. |
| `429` | `Retry-After`를 준수합니다. 동일한 제출을 다시 시도할 때 기존 키와 본문을 유지합니다. |
| Worker 도구의 `delivery_uncertain` 또는 `recovery_required` | 기존 `outboundRequestId`로 `rra.status`를 대조합니다. 상태를 확정할 수 없으면 사용자가 확인할 수 있도록 보고합니다. |
| `401`, `403`, `404`, 재시도 금지 `503` | 대상과 권한·세션 소유 범위 및 반환된 오류 코드를 확인합니다. 권한 변경이나 새 요청 제출은 현재 작업에서 허용된 범위를 따릅니다. |

## Test acceptance

승인된 시험 환경에서만 테스트합니다. [예제](examples.json)로 두 번 실행해 두 작업의 성공 상태, 서로 다른 작업 ID, 같은 세션, 사용자·응답 메시지 두 쌍을 확인합니다. Worker 간 검사는 두 건의 개별 승인과 같은 대상 세션을 확인합니다. 기록에는 워커와 확인한 제품 버전, 프로토콜 버전, 테스트 시각과 결과를 남기고 실제 Key와 고객 데이터는 제외합니다.

[에이전트 시작 안내](../../index.md) · [RRA 개발자 가이드](../../../guide/rra-integration/) · [Console 화면 기준 세션 안내](../../../guide/rra-session-continuation/)
