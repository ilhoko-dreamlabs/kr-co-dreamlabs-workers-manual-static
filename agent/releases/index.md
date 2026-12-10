# Worker Agent Manual Release Compatibility

| 표기 | 뜻 |
| --- | --- |
| 문서 개정일 | 에이전트 자료를 점검하고 갱신한 날짜 |
| RRA 프로토콜 버전 | 외부 HTTP의 호환 경로와 요청 형식. 첫 수록 버전은 `/api/v1`입니다. |
| 워커 적용 기록 | 이름이 확인된 워커에 대해 특정 시점에 확인한 제품 배포 범위 |

## 2026-12-10 agent manual

- 첫 배포 문서는 RRA v1의 최초 요청·완료 조회·후속 요청과 Worker 간 승인 절차를 다룹니다. 현재 범위는 [기능 목록](../capabilities.json)에 있습니다.
- HTTP 설명은 [2026년 12월 9일 Worker 0 적용 기록](../../guide/release-history/#worker0-console-20261209)에 해당하는 소스의 계약을 대조했습니다. RRA 요청에서 사용하는 Worker 주소·API 활성화·접근 가능한 Connector와 권한은 대상별로 확인합니다.
- 다른 Worker와 Windows Portable의 해당 버전 적용 여부는 대상별 운영 기록을 따릅니다.
- 후속 문서 개정에서 기존 계약과 달라진 사항은 이 페이지에 기록합니다. 제품별 개선 내용은 [버전별 개선 이력](../../guide/release-history/)에 있습니다.

[에이전트 시작 안내](../index.md)
