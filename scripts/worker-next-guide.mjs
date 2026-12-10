const capture = (file, alt, caption, mobile = false) => `
  <figure class="figure${mobile ? ' next-mobile-capture' : ''}">
    <div class="capture-archive">2026.12.09 Console Next · ${mobile ? 'WebKit 모바일 390px' : 'Chromium 데스크톱'} · 로컬 테스트 데이터</div>
    <button type="button" class="capture-button" data-capture aria-label="${alt} 확대"><img src="../../assets/captures/2026-12-09/${file}" alt="${alt}" loading="lazy"></button>
    <figcaption><span>${caption}</span><span>선택하여 확대 ↗</span></figcaption>
  </figure>`.trim();

export const workerNextGuide = {
  slug: 'worker-next',
  title: 'Worker Next 사용설명서',
  description: 'Console Next에서 첫 대화를 시작하고, 결과를 받거나 설정과 다른 워커 연동을 확인합니다.',
  category: '세션',
  verifiedAt: '2026.12.09',
  evidenceLabel: 'Worker 0 적용 기록 · 로컬 화면 4장',
  evidenceNote: '화면은 12월 9일 소스의 로컬 브라우저 테스트에서 촬영했습니다. 운영 화면과 실기기 사용자 확인은 별도입니다.',
  relatedSlugs: ['console-current-settings', 'rra-session-continuation', 'release-history'],
  toc: [
    ['start', '콘솔 열기'], ['chat', '대화와 실행 상태'], ['result-files', '결과 파일 받기'],
    ['workspace', '프로젝트·작업공간·위키'], ['settings', '설정과 연결'],
    ['rra', '다른 워커와 RRA 연동'], ['versions', '버전별 적용 범위'],
  ],
  body: () => `
    <section id="start">
      <h2>콘솔 열기</h2>
      <p>사용 권한이 있는 워커의 HTTPS 주소에서 <code>/console</code>을 열고 로그인하세요. 데스크톱에서는 왼쪽에서 <strong>새 대화</strong>를 선택합니다. 모바일에서는 왼쪽 위 메뉴 버튼을 눌러 같은 항목을 찾습니다. <strong>최근 세션</strong>이나 <strong>세션 검색</strong>은 기존 대화를 다시 열 때 사용합니다.</p>
      <p>주소 끝에 <code>?ui=legacy</code>가 붙어 있으면 빼고 다시 여세요. 화면이 계속 다르면 대상 워커에서 Console Next를 사용할 수 있는지 확인합니다.</p>
      <div class="next-screen-pair">
        ${capture('chat-desktop.png', '왼쪽에 새 대화와 최근 세션, 가운데에 대화, 아래에 입력란이 있는 데스크톱 화면', '데스크톱에서는 왼쪽에서 대화를 선택하고 가운데 아래에서 요청을 입력합니다.')}
        ${capture('navigation-mobile.png', '모바일에서 새 대화, 최근 세션과 설정이 표시된 메뉴', '모바일에서는 왼쪽 위 메뉴를 먼저 엽니다.', true)}
      </div>
    </section>
    <section id="chat">
      <h2>첫 요청을 보내고 같은 대화에서 계속하기</h2>
      <ol>
        <li><strong>새 대화</strong>를 열고 아래 예제를 입력합니다. 처음에는 입력란의 기본 모델·추론 설정으로 시작해도 됩니다.</li>
        <li>입력란 오른쪽 전송 버튼을 한 번 누릅니다. 실행이 이어지면 <strong>요청 처리 현황</strong>에서 준비 및 공개 진행 내용을 확인할 수 있습니다. 대기열에 들어간 요청은 대기 표시를 확인합니다. 짧은 요청은 진행 문구를 읽기 전에 끝날 수 있습니다.</li>
        <li>현재 요청을 보고 있으면 완료 후 같은 대화에서 최종 답변을 확인할 수 있습니다. 이전 메시지나 다른 도구를 보고 있었다면 표시되는 <strong>최종 답변 보기</strong>를 선택합니다.</li>
        <li>같은 입력란에서 <q>방금 답변을 두 줄 체크리스트로 바꿔 주세요.</q>라고 후속 요청을 보냅니다. 동일한 대화에 앞서 나온 두 항목을 바탕으로 새 답변이 추가되는지 확인합니다.</li>
      </ol>
      <div class="prompt"><div class="prompt-header"><strong>첫 요청 예제</strong><button type="button" class="copy-button" data-copy="next-chat-prompt">복사</button></div><pre id="next-chat-prompt">가상 회의 메모입니다. 지수는 화요일까지 초안을 만들고, 민수는 목요일까지 검토합니다.
담당자와 기한을 각각 한 줄로 정리해 주세요. 답변은 이 대화에만 적어 주세요.</pre></div>
      <p>전송 결과가 불명확하면 같은 대화와 최근 세션을 먼저 확인하세요. 실패나 취소가 표시되면 상태를 읽고 원인을 확인한 뒤 다시 요청합니다.</p>
      ${capture('progress-mobile.png', '모바일에서 입력란 바로 위 요청 처리 현황과 분석 중 상태를 표시한 화면', '대화 하단의 요청 처리 현황에서 실행 상태를 확인합니다.', true)}
    </section>
    <section id="result-files">
      <h2>최종 답변에서 결과 파일 받기</h2>
      <p>작업공간에 쓸 수 있는 실행 환경에서 결과 파일을 요청하세요. 아래 예제는 익숙한 프로그램에서 내용까지 확인할 수 있는 CSV를 사용합니다.</p>
      <div class="prompt"><div class="prompt-header"><strong>파일 결과 예제</strong><button type="button" class="copy-button" data-copy="next-file-prompt">복사</button></div><pre id="next-file-prompt">방금 정리한 가상 회의 항목으로 담당자,기한 열과 데이터 2행이 있는 CSV 파일을 만들어 주세요.
파일 이름은 회의-체크리스트.csv로 하고 최종 답변에 다운로드 링크를 제공해 주세요.</pre></div>
      <ol>
        <li>현재 요청의 최종 답변에서 파일 이름으로 표시된 링크를 엽니다.</li>
        <li>다운로드한 파일의 이름과 내용을 확인합니다. 예제에서는 두 담당자와 각각의 기한이 나와야 합니다.</li>
        <li>같은 대화를 다시 열고 저장된 답변의 링크에서도 같은 파일을 받을 수 있는지 확인합니다.</li>
      </ol>
      <p>링크가 빠졌다면 실행이 끝났는지, 결과 파일을 만들었는지, 선택한 환경이 파일 쓰기를 허용하는지 확인합니다. 결과는 최대 5개 파일이며 파일마다 설정된 한도와 10 MiB 중 낮은 한도가 적용됩니다. 링크가 열리지 않으면 권한이 있는 계정으로 다시 로그인해 같은 대화의 링크를 엽니다. 제공된 파일이 없는 답변이나 이전 답변에 새 링크가 추가되지는 않습니다.</p>
    </section>
    <section id="workspace">
      <h2>프로젝트·작업공간·위키 열기</h2>
      <p>왼쪽 <strong>프로젝트</strong> 또는 <strong>대시보드</strong>에서 작업 대상을 확인합니다. 대화에서 오른쪽 위 <strong>도구</strong>를 열면 <strong>응답 원문</strong>에서 공개 실행 기록을, <strong>작업공간</strong>에서 허용된 파일을, <strong>위키</strong>에서 접근 가능한 문서를 찾을 수 있습니다. 작업공간에서 파일을 선택하면 지원되는 형식은 미리보기로 열립니다.</p>
      ${capture('workspace-desktop.png', '대화 옆 도구 패널에 응답 원문, 작업공간, 위키 탭과 작업공간 파일이 보이는 화면', '데스크톱에서 도구 → 작업공간을 열어 대화와 파일 목록을 함께 봅니다.')}
      <ul class="next-guide-links"><li><a href="../projects/">프로젝트</a></li><li><a href="../dashboard-views/">대시보드 보기</a></li><li><a href="../workspace/">작업공간</a></li><li><a href="../wiki-explorer/">Wiki 탐색기</a></li><li><a href="../response-tools/">응답 도구</a></li></ul>
      <p>상세 문서에서 캡처 날짜와 적용 버전을 먼저 확인하세요. 메뉴가 다르면 현재 콘솔의 역할·권한과 적용 버전을 확인합니다.</p>
    </section>
    <section id="settings">
      <h2>설정과 연결 찾기</h2>
      <p>탐색 메뉴 아래의 <strong>설정</strong>을 엽니다. 관리자 권한이나 별도 연결이 필요한 항목은 해당 상세 문서의 시작 조건을 먼저 확인하세요.</p>
      <ul>
        <li><a href="../console-current-settings/">Console Next 설정</a>에서 실행 프로필, 파일 한도, 권한과 인증 옵션을 확인합니다.</li>
        <li><a href="../console-connections/">연결과 RRA 대상</a>에서 GitLab, Google Workspace, 다른 Worker 연결을 찾아봅니다.</li>
        <li><a href="../console-skills/">스킬 관리</a>에서 설치 상태와 새 요청에 적용되는지를 확인합니다.</li>
      </ul>
      <p>이 세 문서의 화면은 11월 20일 로컬 검증 기준입니다. 내부 운영 절차는 조직의 운영 문서를 참조하세요.</p>
    </section>
    <section id="rra">
      <h2>다른 워커와 RRA로 대화 이어가기</h2>
      <p>같은 콘솔에서 후속 질문을 보낼 때는 기존 대화를 다시 엽니다. 다른 워커에 연결할 때는 대상 워커의 접근 권한과 RRA 세션 정보를 확인하세요.</p>
      <ul>
        <li><a href="../remote-collaboration/">콘솔에서 워커 간 협업하기</a>에는 대상 선택과 요청 결과 확인 절차가 있습니다.</li>
        <li><a href="../rra-integration/">RRA v1 연동 개발자 가이드</a>에는 규약, 요청과 응답 예제, 오류 처리 및 재시도 기준이 있습니다.</li>
        <li><a href="../rra-session-continuation/">RRA 세션 이어 대화하기</a>에는 첫 완료 결과에서 얻은 세션 식별자로 후속 요청을 보내는 예제가 있습니다.</li>
      </ul>
    </section>
    <section id="versions">
      <h2>내 워커에 어떤 내용이 적용됐나요?</h2>
      <ul>
        <li><a href="../release-history/#worker0-console-20261209">2026년 12월 9일 Worker 0 적용 기록</a>에서 진행 표시와 파일 다운로드의 변경 내용과 검증 범위를 확인할 수 있습니다. 이 페이지의 브라우저 캡처는 해당 소스에 합성 데이터를 넣어 촬영했습니다. 화면에 표시된 워커 이름과 버전은 테스트 값입니다. 운영 화면 미촬영 상태이며 실기기 검증은 별도입니다.</li>
        <li><a href="../release-history/">버전별 개선 이력</a>에서 워커별 적용 일자와 후보를 대조하세요. Windows Portable의 적용 여부도 별도로 확인합니다.</li>
        <li><a href="../console-next/">10월 27일 Console Next 탐색 안내</a>와 <a href="../console-next-settings/">10월 28일 C10 설정 안내</a>는 당시 화면 절차를 확인할 때 사용합니다.</li>
      </ul>
    </section>`,
};
