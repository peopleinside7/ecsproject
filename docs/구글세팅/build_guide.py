# ECS MAP 구글 원격 세팅 가이드 — Lux Manager 제작가이드북 양식(디자인 · 복사 카드 · 진도 체크)을 그대로 쓰고 내용만 바꾼다
import sys, html, re
from pathlib import Path
from bs4 import BeautifulSoup

SRC = Path(sys.argv[1]); OUT = Path(sys.argv[2]); CODE = Path(sys.argv[3])
S = BeautifulSoup(SRC.read_text(encoding='utf8'), 'html.parser')
def f(t): return BeautifulSoup(t, 'html.parser')
def esc(t): return html.escape(str(t))
def table(h, rows): return '<div class="tw"><table><thead><tr>' + ''.join('<th>' + x + '</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join('<td>' + x + '</td>' for x in r) + '</tr>' for r in rows) + '</tbody></table></div>'
def note(kind, t): return '<div class="note ' + kind + '"><span class="tag">' + {'why': '왜', 'trap': '주의', 'check': '확인', 'tip': '요령'}[kind] + '</span>' + t + '</div>'
def steps(items): return '<ol class="steps">' + ''.join('<li><p>' + t + '</p></li>' for t in items) + '</ol>'
def path(t): return '<span class="path">' + t + '</span>'
cards = []
def card(id, title, text, where, who='나(원격 조작)'):
    cards.append(id)
    return ('<div class="prompt" data-id="' + id + '" data-title="' + esc(title) + '"><div class="prompt-h"><span class="prompt-n">입력 ' + id + '</span><span class="prompt-t">' + title + '</span><span class="prompt-acts"><button class="pbtn" type="button" data-act="copy">복사하기</button></span></div>'
            '<pre tabindex="0"><code>' + esc(text) + '</code></pre><div class="prompt-f"><span><b>붙일 곳</b> ' + where + '</span><span><b>누가</b> ' + who + '</span></div></div>')
sections = []
def add(part, id, title, body): sections.append((part, id, title, body))

CODE_GS = CODE.read_text(encoding='utf8')

# ---------------- PART 0 ----------------
ORG = '&lt;조직 이름&gt;'
add(0, 'outcome', '원격 두 번으로 끝낼 것',
    '<p>강현주 차장님 PC에 원격으로 <b>두 번</b> 접속합니다. 1차는 구글 안에 ECS 인력 가동 맵의 자리를 만들고, 2차는 코드를 회사 GitHub로 옮기고 차장님의 Claude(회사 Team 계정)로 직접 고칠 수 있게 연결합니다.</p>'
    + table(['회차', '끝나면 남는 것', '언제'], [
        ['<b>1차</b> 구글 세팅 (PART 1~4)', '원본 시트 [전체 리스트] 탭 · 공유 정리 / 드라이브 ECS MAP · 스냅샷 / <b>ECS MAP 데이터</b> 시트(탭 12개) / Apps Script + 수요일 자동 실행 / <b>웹 앱 주소</b>(준비 중 화면)', '지금 바로 가능 · 약 1시간'],
        ['<b>2차</b> 회사 GitHub · Claude (PART 5~6)', '회사 GitHub 조직 · 저장소 이전 / 자동 배포 로그인 정보 등록 / 차장님 Claude ↔ 저장소 연결 / 연습 수정 1건', '코치가 정제 코드 · 자동 배포(v0.6)를 준비한 뒤 · 약 1시간'],
    ])
    + note('why', '로그인 · 권한 승인 · 소유는 모두 <b>차장님 회사 계정</b>(Workspace) 이름으로 남아야 합니다. 그래서 차장님 PC에서, 차장님이 로그인한 상태로 세팅합니다. 비밀번호 · 2단계 인증 · 권한 승인 버튼은 차장님이 직접 누르십니다.'))

add(0, 'journey', '전체 순서 한눈에',
    '<div class="journey">' + ''.join('<div class="jband ' + c + '"><p class="jband-h"><s></s>' + t + '</p><div class="jsteps">' + ''.join('<a class="jstep" href="#' + i + '"><b>' + n + '</b><span>' + a + '</span><em>' + e + '</em></a>' for i, n, a, e in items) + '</div></div>' for c, t, items in [
        ('doc', '준비', [('accounts', '03', '계정 구성', '누가 무엇을'), ('prep', '04', '사전 확인', '접속 전'), ('record', '05', '기록표', 'ID 모아 두기')]),
        ('build', '1차 · 원본 시트 · 저장소', [('roster', '06', '전체 리스트', '탭 · 머리글'), ('protect', '07', '범위 보호', '차장님만'), ('sharing', '08', '공유 정리', '특정 사용자'), ('folder', '10', '폴더', 'ECS MAP'), ('datasheet', '11', '데이터 시트', '새 시트')]),
        ('build', '1차 · Apps Script · 웹 앱', [('props', '13', '속성', 'ID 3개'), ('code', '14', '코드', 'Code.gs'), ('run', '15', '실행 · 승인', 'setupAll'), ('deploy', '17', '웹 앱', '주소'), ('share', '19', '공유', '백업 · 코치')]),
        ('polish', '2차 · 회사 GitHub · Claude', [('gh-account', '21', 'GitHub 계정', '2단계 인증'), ('gh-org', '22', '조직', '회사 소유'), ('gh-transfer', '23', '저장소 이전', '코치'), ('clasp', '24', '자동 배포', '로그인 정보'), ('claude', '25', 'Claude 연결', 'Team'), ('practice', '26', '연습', '수정 1건')]),
    ]) + '</div>'
    + note('tip', '각 단계 끝의 <b>이 단계 완료</b>를 체크하면 왼쪽 목차에 표시됩니다(이 브라우저에만 저장). 원격 도구의 <b>클립보드 공유</b>가 켜져 있으면 [복사하기] → 원격 화면에서 <b>Ctrl+V</b>로 바로 붙습니다.'))

add(0, 'accounts', '최종 계정 구성 (확정)',
    table(['영역', '계정', '권한 · 하는 일'], [
        ['<b>Google Workspace</b><br>(회사 도메인)', '강현주 차장 계정 — <b>소유</b>', '데이터 시트 · 드라이브 폴더 · Apps Script · 자동 실행 · 웹 앱 배포. 자동 배포 로그인 정보도 이 계정'],
        ['', '백업 관리자(인사팀 과장님)', '데이터 시트 · Apps Script <b>편집자</b>, [권한] 탭 관리자. 차장님 부재 · 인수인계 대비'],
        ['', '팀장 12명', '원본 시트 <b>편집자</b>(지금처럼 작성만). 앱 로그인 없음'],
        ['', '대표님 · 열람 팀장님', '웹 앱 주소(접근: <b>회사 도메인 내 사용자</b>) + [권한] 탭 허용 목록. 시트 공유 없음'],
        ['', '코치', '데이터 시트 · Apps Script 편집자 — <b>지원 기간에만</b>'],
        ['<b>GitHub</b>', '회사 조직 ' + ORG + ' (무료) — 소유자: 차장님 · 백업 관리자', '저장소 <code>ecsproject</code>(비공개)를 코치 개인 계정에서 이전. 회원 전원 2단계 인증. Secret <code>CLASPRC_JSON</code>'],
        ['', '코치(peopleinside7)', '외부 협력자(쓰기) — 지원 종료 시 회수'],
        ['<b>Claude</b>', '회사 Team 계정 — 차장님 좌석', '<code>claude.ai/code</code>에서 회사 GitHub의 <b>ecsproject만</b> 연결 → 수정은 PR로'],
    ])
    + note('trap', '조직 이름으로 정한 <b>ecs-project</b>는 GitHub에 이미 같은 이름의 조직이 있습니다(2023년 생성). 회사가 만든 것인지 확인하고, 아니면 <b>ecs-project-hr</b> · <b>ecstelecom-project</b>처럼 비어 있는 이름을 씁니다.')
    + '<h3>수정 → 반영 흐름 (2차 이후)</h3>'
    + steps([
        '차장님: <b>claude.ai/code</b>에서 한국어로 수정 요청 → Claude가 수정 · 검사 · CHANGELOG · <b>PR</b> 생성',
        'GitHub Actions가 검사를 자동 실행 — ALL PASS가 아니면 합칠 수 없음',
        '차장님: PR <b>[Merge]</b> → 테스트 주소(/dev)에 자동 반영 → 확인',
        '차장님: Actions 탭 <b>[운영 배포]</b> → 실제 주소(/exec) 반영 · 버전 기록. 되돌리기는 이전 버전 번호 선택',
    ]))

add(0, 'prep', '사전 확인 (접속 전에)',
    table(['확인할 것', '왜', '상태'], [
        ['회사 <b>Google Workspace</b>(회사 도메인)', '보는 사람 메일로 허용 목록 판단', '<b>확정</b> — 회사 도메인 가입'],
        ['소유 · 백업 관리자', '자동 실행 · 웹 앱이 이 계정으로 돌아감', '<b>확정</b> — 차장님 · 인사팀 과장님'],
        ['Claude 요금제', '차장님이 직접 수정하려면 Claude Code 사용 가능 좌석 필요', '<b>확정</b> — 회사 Team. 좌석에 Claude Code가 켜져 있는지 Team 관리자에게 확인'],
        ['GitHub 조직 이름', '저장소가 옮겨갈 회사 공간', '<b>확인 필요</b> — ecs-project 사용 중'],
        ['Workspace 관리자 연락처', 'Apps Script · clasp 로그인이 막히면 허용 요청', '확인 필요'],
        ['팀장님 열람 범위', '[설정] 탭 기록', '전체 (기본)'],
        ['원격 도구 · <b>클립보드 공유</b>', '복사 카드를 원격 화면에 붙이기', 'AnyDesk · TeamViewer · Chrome 원격 데스크톱 기본 켜짐'],
        ['차장님 PC <b>Chrome</b>에 회사 계정 로그인', '다른 계정으로 만들면 소유자가 바뀜', '오른쪽 위 프로필 사진으로 확인'],
        ['기존 엑셀의 <b>[전체 리스트]</b> 내용', '6단계에서 붙여 넣음', '차장님 PC 엑셀 또는 인사 자료'],
    ])
    + note('trap', 'Chrome에 계정이 여러 개 로그인돼 있으면 구글 문서가 <b>엉뚱한 계정</b>으로 열리기 쉽습니다. 세팅하는 동안은 회사 계정 하나만 쓰는 Chrome 프로필을 쓰세요.'))

add(0, 'record', '세팅 기록표 만들기',
    '<p>세팅 중에 ID · 주소가 여러 개 나옵니다. <b>코치 PC 메모장</b>에 아래 기록표를 붙여 두고 하나씩 채웁니다.</p>'
    + card('0-1', '세팅 기록표 (코치 PC 메모장)', '''ECS MAP 구글 세팅 기록표
[1차] 날짜: 2026-  -
소유 계정:
원본 시트 ID (주간회의_FY26):
스냅샷 폴더 ID:
데이터 시트 ID (ECS MAP 데이터):
스크립트 ID:
웹 앱 주소 (/exec):
웹 앱 배포 ID (AKfycb…):
접속 계정 표시 확인 (Y/N):
[2차] 날짜: 2026-  -
차장님 GitHub 아이디:
백업 관리자 GitHub 아이디:
GitHub 조직 이름:
저장소 주소: https://github.com/<조직 이름>/ecsproject
CLASPRC_JSON 등록 (Y/N):
변수 SCRIPT_ID · DEPLOYMENT_ID 등록 (Y/N):
Claude ↔ GitHub 연결 (Y/N):
메모: ''', '코치 PC 메모장 (원격 화면 아님)', '코치')
    + table(['무엇', '어디서 찾나'], [
        ['시트 ID', '주소창 ' + path('docs.google.com/spreadsheets/d/<b>여기부터</b>/edit') + ' 사이의 긴 글자'],
        ['폴더 ID', '폴더를 연 상태의 주소창 ' + path('drive.google.com/drive/folders/<b>여기</b>')],
        ['스크립트 ID', 'Apps Script ' + path('프로젝트 설정(톱니) › ID › 스크립트 ID') + ' [복사]'],
        ['웹 앱 주소', '배포 완료 창의 ' + path('웹 앱 › URL') + ' [복사]'],
    ]))

# ---------------- PART 1 ----------------
add(1, 'roster', '[전체 리스트] 탭 만들기',
    steps([
        '원격 화면에서 <b>주간회의_FY26</b> 구글시트를 엽니다.',
        '왼쪽 아래 <b>+</b>(시트 추가)를 누르고, 새 탭을 더블클릭해 이름을 바꿉니다.',
        '새 탭의 <b>A1</b> 칸을 클릭하고 머리글 카드를 붙여 넣습니다. A1 · B1 · C1에 나뉘어 들어갑니다.',
        '2행부터 기존 엑셀 [전체 리스트]의 성명 · 직무 · 부서를 그대로 붙여 넣습니다.',
    ])
    + card('1-1', '탭 이름', '전체 리스트', '새 탭 이름 칸 (띄어쓰기 한 칸 포함)')
    + card('1-2', '머리글 (A1에 붙이기)', '성명\t직무\t부서', '[전체 리스트] 탭의 A1 칸')
    + note('check', '이름은 팀장님들이 팀 시트에 적는 표기와 <b>글자까지 같아야</b> 합니다. 관리직은 직무를 <b>관리자</b>로 적으면 가동률 · 예비 계산에서 빠집니다. 부서는 R2 · R32처럼 팀 탭 이름과 같게 적습니다.'))

add(1, 'protect', '범위 보호 — 차장님만 수정',
    steps([
        '[전체 리스트] 탭 이름을 <b>마우스 오른쪽 클릭 › 시트 보호</b>를 누릅니다(메뉴: ' + path('데이터 › 시트 및 범위 보호') + ').',
        '설명 칸에 아래 카드를 붙이고 <b>권한 설정</b>을 누릅니다.',
        '<b>이 범위를 수정할 수 있는 사용자 제한</b> › <b>맞춤</b>에서 차장님 · 백업 관리자만 남기고 <b>완료</b>.',
        '같은 방법으로 <b>ERP</b>(금액) 탭도 보호합니다.',
    ])
    + card('1-3', '보호 설명', '인사 담당 관리 — 입퇴사 반영용 (수정 문의: 인사팀)', '시트 보호 › 설명 칸')
    + note('why', '팀장님들이 실수로 명단을 지우면 그 주의 예비 인력 · 가동률이 모두 틀어집니다. 앱은 [전체 리스트] 탭이 없으면 정제를 멈춥니다(v0.4.7).'))

add(1, 'sharing', '원본 시트 공유 정리 — 특정 사용자만',
    steps([
        '주간회의_FY26 오른쪽 위 <b>공유</b>를 누릅니다.',
        '<b>일반 액세스</b>가 “[회사] — 링크가 있는 모든 사용자”로 돼 있으면 <b>제한됨</b>으로 바꿉니다.',
        '<b>사용자 및 그룹 추가</b>에 팀장 12명 · 대표님 · 백업 관리자를 넣고 팀장님은 <b>편집자</b>, 대표님은 <b>뷰어</b>로 정합니다. (이미 들어 있는 분은 그대로)',
        '<b>알림 보내기</b>는 끕니다. 팀장님들께는 아무 변화가 없습니다.',
    ])
    + note('why', '지금은 링크가 퍼지면 회사 누구나 시트를 고치고 <b>ERP(금액) 탭</b>을 볼 수 있습니다. 공유 대상을 사람으로 지정해도 팀장님들의 작성 방식은 그대로입니다.')
    + note('trap', '빠진 팀장님이 있으면 수요일에 “액세스 권한 필요” 화면을 보게 됩니다. 원본 시트 탭 이름(R1~R7 · R21 등)과 팀장 명단을 대조하며 추가하세요.'))

add(1, 'srcid', '원본 시트 ID 기록',
    steps(['주간회의_FY26 주소창에서 <b>/d/</b>와 <b>/edit</b> 사이 글자를 복사해 기록표의 <b>원본 시트 ID</b>에 적습니다.'])
    + note('check', 'Apps Script는 차장님 계정 이름으로 이 시트를 읽습니다. 차장님이 소유자 · 편집자면 따로 할 일이 없습니다.'))

# ---------------- PART 2 ----------------
add(2, 'folder', '드라이브 폴더 만들기',
    steps([
        '회사에 <b>공유 드라이브</b>가 있으면 그 안에, 없으면 <b>내 드라이브</b>에 만듭니다.',
        '<b>+ 신규 › 새 폴더</b>로 상위 폴더를 만들고, 들어가서 하위 폴더를 하나 더 만듭니다.',
        '<b>스냅샷</b> 폴더를 연 상태에서 주소창 맨 끝의 폴더 ID를 기록표에 적습니다.',
    ])
    + card('2-1', '상위 폴더 이름', 'ECS MAP', '드라이브 › 새 폴더 이름')
    + card('2-2', '하위 폴더 이름', '스냅샷', 'ECS MAP 폴더 안 › 새 폴더 이름')
    + note('why', '공유 드라이브에 두면 파일이 개인이 아니라 <b>회사 소유</b>라 인수인계가 쉽습니다. 주차마다 전체 정제 결과(원문 포함)를 JSON 파일로 이 폴더에 보관합니다.'))

add(2, 'datasheet', 'ECS MAP 데이터 시트 만들기',
    steps([
        '<b>ECS MAP</b> 폴더 안에서 <b>+ 신규 › Google 스프레드시트 › 빈 스프레드시트</b>를 누릅니다.',
        '왼쪽 위 제목을 아래 카드로 바꿉니다.',
        '주소창의 시트 ID를 기록표에 적습니다. 탭은 만들지 않습니다(15단계에서 자동 생성).',
    ])
    + card('2-3', '데이터 시트 이름', 'ECS MAP 데이터', '스프레드시트 제목')
    + note('trap', '이 시트는 대표님 · 팀장님께 <b>공유하지 않습니다</b>. 다른 분들은 웹 앱 화면으로만 봅니다.'))

# ---------------- PART 3 ----------------
add(3, 'editor', 'Apps Script 편집기 열기 · 이름 · 시간대',
    steps([
        '<b>ECS MAP 데이터</b> 시트에서 ' + path('확장 프로그램 › Apps Script') + '를 누릅니다.',
        '왼쪽 위 “제목 없는 프로젝트”를 눌러 이름을 아래 카드로 바꿉니다.',
        '왼쪽 톱니 <b>프로젝트 설정</b> › <b>시간대</b>를 <b>(GMT+09:00) 서울</b>로 고릅니다.',
        '같은 화면 <b>ID › 스크립트 ID</b> [복사] → 기록표.',
    ])
    + card('3-1', '프로젝트 이름', 'ECS MAP', 'Apps Script › 프로젝트 이름')
    + note('why', '시간대가 서울이 아니면 “수요일 10시 자동 실행”이 다른 나라 시간으로 돌아갑니다.'))

add(3, 'props', '스크립트 속성 3개 넣기',
    '<p>' + path('프로젝트 설정 › 스크립트 속성 › 스크립트 속성 추가') + '를 세 번 눌러 이름과 값을 넣고 <b>스크립트 속성 저장</b>을 누릅니다.</p>'
    + card('3-2', '속성 이름 ① — 값: 원본 시트 ID', 'SOURCE_SHEET_ID', '스크립트 속성 › 속성 칸')
    + card('3-3', '속성 이름 ② — 값: 스냅샷 폴더 ID', 'SNAPSHOT_FOLDER_ID', '스크립트 속성 › 속성 칸')
    + card('3-4', '속성 이름 ③ — 값: 관리자 메일 (차장님, 백업 관리자 — 쉼표로)', 'ADMIN_EMAILS', '스크립트 속성 › 속성 칸')
    + note('check', 'ID 중간에 <b>/</b>나 <b>edit</b>가 섞이면 안 됩니다. 관리자 메일은 회사 메일 두 개를 쉼표로 넣습니다.'))

add(3, 'code', 'Code.gs 붙여넣기',
    steps([
        '왼쪽 <b>&lt;&gt; 편집기</b> › <b>Code.gs</b>를 엽니다.',
        '안의 <code>function myFunction() {}</code>를 <b>Ctrl+A</b>로 선택해 지웁니다.',
        '아래 카드를 붙여 넣고 <b>Ctrl+S</b>로 저장합니다.',
    ])
    + card('3-5', 'Code.gs 전체 (원격 세팅용 1차 코드)', CODE_GS, 'Apps Script › Code.gs (기존 내용 지우고)')
    + note('why', '이 코드는 <b>탭 만들기 · 원본 연결 확인 · 수요일 자동 실행 · 준비 중 화면</b>만 합니다. 실제 정제 코드는 2차 이후 GitHub에서 자동 배포로 덮어씁니다. 함수 이름(<code>weeklySync</code> · <code>doGet</code>)이 같아서 오늘 등록한 자동 실행과 웹 앱 주소가 그대로 이어집니다.'))

add(3, 'run', '처음 실행 · 권한 승인 (차장님 클릭)',
    steps([
        '함수 선택 칸에서 <b>setupAll</b>을 고르고 <b>▷ 실행</b>.',
        '“승인 필요” › <b>권한 검토</b> › 차장님 계정 선택 — <b>차장님이 직접</b>.',
        '“Google에서 확인하지 않은 앱”이 나오면 <b>고급</b> › <b>ECS MAP(으)로 이동</b>. 회사 Workspace 계정이면 이 화면 없이 넘어가기도 합니다.',
        '권한(스프레드시트 · 드라이브 · 트리거 · 이메일 주소 보기)을 확인하고 <b>허용</b>.',
        '<b>실행 로그</b>에 “완료되었습니다”가 나오면 성공.',
    ])
    + card('3-6', '실행할 함수 이름', 'setupAll', '편집기 위쪽 함수 선택 칸')
    + note('trap', '빨간 오류가 나오면 맨 끝 <b>문제가 생기면</b> 표를 보고 고친 뒤 다시 setupAll을 실행합니다. 여러 번 실행해도 탭 · 자동 실행이 중복으로 생기지 않습니다.'))

add(3, 'verify', '결과 확인 — 탭 · 연결 · 자동 실행',
    table(['어디서', '이렇게 보이면 정상'], [
        ['ECS MAP 데이터 시트 (새로고침)', '탭 12개: 프로젝트 · 투입 · 예비 · 이력 · 사전 · 오류 · 설정 · 권한 · 상태덮어쓰기 · 예비조정 · 작업기록 · <b>연결확인</b>'],
        ['[연결확인] 탭', '원본 시트 이름, 팀 탭 목록(R… n개), 전체 리스트 <b>있음 (n명)</b>, 스냅샷 폴더, 실행 계정 = 차장님 메일'],
        ['[권한] 탭', '관리자 메일 2줄 · 운영자 · 관리자'],
        ['Apps Script 왼쪽 <b>시계 아이콘(트리거)</b>', '<code>weeklySync</code> · 매주 수요일 · 오전 10시~11시 — <b>1개</b>'],
    ]))

# ---------------- PART 4 ----------------
add(4, 'deploy', '웹 앱 첫 배포 — 주소 만들기',
    steps([
        '편집기 오른쪽 위 <b>배포 › 새 배포</b>.',
        '<b>유형 선택</b> 옆 톱니 › <b>웹 앱</b>.',
        '설명 칸에 아래 카드.',
        '<b>다음 사용자 인증 정보로 실행</b>: <b>나 (차장님 메일)</b>',
        '<b>액세스 권한이 있는 사용자</b>: <b>[회사 도메인] 내 모든 사용자</b>',
        '<b>배포</b> › (처음이면 액세스 승인) › <b>웹 앱 URL</b> [복사] → 기록표.',
        '같은 완료 창(또는 ' + path('배포 › 배포 관리') + ')의 <b>배포 ID</b> [복사] → 기록표. 자동 배포가 이 ID로 같은 주소에 새 버전을 연결합니다.',
    ])
    + card('4-1', '배포 설명', 'v0.0 준비 중 화면 (원격 세팅)', '새 배포 › 설명 칸')
    + note('why', '이 주소는 앞으로도 <b>바뀌지 않습니다</b>. 2차 이후에는 GitHub Actions의 [운영 배포]가 같은 주소에 새 버전을 연결합니다.')
    + note('trap', '지금은 이름 · 숫자가 없는 “준비 중” 화면입니다. 실제 화면은 [권한] 탭 허용 목록에 있는 사람만 보도록 만들어 올립니다.'))

add(4, 'access', '접속 확인',
    steps(['웹 앱 주소를 차장님 Chrome 새 탭에서 엽니다.', '“ECS 인력 가동 맵 — 준비하고 있습니다”와 <b>접속 계정: 차장님 메일</b>이 보이면 정상입니다.'])
    + note('check', '접속 계정이 “확인 불가”로 나오면 회사 도메인 밖 계정으로 열린 것입니다. Chrome 프로필을 회사 계정으로 바꿔 다시 엽니다.'))

add(4, 'share', '백업 관리자 · 코치에게 편집자 공유',
    steps([
        '<b>ECS MAP 데이터</b> 시트 <b>공유</b> › 백업 관리자 메일 · 코치 구글 메일을 넣고 <b>편집자</b>.',
        '메시지 칸에 아래 카드를 붙이고 <b>보내기</b>.',
        '드라이브 <b>ECS MAP</b> 폴더도 백업 관리자에게 <b>편집자</b>로 공유합니다(공유 드라이브면 멤버 추가).',
    ])
    + card('4-2', '공유 메시지', 'ECS 인력 가동 맵 운영 · 유지보수용 편집 권한입니다. 데이터 시트와 Apps Script 수정에만 사용합니다.', '공유 창 › 메시지 칸')
    + note('why', '시트에 묶인 Apps Script는 시트 편집자가 함께 고칠 수 있습니다. 코치 권한은 지원이 끝나면 회수합니다.'))

add(4, 'after1', '1차 마무리 점검',
    table(['점검', '완료'], [
        ['원본 시트 [전체 리스트] 탭 · 보호 · ERP 보호', '☐'], ['원본 시트 공유 = 특정 사용자', '☐'],
        ['드라이브 ECS MAP / 스냅샷', '☐'], ['데이터 시트 탭 12개 · [연결확인] 정상', '☐'],
        ['트리거 weeklySync 1개', '☐'], ['웹 앱 주소 · 접속 계정 표시', '☐'],
        ['백업 관리자 · 코치 편집자 공유', '☐'], ['기록표 1차 칸 모두 채움', '☐'],
    ])
    + note('tip', '1차가 끝나면 코치가 정제 코드 · 화면 · 자동 배포(v0.5~v0.6)를 GitHub에서 준비합니다. 준비가 끝나면 2차 원격 일정을 잡습니다.'))

# ---------------- PART 5 ----------------
add(5, 'gh-account', 'GitHub 계정 만들기 · 2단계 인증 (차장님 · 백업 관리자)',
    steps([
        '<b>github.com/signup</b>에서 <b>회사 메일</b>로 가입합니다. 아이디는 회사 메일 앞부분처럼 알아보기 쉽게.',
        '메일로 온 인증 코드를 넣어 가입을 마칩니다.',
        '오른쪽 위 프로필 › ' + path('Settings › Password and authentication › Two-factor authentication › Enable') + ' — 휴대폰 인증 앱(Google Authenticator 등)으로 QR을 찍습니다.',
        '<b>복구 코드(Recovery codes)</b>를 내려받아 회사 보안 보관함에 둡니다.',
        '백업 관리자도 같은 방법으로 계정을 만듭니다(본인 PC에서 미리 해 두셔도 됩니다).',
    ])
    + note('trap', '비밀번호 · 인증 코드 입력은 <b>본인이 직접</b> 합니다. 코치는 화면만 안내합니다. 복구 코드를 잃으면 휴대폰을 바꿨을 때 계정에 못 들어갑니다.'))

add(5, 'gh-org', '회사 조직(Organization) 만들기',
    steps([
        '차장님 GitHub 계정으로 <b>github.com/organizations/plan</b> › <b>Free</b>를 고릅니다.',
        '<b>Organization name</b>에 확정한 조직 이름을 넣습니다(이미 쓰는 이름이면 빨간 글씨가 뜹니다).',
        '<b>Contact email</b>은 차장님 회사 메일, <b>This organization belongs to</b>는 <b>A business or institution</b> › 회사 이름.',
        '조직 › <b>People › Invite member</b>로 <b>백업 관리자</b>를 <b>Owner</b>로, <b>코치</b>를 <b>Member</b>로 초대합니다.',
        '조직 ' + path('Settings › Authentication security') + '에서 <b>Require two-factor authentication</b>을 켭니다.',
    ])
    + card('5-1', '초대할 코치 GitHub 아이디', 'peopleinside7', 'People › Invite member 검색 칸')
    + note('why', '조직은 특정 개인이 아니라 <b>회사 공동 계정</b>입니다. 소유자를 두 명(차장님 · 백업 관리자) 두면 한 분이 자리를 비워도 관리가 끊기지 않습니다.'))

add(5, 'gh-transfer', '저장소 이전 · 권한 정리 (코치가 진행)',
    steps([
        '코치가 초대를 수락한 뒤, 코치 계정에서 ' + path('peopleinside7/ecsproject › Settings › Danger Zone › Transfer') + ' › 새 소유자에 조직 이름 입력 › 확인.',
        '이전된 주소 ' + path('github.com/&lt;조직 이름&gt;/ecsproject') + '가 열리고 태그(v0.4.x …) · 이력 · releases가 그대로인지 확인합니다.',
        '조직 <b>People</b>에서 코치를 <b>Convert to outside collaborator</b>로 바꾸고, 저장소 ' + path('Settings › Collaborators') + '에서 코치 권한을 <b>Write</b>로 둡니다.',
        '저장소 ' + path('Settings › Branches') + '에서 <b>main</b> 보호 규칙: <b>PR 필수</b> · <b>검사 통과 필수</b>.',
    ])
    + note('check', '이전 전 주소(peopleinside7/ecsproject)로 들어와도 GitHub가 새 주소로 자동 연결해 줍니다. 이전 뒤 코치의 개인 사본은 남기지 않습니다.'))

# ---------------- PART 6 ----------------
add(6, 'clasp', '자동 배포 로그인 정보 등록 (차장님 PC · 1회)',
    steps([
        '차장님 계정으로 <b>script.google.com/home/usersettings</b> › <b>Google Apps Script API</b>를 <b>사용</b>으로 바꿉니다.',
        '시작 메뉴 › <b>PowerShell</b>을 열고 Node.js 설치 카드를 붙여 Enter. 끝나면 PowerShell을 <b>닫고 다시 엽니다</b>.',
        'clasp 로그인 카드를 붙여 Enter → 열리는 브라우저에서 <b>차장님 회사 계정</b> 선택 › <b>허용</b>. “Logged in” 문구가 나오면 성공.',
        '로그인 정보 복사 카드를 붙여 Enter — 내용이 클립보드에 복사됩니다(화면에는 안 나옴).',
        'GitHub 저장소 ' + path('Settings › Secrets and variables › Actions › New repository secret') + ' › Name에 카드 붙이기 › Secret 칸에 <b>Ctrl+V</b> › <b>Add secret</b>.',
        '같은 화면의 <b>Variables</b> 탭 › <b>New repository variable</b>를 두 번: 이름 카드 + 값은 기록표의 <b>스크립트 ID</b> · <b>웹 앱 배포 ID</b>.',
        '<b>PC의 로그인 파일 삭제</b> 카드를 붙여 Enter.',
        '저장소 <b>Actions</b> 탭에서 가장 최근 <b>검사</b> 실행의 <b>Re-run all jobs</b> → “테스트 주소(/dev)에 반영”이 초록색이면 연결 성공.',
    ])
    + card('6-1', 'Node.js 설치 (PowerShell)', 'winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements', '차장님 PC PowerShell')
    + card('6-2', 'clasp 로그인 (PowerShell)', 'npx -y @google/clasp@2.4.2 login', '차장님 PC PowerShell (새로 연 창)')
    + card('6-3', '로그인 정보를 클립보드로 (PowerShell)', 'Get-Content "$env:USERPROFILE\\.clasprc.json" -Raw | Set-Clipboard', '차장님 PC PowerShell')
    + card('6-4', 'Secret 이름', 'CLASPRC_JSON', 'GitHub › New repository secret › Name')
    + card('6-8', '저장소 변수 이름 ① — 값: 스크립트 ID', 'SCRIPT_ID', 'GitHub › Variables › New repository variable › Name')
    + card('6-9', '저장소 변수 이름 ② — 값: 웹 앱 배포 ID', 'DEPLOYMENT_ID', 'GitHub › Variables › New repository variable › Name')
    + card('6-5', 'PC의 로그인 파일 삭제 (PowerShell)', 'Remove-Item "$env:USERPROFILE\\.clasprc.json"; Set-Clipboard -Value " "', '차장님 PC PowerShell')
    + note('why', 'GitHub Actions가 이 로그인 정보로 <b>차장님 계정 이름으로</b> Apps Script에 코드를 올리고 배포합니다. 그래서 웹 앱 실행 계정이 바뀌지 않습니다.')
    + note('trap', '이 정보는 차장님 계정의 Apps Script · 드라이브 일부에 접근할 수 있습니다. <b>GitHub Secret 말고는 어디에도 남기지 않습니다</b>(메신저 · 메일 · 메모장 금지). 차장님 비밀번호를 바꾸면 이 단계를 다시 합니다.'))

add(6, 'claude', '차장님 Claude(회사 Team) ↔ 저장소 연결',
    steps([
        'Chrome에서 <b>claude.ai</b>에 차장님 회사 Team 계정으로 로그인합니다.',
        '<b>claude.ai/code</b>를 엽니다. 메뉴가 없으면 Team 관리자에게 차장님 좌석의 <b>Claude Code</b> 사용을 요청합니다.',
        '<b>GitHub 연결(Connect GitHub)</b> › 차장님 GitHub 로그인 › <b>Claude GitHub 앱 설치</b> 화면에서 조직을 고릅니다.',
        '<b>Only select repositories</b> › <b>ecsproject</b>만 선택 › <b>Install</b>.',
        'claude.ai/code에서 저장소 <b>&lt;조직 이름&gt;/ecsproject</b>가 보이면 연결 완료.',
    ])
    + note('why', '차장님 PC에 개발 도구를 설치하지 않습니다. 수정 · 검사는 클라우드에서 돌고, 결과는 GitHub에 <b>PR</b>로 올라옵니다. 실명 데이터는 구글 안에만 있고 Claude에는 코드와 익명화 검사 자료만 보입니다.')
    + note('check', '저장소 규칙서(<code>CLAUDE.md</code>)를 Claude가 매번 먼저 읽습니다 — 요청한 것만 수정, 검사 ALL PASS, 버전 · CHANGELOG, 실명 금지.'))

add(6, 'practice', '연습 — 문구 하나 고쳐 운영까지',
    steps([
        'claude.ai/code에서 저장소를 고르고 연습 요청 카드를 붙여 보냅니다.',
        'Claude가 PR을 만들면 GitHub PR 화면에서 <b>검사(Checks) 초록색</b>을 확인하고 <b>Merge</b>.',
        '테스트 주소(/dev)에서 문구가 바뀌었는지 확인합니다. 주소는 Apps Script ' + path('배포 › 배포 테스트 › 웹 앱 URL') + '(편집자만 열림).',
        '저장소 <b>Actions › 운영 배포 › Run workflow</b> → 실제 웹 앱 주소에서 확인.',
    ])
    + card('6-6', '연습 요청 (Claude에 붙이기)', '''@CLAUDE.md 를 지켜 줘.
예비 인력 화면 맨 위 설명 문장 끝에 " (매주 수요일 갱신)"을 붙여 줘.
다른 화면 · 정제 규칙 · 색은 건드리지 마.
끝나면 버전 올리기 · 검사 ALL PASS · CHANGELOG 기록 후 PR을 만들어 줘.''', 'claude.ai/code 입력창', '차장님')
    + card('6-7', '앞으로 수정 요청 양식', '''@CLAUDE.md 를 지켜 줘.
[바꿀 화면]
[지금 모습]
[바꾸고 싶은 모습]
[건드리지 말 것] 다른 화면 · 정제 규칙 · 색
끝나면 버전 올리기 · 검사 ALL PASS · CHANGELOG 기록 후 PR을 만들어 줘.''', 'claude.ai/code 입력창', '차장님')
    + note('trap', '[운영 배포] 전에는 대표님 · 팀장님 화면이 바뀌지 않습니다. 문제가 생기면 [운영 배포]에서 <b>이전 버전 번호</b>를 골라 다시 실행하면 바로 돌아갑니다.'))

add(6, 'vercel', '임시 데모 정리 (코치)',
    steps(['코치 Vercel 계정에서 <b>ecsproject</b> 프로젝트 › ' + path('Settings › Delete Project') + '.', '<b>ecsproject.vercel.app</b>이 더 이상 열리지 않는지 확인합니다.'])
    + note('why', '테스트용 공개 데모에는 익명화 자료와 담당자 표기가 들어 있습니다. 운영판이 생기면 남겨 둘 이유가 없습니다.'))

# ---------------- PART 7 ----------------
add(7, 'rules', '운영 · 관리 규칙',
    table(['상황', '할 일', '누가'], [
        ['입사 · 퇴사 · 팀 이동', '원본 시트 [전체 리스트] 수정 (수요일 10시 전)', '차장님'],
        ['팀장 교체', '원본 시트 공유 추가 · 삭제, [권한] 탭 수정', '차장님'],
        ['열람자 추가 · 삭제', '데이터 시트 [권한] 탭 한 줄', '차장님 · 백업'],
        ['화면 · 기능 수정', 'claude.ai/code → PR → Merge → [운영 배포]', '차장님 (코치 지원)'],
        ['차장님 비밀번호 변경', '24단계(자동 배포 로그인 정보) 다시', '차장님'],
        ['담당자 변경 · 퇴사', '파일 · 조직 소유 이전 → 새 담당자가 setupAll · 24단계 · 웹 앱 배포 다시', '백업 관리자'],
        ['분기 1회', '원본 시트 공유 목록 · [권한] 탭 · GitHub 조직 회원 점검', '차장님'],
        ['코치 지원 종료', '데이터 시트 편집 권한 · GitHub 협력자 해제', '차장님'],
    ]))

add(7, 'trouble', '문제가 생기면',
    table(['화면 · 오류', '원인', '이렇게'], [
        ['“스크립트 속성에 SOURCE_SHEET_ID 값이 없습니다”', '속성 저장 누락 · 이름 오타', '속성 이름을 카드로 다시 붙이고 <b>스크립트 속성 저장</b>'],
        ['“…openById… 권한이 없습니다”', '차장님 계정이 원본 시트를 못 엶 · ID 오류', '원본 시트 공유 확인, ID만 다시 복사'],
        ['“원본 시트에 [전체 리스트] 탭이 없습니다”', '탭 이름 다름', '탭 이름 카드로 다시 붙이기'],
        ['“이 앱은 차단되었습니다” · 관리자 정책', 'Workspace 관리자가 자체 스크립트 · clasp를 막음', '회사 구글 관리자에게 Apps Script · clasp 허용 요청'],
        ['승인 창이 계속 다시 뜸', 'Chrome에 계정 여러 개', '회사 계정만 있는 Chrome 프로필에서 다시'],
        ['조직 이름에 빨간 글씨', '이미 쓰는 이름', '비어 있는 다른 이름 (기록표에 적기)'],
        ['winget을 찾을 수 없음', 'Windows 앱 설치 관리자 없음', '<b>nodejs.org</b>에서 LTS 설치 파일로 설치'],
        ['npx를 찾을 수 없음', 'Node 설치 뒤 PowerShell을 안 닫음', 'PowerShell 닫고 새로 열기'],
        ['Claude에서 저장소가 안 보임', 'GitHub 앱 설치 때 저장소 미선택 · 조직 승인 대기', '조직 ' + path('Settings › GitHub Apps › Claude › Configure') + '에서 ecsproject 추가'],
        ['claude.ai/code 메뉴가 없음', 'Team 좌석에 Claude Code 꺼짐', 'Team 관리자에게 사용 요청'],
        ['Actions 배포 실패 · “invalid_grant”', '로그인 정보 만료(비밀번호 변경 등)', '24단계 다시 → Secret 덮어쓰기'],
        ['Actions “SCRIPT_ID · DEPLOYMENT_ID가 필요합니다”', '저장소 변수 미등록', '24단계 Variables 두 개 등록'],
        ['자동 실행이 갑자기 멈춤 · “승인 필요”', '새 버전이 구글 권한을 더 요구', 'Apps Script 편집기에서 setupAll 한 번 실행 → 차장님 허용 (권한 범위는 v0.6과 같게 유지 — CLAUDE.md)'],
    ])
    + note('tip', '오류 화면은 <b>실행 로그 전체를 캡처</b>해 코치에게 보내 주시면 원인을 바로 찾을 수 있습니다.'))

# ---------------- 조립 ----------------
for link in list(S.head.select('link')): link.decompose()
S.title.string = 'ECS MAP 원격 세팅 가이드'
extra = S.new_tag('style')
extra.string = '''
:root[data-theme="dark"]{--ground:#101725;--card:#182236;--card-2:#202d45;--ink:#eaf0fa;--ink-2:#c4d0e3;--muted:#a4b3ca;--line:#2b3a55;--line-2:#415574;--brand:#a6bfec;--brand-2:#c0d3f4;--deep:#d2dff5;--mint:#1d2d48;--prompt-bg:#0c1527;--prompt-ink:#edf2fa;color-scheme:dark}
@media(prefers-color-scheme:dark){:root[data-theme="light"]{--ground:#f5f7fa;--card:#fff;--card-2:#eef2f8;--ink:#162039;--ink-2:#3a4963;--muted:#64738b;--line:#dce3ee;--line-2:#c3cede;--brand:#1c2a59;--brand-2:#365786;--deep:#0e1e43;--mint:#eaf0f8;--prompt-bg:#101e3b;--prompt-ink:#edf2fa;color-scheme:light}}
body{background:var(--ground)}
.brandword{font-weight:700;letter-spacing:.12em;font-size:.8rem;color:var(--brand-2)}
.prompt pre{max-height:28rem}
'''
S.head.append(extra)
meta = S.new_tag('meta'); meta['name'] = 'claude:viewport-fit-sides'; meta['content'] = 'cover'; S.head.insert(0, meta)

hero = S.select_one('.hero-in'); hero.clear()
hero.append(f('<p class="brandmark">ECS 인력 가동 맵 · GOOGLE · GITHUB 원격 세팅 가이드 v2.1</p><h1>복사하고, 붙여 넣고,<br>구글과 회사 GitHub에 자리를 만듭니다</h1>'
              '<p class="lede">강현주 차장님 PC에 원격으로 두 번 접속합니다. 1차는 원본 시트 정리 → 저장소 → Apps Script → 웹 앱 주소, 2차는 회사 GitHub 이전 → 자동 배포 → 차장님 Claude 연결입니다. 이 가이드를 코치 화면에 띄워 두고 [복사하기] → 원격 화면에서 Ctrl+V로 따라갑니다.</p>'
              '<div class="chips"><span class="chip">1차 약 1시간 · 2차 약 1시간</span><span class="chip">' + str(len(sections)) + '개 단계 · ' + str(len(cards)) + '개 입력 카드</span><span class="chip">로그인 · 권한 승인은 차장님 직접</span><span class="chip">2026.11.30 기준 · v2.1 (앱 v0.6)</span></div>'
              '<div class="hero-acts"><a class="linkbtn" href="#prep">사전 확인부터</a><a class="linkbtn ghost" href="#accounts">계정 구성</a><a class="linkbtn ghost" href="#gh-account">2차 시작</a><a class="linkbtn ghost" href="#trouble">문제가 생기면</a></div>'
              '<div class="levelpath"><a class="lv" href="#prep">준비</a><span class="lv-arrow">›</span><a class="lv" href="#roster">원본 시트</a><span class="lv-arrow">›</span><a class="lv" href="#editor">Apps Script</a><span class="lv-arrow">›</span><a class="lv" href="#deploy">웹 앱</a><span class="lv-arrow">›</span><a class="lv" href="#gh-org">회사 GitHub</a><span class="lv-arrow">›</span><a class="lv" href="#claude">Claude</a></div>'))

S.main.clear(); nav = S.select_one('nav.toc'); nav.clear()
nav.append(f('<p class="toc-h">목차 <span id="progress-count">0 / ' + str(len(sections)) + '</span></p><button class="reset-progress pbtn ghost" type="button" data-action="reset">진도 초기화</button>'))
S.main.append(f('<details class="mtoc"><summary>목차 열기</summary><ol>' + ''.join('<li><a href="#' + i + '">' + t + '</a></li>' for p, i, t, b in sections) + '</ol></details>'))
parts = {0: ('PART 0', '먼저 읽기', '계정 구성 · 순서 · 접속 전 확인입니다.'), 1: ('1차 · PART 1', '원본 시트 정리', '직원 명단 탭 · 보호 · 공유 범위를 정리합니다.'),
         2: ('1차 · PART 2', '저장소 만들기', '드라이브 폴더와 데이터 시트를 만듭니다.'), 3: ('1차 · PART 3', 'Apps Script', '코드를 붙이고 한 번 실행해 탭 · 연결 · 자동 실행을 만듭니다.'),
         4: ('1차 · PART 4', '웹 앱 · 1차 마무리', '주소를 만들고 접속 · 공유를 확인합니다.'), 5: ('2차 · PART 5', '회사 GitHub', '계정 · 조직을 만들고 저장소를 회사로 옮깁니다. (코치 v0.6 준비 후)'),
         6: ('2차 · PART 6', '자동 배포 · Claude', '로그인 정보를 등록하고 차장님 Claude를 연결해 연습합니다.'), 7: ('PART 7', '운영 · 문제 해결', '평소 관리 규칙과 자주 나오는 오류입니다.')}
prev = None
for i, (part, id, title, body) in enumerate(sections, 1):
    if part != prev:
        n, t, d = parts[part]
        S.main.append(f('<div class="part"><span class="part-n">' + n + '</span><h2 class="part-t">' + t + '</h2><p class="part-d">' + d + '</p></div>')); nav.append(f('<p class="toc-part">' + n + ' · ' + t + '</p>')); prev = part
    S.main.append(f('<section class="sec" id="' + id + '"><h2><span class="h2n">' + f'{i:02}' + '</span>' + title + '</h2>' + body + '<label class="donebox"><input type="checkbox" data-progress="' + id + '"> 이 단계 완료</label></section>'))
    nav.append(f('<a href="#' + id + '"><b>' + f'{i:02}' + '</b>' + title + '</a>'))
S.main.append(f('<footer><p class="brandword">ECS MAP</p><p>ECS 인력 가동 맵 · 구글 · GitHub 원격 세팅 가이드 v2.1 · 2026.11.30 · 앱 v0.6<br>구글 · GitHub · Claude 화면의 메뉴 이름 · 위치는 업데이트에 따라 조금 다를 수 있습니다.</p></footer>'))

for s in list(S.find_all('script')): s.decompose()
for img in list(S.find_all('img')): img.decompose()
toast = S.select_one('#toast'); toast.clear()
js = S.new_tag('script')
js.string = r'''
(()=>{
const KEY='ecs-map-google-setup-guide-v1';
const getText=c=>c.querySelector('pre code').textContent;
const toastEl=document.getElementById('toast');let timer;
function toast(t){toastEl.textContent=t;toastEl.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>toastEl.classList.remove('show'),2200)}
async function copy(c,b){const t=getText(c);let ok=false;
 try{if(navigator.clipboard){await navigator.clipboard.writeText(t);ok=true}}catch(e){}
 if(!ok){const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.left='-10000px';document.body.append(ta);ta.focus();ta.select();try{ok=document.execCommand('copy')}catch(e){}ta.remove()}
 if(ok){const old=b.textContent;b.textContent='복사 완료';b.classList.add('ok');toast('원격 화면의 입력칸에서 Ctrl+V 하세요');setTimeout(()=>{b.textContent=old;b.classList.remove('ok')},1700)}
 else{let box=c.querySelector('.manual-copy');if(!box){box=document.createElement('div');box.className='manual-copy';const p=document.createElement('p');p.textContent='자동 복사가 막혔습니다. 아래 글을 선택해 Ctrl+C 하세요.';const ta=document.createElement('textarea');ta.readOnly=true;ta.value=t;box.append(p,ta);c.append(box)}box.classList.add('show');const ta=box.querySelector('textarea');ta.focus();ta.select();toast('글을 선택해 Ctrl+C 하세요')}
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=b.closest('.prompt');if(c&&b.dataset.act==='copy')copy(c,b);if(b.dataset.action==='reset'){document.querySelectorAll('[data-progress]').forEach(x=>x.checked=false);update();toast('진도를 초기화했습니다')}});
function update(){const st={};let n=0;document.querySelectorAll('[data-progress]').forEach(x=>{st[x.dataset.progress]=x.checked;if(x.checked)n++;x.closest('.donebox').classList.toggle('on',x.checked);document.querySelectorAll('nav.toc a[href="#'+x.dataset.progress+'"]').forEach(a=>a.classList.toggle('done',x.checked))});document.getElementById('progress-count').textContent=n+' / '+Object.keys(st).length;try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
let st={};try{st=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}document.querySelectorAll('[data-progress]').forEach(x=>{x.checked=st[x.dataset.progress]===true;x.addEventListener('change',update)});update();
if('IntersectionObserver'in window){const ob=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){document.querySelectorAll('nav.toc a.cur').forEach(x=>x.classList.remove('cur'));const a=document.querySelector('nav.toc a[href="#'+e.target.id+'"]');if(a)a.classList.add('cur')}},{rootMargin:'-5% 0px -70% 0px'});document.querySelectorAll('section.sec').forEach(x=>ob.observe(x))}
})();
'''
S.body.append(js)
out = str(S)
txt = re.sub(r'data:[^"\')]{200,}', '', out)
print('leftover:', [w for w in ['Lux', '럭스나인', 'Luxnine', 'ChatGPT', 'Sites'] if w in txt])
OUT.write_text(out, encoding='utf8')
print('ok', len(out), 'sections', len(sections), 'cards', len(cards))
