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
N = lambda i: '{{n:' + i + '}}'   # 단계 번호는 조립 때 자동으로 채운다
add(0, 'outcome', '원격 두 번으로 끝낼 것 · 지금 진행 상황',
    '<p>강현주 차장님 PC에 원격으로 <b>두 번</b> 접속합니다. 1차는 구글 안에 ECS 인력 가동 맵의 자리를 만들고, 2차는 코드를 회사 GitHub로 옮기고 차장님의 Claude(회사 Team 계정)로 직접 고칠 수 있게 연결합니다.</p>'
    + table(['회차', '끝나면 남는 것', '언제'], [
        ['<b>1차</b> 구글 세팅 (PART 1~4)', '원본 시트 [전체 리스트] · 보호 / 드라이브 ECS MAP · 스냅샷 / 데이터 시트(탭 12개) / Apps Script + 수요일 자동 실행 / <b>웹 앱 주소</b>(준비 중 화면) / [권한] 탭에 사장님', '약 1시간'],
        ['<b>2차</b> 회사 GitHub · Claude (PART 5~6)', '회사 GitHub 조직 · 저장소 이전 / 자동 배포 등록 / <b>실제 대시보드 첫 반영</b> / 차장님 Claude 연결 · 연습', '코치 v0.6 준비 완료 · 약 1시간'],
    ])
    + '<h3>진행 상황 (2026-12-03 원격 1차 기준)</h3>'
    + table(['단계', '상태'], [
        ['[전체 리스트] 탭 · 211명 입력 · 보호', '<b>완료</b>'],
        ['원본 시트 공유 — 링크 공유 유지 + 보호로 결정', '<b>완료</b> (ERP 탭 보호 · 공유 톱니 설정은 확인 필요)'],
        ['스냅샷 폴더 · 데이터 시트(ECS PROJECT DATA)', '<b>완료</b>'],
        ['Apps Script · 스크립트 속성 3개 · setupAll · 트리거', '<b>완료</b> — 팀 탭 12개 · 전체 리스트 211명 연결 확인'],
        ['웹 앱 첫 배포 · 접속 확인', '<b>완료</b> — 회사 계정 표시 확인'],
        ['[권한] 탭에 사장님 추가 (' + N('viewers') + '단계)', '<b>남음</b>'],
        ['백업 관리자 · 코치 편집자 공유 (' + N('share') + '단계)', '<b>남음</b>'],
        ['화면 이름 “ECS PROJECT”로 바꾸기', '<b>결정 대기</b> — 범위 정하면 코치가 앱 코드에서 변경'],
        ['2차 전체', '코치 준비 후'],
    ])
    + note('why', '로그인 · 권한 승인 · 소유는 모두 <b>차장님 회사 계정</b> 이름으로 남아야 합니다. 그래서 차장님 PC에서, 차장님이 로그인한 상태로 세팅합니다. 비밀번호 · 2단계 인증 · 권한 승인 버튼은 차장님이 직접 누르십니다.'))

add(0, 'journey', '전체 순서 한눈에',
    '<div class="journey">' + ''.join('<div class="jband ' + c + '"><p class="jband-h"><s></s>' + t + '</p><div class="jsteps">' + ''.join('<a class="jstep" href="#' + i + '"><b>' + N(i) + '</b><span>' + a + '</span><em>' + e + '</em></a>' for i, a, e in items) + '</div></div>' for c, t, items in [
        ('doc', '준비', [('accounts', '계정 구성', '누가 무엇을'), ('prep', '사전 확인', '접속 전'), ('idhow', 'ID 꺼내기', '주소에서')]),
        ('build', '1차 · 원본 시트 · 저장소', [('roster', '전체 리스트', '탭 · 명단'), ('protect', '보호', '명단 · ERP'), ('sharing', '공유', '링크 유지'), ('folder', '폴더', '드라이브 웹'), ('datasheet', '데이터 시트', '제한됨')]),
        ('build', '1차 · Apps Script · 웹 앱', [('props', '속성', '이름 = 값'), ('code', '코드', 'Code.gs'), ('run', '실행 · 승인', 'setupAll'), ('deploy', '웹 앱', 'ECS 전체'), ('viewers', '열람자', '권한 탭')]),
        ('polish', '2차 · 회사 GitHub · Claude', [('gh-org', '조직', '회사 소유'), ('gh-transfer', '이전', '코치'), ('clasp', '자동 배포', '로그인 정보'), ('firstpush', '첫 반영', '재승인'), ('claude', 'Claude', 'Team'), ('practice', '연습', '수정 1건')]),
    ]) + '</div>'
    + note('tip', '각 단계 끝의 <b>이 단계 완료</b>를 체크하면 왼쪽 목차에 표시됩니다(이 브라우저에만 저장). 원격 도구의 <b>클립보드 공유</b>가 켜져 있으면 [복사하기] → 원격 화면에서 <b>Ctrl+V</b>로 바로 붙습니다.'))

add(0, 'accounts', '최종 계정 구성 (확정)',
    table(['영역', '계정', '권한 · 하는 일'], [
        ['<b>Google Workspace</b><br>(회사 도메인)', '강현주 차장 계정 — <b>소유</b>', '데이터 시트 · 드라이브 폴더 · Apps Script · 자동 실행 · 웹 앱 배포 · 자동 배포 로그인 정보'],
        ['', '백업 관리자(인사팀 과장님)', '데이터 시트 · Apps Script <b>편집자</b>, [권한] 탭 관리자'],
        ['', '팀장 12명', '원본 시트 작성(지금처럼, 링크 공유). 대시보드는 [권한] 탭에 넣을 때만 열람'],
        ['', '<b>사장님(대표)</b>', '웹 앱 주소 + [권한] 탭 <b>열람(전체)</b>. 시트 공유 없음'],
        ['', '코치', '데이터 시트 · Apps Script 편집자 — <b>지원 기간에만</b>'],
        ['<b>GitHub</b>', '회사 조직 ' + ORG + ' (무료) — 소유자: 차장님 · 백업 관리자', '저장소 <code>ecsproject</code>(비공개) 이전. 회원 2단계 인증. Secret <code>CLASPRC_JSON</code> · 변수 <code>SCRIPT_ID</code> · <code>DEPLOYMENT_ID</code>'],
        ['', '코치(peopleinside7)', '외부 협력자(쓰기) — 지원 종료 시 회수'],
        ['<b>Claude</b>', '회사 Team 계정 — 차장님 좌석', '<code>claude.ai/code</code>에서 <b>ecsproject만</b> 연결 → 수정은 PR로'],
    ])
    + '<h3>누가 대시보드를 볼 수 있나 — 문 두 개</h3>'
    + table(['문', '설정 위치', '지금 설정'], [
        ['① 회사 계정인가', '웹 앱 배포 › 액세스 권한이 있는 사용자', '<b>ECS의 모든 사용자</b> (회사 밖 차단)'],
        ['② 허용 목록에 있나', '데이터 시트 <b>[권한] 탭</b>', '차장님(관리자) · 사장님(열람) — 여기 없으면 “열람 권한이 없습니다”'],
    ])
    + note('trap', '조직 이름으로 정한 <b>ecs-project</b>는 GitHub에 이미 같은 이름의 조직이 있습니다(2023년 생성). 회사 것인지 확인하고, 아니면 <b>ecs-project-hr</b> · <b>ecstelecom-project</b>처럼 비어 있는 이름을 씁니다.')
    + '<h3>수정 → 반영 흐름 (2차 이후)</h3>'
    + steps([
        '차장님: <b>claude.ai/code</b>에서 한국어로 수정 요청 → Claude가 수정 · 검사 · CHANGELOG · <b>PR</b>',
        'GitHub Actions가 검사 자동 실행 — 통과하지 못하면 합칠 수 없음',
        '차장님: PR <b>[Merge]</b> → 테스트 주소(/dev)에 자동 반영 → 확인',
        '차장님: Actions <b>[운영 배포]</b> → 실제 주소(/exec) 반영. 되돌리기는 이전 버전 번호',
    ]))

add(0, 'prep', '사전 확인 (접속 전에)',
    table(['확인할 것', '상태'], [
        ['회사 <b>Google Workspace</b>', '<b>확정</b> — ecstel 회사 도메인 (웹 앱 접속 계정 표시로 확인됨)'],
        ['소유 · 백업 관리자', '<b>확정</b> — 차장님 · 인사팀 과장님'],
        ['Claude 요금제', '<b>확정</b> — 회사 Team (좌석에 Claude Code가 켜져 있는지 Team 관리자에게 확인)'],
        ['GitHub 조직 이름', '<b>확인 필요</b> — ecs-project 사용 중'],
        ['사장님 · 백업 관리자 <b>회사 메일 주소</b>', '[권한] 탭 · 공유에 필요'],
        ['Workspace 관리자 연락처', 'Apps Script · clasp 로그인이 막히면 허용 요청'],
        ['원격 도구 <b>클립보드 공유</b>', '복사 카드를 원격 화면에 붙이기 (화면 가운데 “공유 중” 초록 표시는 원격 도구 표시 — 무시)'],
        ['차장님 PC <b>Chrome</b>에 회사 계정 로그인', '오른쪽 위 프로필 “현주”'],
    ])
    + note('trap', 'Chrome에 계정이 여러 개 로그인돼 있으면 구글 문서가 <b>엉뚱한 계정</b>으로 열리기 쉽습니다. 세팅하는 동안은 회사 계정 하나만 쓰는 Chrome 프로필을 쓰세요.'))

add(0, 'idhow', '기록표 · 주소에서 ID 꺼내는 법',
    '<p>세팅 중에 ID · 주소가 여러 개 나옵니다. <b>코치 PC 메모장</b>에 기록표를 붙여 두고 채웁니다. 화면 글자를 보고 손으로 옮기면 l · I · 0 · O가 틀리기 쉬우니 <b>항상 주소창에서 복사</b>합니다.</p>'
    + card('0-1', '세팅 기록표 (코치 PC 메모장)', '''ECS MAP 구글 세팅 기록표
[1차] 날짜: 2026-  -
소유 계정 (차장님 회사 메일):
원본 시트 ID (주간회의_FY26):
스냅샷 폴더 ID:
데이터 시트 ID:
스크립트 ID:
웹 앱 주소 (/exec):
웹 앱 배포 ID (AKfycb…):
접속 계정 표시 확인 (Y/N):
사장님 회사 메일 ([권한] 탭):
백업 관리자 회사 메일:
[2차] 날짜: 2026-  -
차장님 GitHub 아이디:
백업 관리자 GitHub 아이디:
GitHub 조직 이름:
저장소 주소: https://github.com/<조직 이름>/ecsproject
CLASPRC_JSON 등록 (Y/N):
변수 SCRIPT_ID · DEPLOYMENT_ID 등록 (Y/N):
첫 반영 뒤 setupAll 재승인 (Y/N):
Claude ↔ GitHub 연결 (Y/N):
메모:''', '코치 PC 메모장 (원격 화면 아님)', '코치')
    + table(['무엇', '어디서', '주소 모양 — <b>굵은 부분</b>만 남김'], [
        ['시트 ID', '그 시트를 연 Chrome 주소창', path('docs.google.com/spreadsheets/d/<b>1XQfi…HxoY</b>/edit#gid=0')],
        ['폴더 ID', 'drive.google.com에서 그 폴더를 <b>더블클릭해 들어간</b> 상태의 주소창', path('drive.google.com/drive/folders/<b>1HDj…P64S</b>?usp=…')],
        ['스크립트 ID', 'Apps Script 왼쪽 톱니 › ID › [복사]', '— (복사 버튼)'],
        ['웹 앱 주소', '배포 완료 창 › 웹 앱 URL', path('script.google.com/a/macros/<i>회사도메인</i>/s/AKfycb…/exec') + ' 전체'],
        ['웹 앱 배포 ID', '배포 완료 창 › 배포 ID, 또는 웹 앱 주소의 /s/ 뒤', path('…/s/<b>AKfycb…FaT5</b>/exec')],
    ])
    + steps([
        '주소창을 한 번 클릭 → <b>Ctrl+C</b> → 메모장에 <b>Ctrl+V</b>.',
        '앞부분(<code>…/d/</code>, <code>…/folders/</code>)을 지웁니다.',
        '뒷부분(<code>/edit</code>부터, <code>?</code>부터)을 지웁니다. 남은 영문 · 숫자 덩어리(30~45자, - _ 포함)가 ID입니다.',
    ])
    + note('trap', '<b>파일 탐색기(노란 폴더 창, 왼쪽에 내 PC · 문서 · 사진)는 구글 드라이브가 아닙니다.</b> 거기서 만든 폴더에는 ID가 없고 Apps Script가 찾지 못합니다. 폴더 · 시트는 모두 Chrome의 <b>drive.google.com</b>에서 만듭니다.'))

# ---------------- PART 1 ----------------
add(1, 'roster', '[전체 리스트] 탭 만들기 · 명단 넣기',
    steps([
        '원격 화면에서 <b>주간회의_FY26</b> 구글시트를 엽니다.',
        '왼쪽 아래 <b>+</b>(시트 추가) → 새 탭 이름을 더블클릭해 카드로 바꿉니다.',
        '<b>A1</b> 칸에 머리글 카드를 붙입니다. A1 · B1 · C1에 나뉘어 들어갑니다.',
        '기존 엑셀 [전체 리스트]에서 <b>첫 사람부터 마지막 사람까지</b> 성명 · 직무 · 부서 세 열을 복사해 <b>A2</b>에 붙입니다.',
    ])
    + card('1-1', '탭 이름', '전체 리스트', '새 탭 이름 칸 (띄어쓰기 한 칸 포함)')
    + card('1-2', '머리글 (A1에 붙이기)', '성명\t직무\t부서', '[전체 리스트] 탭의 A1 칸')
    + note('check', '명단이 비어 있으면 setupAll 로그에 <b>“전체 리스트 탭 : 있음 (0명)”</b>이 나옵니다. 넣은 뒤 다시 실행해 <b>(211명)</b>처럼 사람 수가 나오면 정상입니다. 이름은 팀장님들이 팀 시트에 적는 표기와 <b>글자까지 같게</b>, 관리직은 직무를 <b>관리자</b>로, 부서는 R2 · R32처럼 팀 탭 이름과 같게.'))

add(1, 'protect', '보호 — [전체 리스트] · ERP 탭',
    steps([
        '[전체 리스트] 탭 이름 <b>오른쪽 클릭 › 시트 보호</b> (메뉴: ' + path('데이터 › 시트 및 범위 보호') + ').',
        '설명 칸에 카드를 붙이고 <b>권한 설정</b> › <b>이 범위를 수정할 수 있는 사용자 제한</b> › <b>맞춤</b>에서 차장님 · 백업 관리자만 → <b>완료</b>.',
        '같은 방법으로 <b>ERP</b>(금액) 탭도 보호합니다.',
    ])
    + card('1-3', '보호 설명', '인사 담당 관리 — 입퇴사 반영용 (수정 문의: 인사팀)', '시트 보호 › 설명 칸')
    + note('why', '팀장님들이 실수로 명단을 지우면 그 주의 예비 인력 · 가동률이 모두 틀어집니다. 앱은 [전체 리스트] 탭이 없으면 정제를 멈춥니다(v0.4.7).'))

add(1, 'sharing', '원본 시트 공유 — 링크 공유 유지 (결정)',
    '<p>주간회의_FY26은 지금처럼 <b>“ECS — 링크가 있는 사용자 편집”</b>을 유지합니다(차장님 결정 · 팀장님 추가 작업 없음). 대신 보호와 공유 설정 하나로 보강합니다.</p>'
    + table(['', '시트 보호', '공유 권한(특정 사용자)'], [
        ['보호한 탭 수정 · 삭제', '✅ 막음', '✅ 막음'],
        ['보호한 탭(ERP 포함) 열어 보기 · 사본 · 내려받기', '❌ 못 막음', '✅ 막음'],
        ['편집자가 외부로 다시 공유', '공유 설정 톱니로 막음', '공유 설정 톱니로 막음'],
    ])
    + steps([
        '주간회의_FY26 오른쪽 위 <b>[공유]</b> › 창 오른쪽 위 <b>톱니(설정)</b> › <b>“편집자가 권한을 변경하고 공유할 수 있음”</b> 체크 해제.',
        '일반 액세스는 <b>바꾸지 않습니다.</b>',
    ])
    + note('trap', '일반 액세스를 바꾸려다 <b>“상위 폴더의 액세스 권한을 삭제하시겠습니까?”</b> 창이 뜨면 <b>[취소]</b>. [상위 항목에서 삭제]는 폴더 「주간회의(매주_화)」 전체와 그 안의 다른 파일까지 막아 팀장님 접근이 끊길 수 있습니다.')
    + note('why', '대시보드는 원본을 <b>읽기만</b> 하고 ERP 탭은 아예 읽지 않습니다. 결과 데이터는 별도 시트 + 허용 목록이라 원본의 링크 공유가 대시보드 보안에 영향을 주지 않습니다. ERP 금액을 회사 직원이 보면 안 되는 상황이 되면 그때 이 시트만 “제한된 폴더”로 옮겨 막습니다.'))

add(1, 'srcid', '원본 시트 ID 기록',
    steps(['주간회의_FY26 주소창에서 <b>/d/</b>와 <b>/edit</b> 사이를 복사해 기록표 <b>원본 시트 ID</b>에 적습니다 (' + N('idhow') + '단계 방법).'])
    + note('check', 'Apps Script는 차장님 계정 이름으로 이 시트를 읽습니다. 차장님이 소유자 · 편집자면 따로 할 일이 없습니다.'))

# ---------------- PART 2 ----------------
add(2, 'folder', '드라이브 폴더 만들기 (Chrome · drive.google.com)',
    steps([
        'Chrome 새 탭 → <b>drive.google.com</b> → 오른쪽 위 프로필이 “현주”인지 확인.',
        '<b>[+ 신규] › 새 폴더</b> → <b>ECS MAP</b> → 더블클릭해 들어가서 다시 <b>[+ 신규] › 새 폴더</b> → <b>스냅샷</b>.',
        '<b>스냅샷</b> 폴더를 <b>더블클릭해 들어간 뒤</b> 주소창 <code>folders/</code> 뒤 글자를 기록표 <b>스냅샷 폴더 ID</b>에 적습니다.',
        '두 폴더 모두 [공유]에서 일반 액세스가 <b>제한됨</b>인지 확인합니다.',
    ])
    + card('2-1', '상위 폴더 이름', 'ECS MAP', '드라이브 › 새 폴더 이름')
    + card('2-2', '하위 폴더 이름', '스냅샷', 'ECS MAP 폴더 안 › 새 폴더 이름')
    + note('why', '스냅샷 폴더에는 앱이 저장 파일(<code>state.json</code> · <code>week_날짜.json</code>, 원문 포함)을 자동으로 만듭니다. <b>비워 두고</b>, 주간회의_FY26 · 데이터 시트는 넣지 않습니다.')
    + note('trap', 'PC 파일 탐색기의 <code>ECS 프로젝트 › 스냅샷</code> 같은 폴더는 쓰지 않습니다. 비어 있으면 지워도 됩니다.'))

add(2, 'datasheet', '데이터 시트 만들기 — 반드시 “제한됨”',
    steps([
        '<b>ECS MAP</b> 폴더 안에서 <b>[+ 신규] › Google 스프레드시트 › 빈 스프레드시트</b>.',
        '제목을 정합니다(예: ECS PROJECT DATA — 이름은 자유, 코드는 이름으로 찾지 않음).',
        '<b>[공유]</b> 버튼에 <b>자물쇠</b>가 있으면 제한됨 = 정상. 링크 공유로 돼 있으면 <b>제한됨</b>으로 바꿉니다(이 폴더는 앱 전용이라 상위 폴더 창이 떠도 바꿔도 됨).',
        '주소창의 시트 ID를 기록표에 적습니다. 탭은 만들지 않습니다(setupAll이 자동 생성, 빈 “시트1”은 자동 삭제).',
    ])
    + note('trap', '이 시트에는 실명 · 투입 · 예비 · 권한 목록이 쌓입니다. 대표님 · 팀장님께 <b>공유하지 않습니다</b> — 웹 앱 화면으로만 봅니다.'))

# ---------------- PART 3 ----------------
add(3, 'editor', 'Apps Script 편집기 열기 · 시간대',
    steps([
        '데이터 시트 메뉴 ' + path('확장 프로그램 › Apps Script') + ' → 새 탭에 편집기.',
        '(선택) 왼쪽 위 프로젝트 이름을 바꿉니다. 이름은 동작과 무관합니다.',
        '왼쪽 <b>톱니(프로젝트 설정)</b> › <b>시간대</b> = <b>(GMT+09:00) 서울</b>.',
        '같은 화면 <b>ID › 스크립트 ID</b> [복사] → 기록표. <b>스크립트 ID는 스크립트 속성에 넣지 않습니다</b>(2차 GitHub 변수용).',
    ])
    + card('3-1', '프로젝트 이름 (선택)', 'ECS MAP', 'Apps Script › 프로젝트 이름')
    + note('check', '왼쪽 세로 아이콘: ⓘ 개요 · <b>&lt;&gt; 편집기</b> · 기록 · <b>⏰ 트리거</b> · 실행 · <b>⚙ 프로젝트 설정</b>.'))

add(3, 'props', '스크립트 속성 3개 — 속성 = 영어 이름, 값 = ID',
    '<p>' + path('⚙ 프로젝트 설정 › 맨 아래 스크립트 속성') + '. 처음이면 <b>[스크립트 속성 추가]</b>(흰 버튼, 입력 칸 아래 왼쪽), 이미 저장했으면 먼저 <b>[스크립트 속성 수정]</b>을 눌러야 추가 버튼이 나옵니다.</p>'
    + table(['속성 (왼쪽 칸 — 카드 복사)', '값 (오른쪽 칸)', '어디서'], [
        ['<code>SOURCE_SHEET_ID</code>', '주간회의_FY26 시트 ID', '기록표 · ' + N('srcid') + '단계'],
        ['<code>ADMIN_EMAILS</code>', '차장님 회사 메일 (백업 관리자도 넣으면 <code>,</code>로)', '화면 오른쪽 위 프로필 “현주” 클릭'],
        ['<code>SNAPSHOT_FOLDER_ID</code>', '스냅샷 폴더 ID', '기록표 · ' + N('folder') + '단계'],
    ])
    + card('3-2', '속성 이름 ①', 'SOURCE_SHEET_ID', '스크립트 속성 › 속성 칸')
    + card('3-3', '속성 이름 ②', 'ADMIN_EMAILS', '스크립트 속성 › 속성 칸')
    + card('3-4', '속성 이름 ③', 'SNAPSHOT_FOLDER_ID', '스크립트 속성 › 속성 칸')
    + steps(['세 줄을 다 넣고 파란 <b>[스크립트 속성 저장]</b>.'])
    + note('trap', '자주 하는 실수: ① 속성 칸에 ID나 “주간회의_FY26”을 넣음 ② 값 칸에 <b>스크립트 ID</b>를 넣음 ③ 같은 속성 이름을 두 줄에 넣음 ④ 값 끝에 <code>/edit</code> · <code>?usp=</code> · 빈칸이 남음. 값 칸 클릭 → <b>End</b> 키로 끝을 확인하세요.'))

add(3, 'code', 'Code.gs 붙여넣기',
    steps([
        '왼쪽 <b>&lt;&gt;</b> — 가운데 <code>function myFunction() { }</code>가 보이는 곳이 편집기입니다.',
        '코드 영역 클릭 → <b>Ctrl+A</b> → <b>Delete</b>.',
        '아래 카드를 붙이고 <b>Ctrl+S</b>. 위쪽 “함수 없음” 자리에 <b>setupAll</b> 등이 나타나면 저장된 것입니다.',
    ])
    + card('3-5', 'Code.gs 전체 (원격 세팅용 1차 코드)', CODE_GS, 'Apps Script › Code.gs (기존 내용 지우고)')
    + note('why', '이 코드는 <b>탭 만들기 · 원본 연결 확인 · 수요일 자동 실행 · 준비 중 화면</b>만 합니다. 실제 대시보드는 2차에 GitHub에서 자동 배포로 덮어씁니다. 함수 이름(<code>weeklySync</code> · <code>doGet</code>)이 같아 자동 실행 · 웹 앱 주소가 그대로 이어집니다.'))

add(3, 'run', 'setupAll 실행 · 권한 승인',
    steps([
        '함수 칸 <b>setupAll</b> → <b>▷ 실행</b>.',
        '“승인 필요” › <b>권한 검토</b> › 차장님 계정 선택 — <b>차장님이 직접</b>.',
        '“확인하지 않은 앱”이 나오면 <b>고급</b> › <b>…(으)로 이동</b>. 회사 계정이면 바로 넘어가기도 합니다.',
        '권한 선택 화면(한국어 또는 영어 <i>Select what … can access</i>): <b>☐ 모두 선택(Select all)</b> 체크 → ↓로 끝까지 내려 → <b>[계속](Continue)</b>.',
        '<b>실행 로그</b>에 “완료되었습니다” + “매주 수요일 10~11시 자동 실행을 등록했습니다”.',
    ])
    + card('3-6', '실행할 함수 이름', 'setupAll', '편집기 위쪽 함수 선택 칸')
    + table(['권한 항목 (영어)', '쓰는 곳'], [
        ['Drive 파일 보기 (See and download all your Google Drive files)', '스냅샷 폴더 확인'],
        ['Sheets 확인 · 수정 · 생성 (See, edit, create, and delete … Sheets)', '원본 읽기 · 데이터 시트 쓰기'],
        ['부재 중 실행 (Allow this application to run when you are not present)', '수요일 자동 실행'],
        ['이메일 주소 보기', '[권한] 탭 대조'],
    ])
    + note('check', '빨간 오류가 나와도 <b>앞부분은 이미 실행된 것</b>입니다. 예: “SNAPSHOT_FOLDER_ID 값이 없습니다”면 탭은 이미 만들어졌고 연결 확인 · 트리거만 안 된 상태 → 속성을 넣고 <b>setupAll을 다시 실행</b>. 여러 번 실행해도 중복으로 생기지 않습니다.'))

add(3, 'verify', '결과 확인 — 어디서 무엇을 보나',
    table(['어디서', '어떻게', '정상'], [
        ['실행 로그', '편집기 아래 [실행 로그]', '원본 시트 · 팀 탭 <b>12개</b> · 전체 리스트 <b>있음 (211명)</b> · 스냅샷 · 실행 계정 = 차장님 · 완료되었습니다'],
        ['데이터 시트 탭', '데이터 시트 탭에서 <b>F5</b> → 맨 아래 탭 줄 (많으면 ▶ 또는 왼쪽 아래 ≡)', '12개: 프로젝트 · 투입 · 예비 · 이력 · 사전 · 오류 · 설정 · 권한 · 상태덮어쓰기 · 예비조정 · 작업기록 · <b>연결확인</b>'],
        ['[권한] 탭', '탭 클릭', '2행 <code>차장님 메일 | 운영자 | 관리자</code> (ADMIN_EMAILS에 넣은 수만큼)'],
        ['트리거', 'Apps Script 왼쪽 <b>⏰</b>', '<code>weeklySync</code> · 시간 기반 · 매주 수요일 · 오전 10시~11시 — <b>1개</b>'],
    ]))

# ---------------- PART 4 ----------------
add(4, 'deploy', '웹 앱 첫 배포 — ECS의 모든 사용자',
    steps([
        '오른쪽 위 파란 <b>[배포] ▼ › 새 배포</b> → <b>유형 선택</b> 옆 톱니 › <b>웹 앱</b>.',
        '설명 칸에 카드.',
        '<b>다음 사용자 인증 정보로 실행</b>: <b>나 (차장님 메일)</b>',
        '<b>액세스 권한이 있는 사용자</b>: <b>ECS의 모든 사용자</b> — “나만” ❌(사장님 못 봄) · “Google 계정이 있는 모든 사용자” · “모든 사용자” ❌(회사 밖)',
        '<b>[배포]</b> → 권한 화면이 한 번 더 뜨면 <b>Select all › Continue</b>.',
        '완료 창의 <b>웹 앱 URL</b> · <b>배포 ID</b> → 기록표.',
    ])
    + card('4-1', '배포 설명', 'v0.0 준비 중 화면 (원격 세팅)', '새 배포 › 설명 칸')
    + note('why', '배포 창에는 “특정 사람만” 선택지가 없습니다. 회사 계정으로 한 번 거르고(①), 실제 대시보드 코드가 <b>[권한] 탭</b>으로 한 번 더 거릅니다(②). 이 주소는 앞으로 <b>바뀌지 않습니다</b>.'))

add(4, 'access', '접속 확인',
    steps(['웹 앱 주소(…/exec)를 Chrome 새 탭에서 엽니다.'])
    + table(['화면', '뜻'], [
        ['“ECS 인력 가동 맵 · 대시보드를 준비하고 있습니다 · <b>접속 계정: 차장님 메일</b>”', '정상 — 기록표 접속 계정 표시 <b>Y</b>'],
        ['접속 계정 “확인 불가”', '회사 밖 계정으로 열림 → Chrome 프로필을 회사 계정으로'],
    ])
    + note('check', '지금은 세팅용 “준비 중” 화면이라 데이터가 없습니다. 화면 이름(“ECS 인력 가동 맵”)을 “ECS PROJECT”로 바꾸려면 편집기가 아니라 <b>GitHub 앱 코드</b>에서 바꿉니다(코치) — 2차 반영 때 함께 적용.'))

add(4, 'viewers', '[권한] 탭 — 사장님 추가 (볼 사람 정하기)',
    steps([
        '데이터 시트 <b>[권한]</b> 탭 → 차장님 줄 아래 빈 행에 한 줄 추가합니다.',
        'A열 <b>사장님 회사 메일</b> · B열 이름 · 직책 · C열 역할 카드.',
        '앞으로 볼 사람을 늘릴 때도 여기 한 줄씩. 빼려면 그 줄 삭제.',
    ])
    + card('4-3', '역할 — 열람자', '열람(전체)', '[권한] 탭 C열')
    + card('4-4', '역할 — 관리자 (백업 관리자)', '관리자', '[권한] 탭 C열')
    + table(['역할', '대시보드에서'], [
        ['관리자', '전체 화면 + 관리자 메뉴(동기화 · 사전 · 예비 조정 · 권한)'],
        ['열람(전체)', '대시보드 · 예비 인력 화면만. 관리자 메뉴 없음'],
        ['열람(자기 팀)', '(예정 — 지금은 열람(전체)와 같음)'],
    ])
    + note('trap', '메일은 <b>회사 구글 계정</b>이어야 합니다(개인 gmail ❌). 오타가 있으면 그 사람은 “열람 권한이 없습니다” 화면을 봅니다.'))

add(4, 'share', '백업 관리자 · 코치에게 편집자 공유',
    steps([
        '데이터 시트 <b>[공유]</b> › 백업 관리자 회사 메일 · 코치 구글 메일 → <b>편집자</b> → 메시지 카드 → <b>보내기</b>.',
        '드라이브 <b>ECS MAP</b> 폴더도 백업 관리자에게 <b>편집자</b>로 공유.',
        '일반 액세스는 <b>제한됨</b> 그대로.',
    ])
    + card('4-2', '공유 메시지', 'ECS 인력 가동 맵 운영 · 유지보수용 편집 권한입니다. 데이터 시트와 Apps Script 수정에만 사용합니다.', '공유 창 › 메시지 칸')
    + note('why', '시트에 묶인 Apps Script는 시트 편집자가 함께 고칠 수 있습니다. 코치 권한은 지원이 끝나면 회수합니다.'))

add(4, 'after1', '1차 마무리 점검',
    table(['점검', '완료'], [
        ['[전체 리스트] 탭 · 명단 211명 · 보호', '☐'], ['ERP 탭 보호 · 공유 톱니 “편집자 공유” 끔', '☐'],
        ['드라이브 ECS MAP / 스냅샷 (제한됨)', '☐'], ['데이터 시트 제한됨 · 탭 12개 · [연결확인] 정상', '☐'],
        ['스크립트 속성 3개 · 트리거 weeklySync 1개', '☐'], ['웹 앱 주소 · 접속 계정 표시', '☐'],
        ['[권한] 탭: 차장님(관리자) · 사장님(열람)', '☐'], ['백업 관리자 · 코치 편집자 공유', '☐'],
        ['기록표 1차 칸 모두 채움', '☐'],
    ])
    + note('tip', '1차 이후 코치가 실제 대시보드 · 자동 배포(v0.6, GitHub에 준비 완료)를 확인하고 2차 일정을 잡습니다.'))

# ---------------- PART 5 ----------------
add(5, 'gh-account', 'GitHub 계정 만들기 · 2단계 인증 (차장님 · 백업 관리자)',
    steps([
        '<b>github.com/signup</b>에서 <b>회사 메일</b>로 가입 → 메일 인증 코드 입력.',
        '프로필 › ' + path('Settings › Password and authentication › Two-factor authentication › Enable') + ' — 휴대폰 인증 앱으로 QR.',
        '<b>복구 코드(Recovery codes)</b>를 내려받아 회사 보안 보관함에 둡니다.',
        '백업 관리자도 같은 방법으로(본인 PC에서 미리 해도 됨).',
    ])
    + note('trap', '비밀번호 · 인증 코드는 <b>본인이 직접</b>. 코치는 화면만 안내합니다.'))

add(5, 'gh-org', '회사 조직(Organization) 만들기',
    steps([
        '차장님 GitHub로 <b>github.com/organizations/plan</b> › <b>Free</b>.',
        '<b>Organization name</b>에 확정한 이름(이미 쓰면 빨간 글씨). <b>Contact email</b> 차장님 회사 메일, <b>belongs to</b> = <b>A business or institution</b> › 회사 이름.',
        '<b>People › Invite member</b>: 백업 관리자 = <b>Owner</b>, 코치 = <b>Member</b>.',
        ' ' + path('Settings › Authentication security') + ' › <b>Require two-factor authentication</b>.',
    ])
    + card('5-1', '초대할 코치 GitHub 아이디', 'peopleinside7', 'People › Invite member 검색 칸')
    + note('why', '조직은 특정 개인이 아니라 <b>회사 공동 계정</b>입니다. 만든 사람(차장님)과 백업 관리자 두 명이 소유자라 한 분이 자리를 비워도 끊기지 않습니다.'))

add(5, 'gh-transfer', '저장소 이전 · 권한 정리 (코치)',
    steps([
        '코치: ' + path('peopleinside7/ecsproject › Settings › Danger Zone › Transfer') + ' › 새 소유자 = 조직 이름.',
        '새 주소 ' + path('github.com/&lt;조직 이름&gt;/ecsproject') + '에서 태그(v0.6.0 …) · 이력 · releases 확인.',
        '조직 <b>People</b> › 코치 <b>Convert to outside collaborator</b> · 저장소 ' + path('Settings › Collaborators') + ' 코치 = <b>Write</b>.',
        '저장소 ' + path('Settings › Branches') + ' › <b>main</b> 보호: <b>PR 필수</b> · <b>검사(“검사 (run_all.sh)”) 통과 필수</b>.',
    ])
    + note('check', '예전 주소로 들어와도 GitHub가 새 주소로 연결합니다. 이전 후 코치 개인 사본은 남기지 않습니다.'))

# ---------------- PART 6 ----------------
add(6, 'clasp', '자동 배포 로그인 정보 · 변수 등록 (차장님 PC · 1회)',
    steps([
        '차장님 계정으로 <b>script.google.com/home/usersettings</b> › <b>Google Apps Script API</b> = <b>사용</b>.',
        '시작 메뉴 › <b>PowerShell</b> → Node.js 설치 카드 → 끝나면 PowerShell <b>닫고 다시 열기</b>.',
        'clasp 로그인 카드 → 브라우저에서 <b>차장님 회사 계정</b> › <b>허용</b> → “Logged in”.',
        '로그인 정보 복사 카드(화면에 안 나오고 클립보드로).',
        'GitHub 저장소 ' + path('Settings › Secrets and variables › Actions') + ' › <b>Secrets</b> › New repository secret › Name 카드 · Secret 칸 <b>Ctrl+V</b> › Add secret.',
        '같은 화면 <b>Variables</b> 탭 › New repository variable 두 번: 이름 카드 + 값은 기록표의 <b>스크립트 ID</b> · <b>웹 앱 배포 ID</b>.',
        'PC 로그인 파일 삭제 카드.',
    ])
    + card('6-1', 'Node.js 설치 (PowerShell)', 'winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements', '차장님 PC PowerShell')
    + card('6-2', 'clasp 로그인 (PowerShell)', 'npx -y @google/clasp@2.4.2 login', '차장님 PC PowerShell (새로 연 창)')
    + card('6-3', '로그인 정보를 클립보드로 (PowerShell)', 'Get-Content "$env:USERPROFILE\\.clasprc.json" -Raw | Set-Clipboard', '차장님 PC PowerShell')
    + card('6-4', 'Secret 이름', 'CLASPRC_JSON', 'GitHub › Secrets › Name')
    + card('6-8', '변수 이름 ① — 값: 스크립트 ID', 'SCRIPT_ID', 'GitHub › Variables › Name')
    + card('6-9', '변수 이름 ② — 값: 웹 앱 배포 ID', 'DEPLOYMENT_ID', 'GitHub › Variables › Name')
    + card('6-5', 'PC 로그인 파일 삭제 (PowerShell)', 'Remove-Item "$env:USERPROFILE\\.clasprc.json"; Set-Clipboard -Value " "', '차장님 PC PowerShell')
    + note('trap', '로그인 정보는 차장님 계정의 Apps Script · 드라이브 일부에 접근할 수 있습니다. <b>GitHub Secret 말고는 어디에도 남기지 않습니다.</b> 비밀번호를 바꾸면 이 단계를 다시 합니다.'))

add(6, 'firstpush', '실제 대시보드 첫 반영 · 재승인 · 운영 배포',
    steps([
        '저장소 <b>Actions</b> › <b>검사</b> › 가장 최근 실행 › <b>Re-run all jobs</b> → “테스트 주소(/dev)에 반영”이 초록색이면 Apps Script에 실제 코드가 올라간 것.',
        'Apps Script 편집기를 새로고침 → 파일이 <code>00_parse · 01_app_core · Code · index</code>로 바뀐 것을 확인.',
        '<b>재승인 1회:</b> 함수 칸 <b>setupAll</b> › ▷ 실행 → 권한 화면에서 <b>Select all › Continue</b>(차장님). 실제 코드는 스냅샷 폴더에 <b>파일을 저장</b>하므로 드라이브 권한이 한 단계 넓어집니다. 이걸 안 하면 수요일 자동 실행이 멈춥니다.',
        '<b>Actions › 운영 배포 › Run workflow</b>(되돌릴 버전 칸은 비움) → 초록색이면 웹 앱 주소(/exec)가 실제 대시보드로 바뀜.',
        '웹 앱 주소에서 관리자로 <b>[주간 동기화]</b> → “완료되었습니다 — 주차 · 팀 · 항목 …” 문구와 대시보드 확인.',
        '사장님 계정으로 열어 대시보드만 보이고 관리자 메뉴가 없는지 확인(또는 [권한] 탭에 없는 계정으로 “열람 권한이 없습니다” 확인).',
    ])
    + note('check', 'Apps Script 왼쪽 ⏰에 <code>weeklySync</code>가 여전히 1개인지, 데이터 시트 [작업기록]에 “주간 동기화”가 쌓였는지 확인합니다.'))

add(6, 'claude', '차장님 Claude(회사 Team) ↔ 저장소 연결',
    steps([
        'Chrome <b>claude.ai</b> — 차장님 회사 Team 계정 로그인.',
        '<b>claude.ai/code</b> — 메뉴가 없으면 Team 관리자에게 Claude Code 사용 요청.',
        '<b>Connect GitHub</b> › 차장님 GitHub 로그인 › Claude GitHub 앱 설치 › 조직 선택.',
        '<b>Only select repositories</b> › <b>ecsproject</b>만 › Install.',
        'claude.ai/code에서 <b>&lt;조직 이름&gt;/ecsproject</b>가 보이면 완료.',
    ])
    + note('why', '차장님 PC에 개발 도구를 설치하지 않습니다. 수정 · 검사는 클라우드에서, 결과는 GitHub <b>PR</b>로 올라옵니다. 실명 데이터는 구글 안에만 있고 Claude에는 코드와 익명화 검사 자료만 보입니다.'))

add(6, 'practice', '연습 — 문구 하나 고쳐 운영까지',
    steps([
        'claude.ai/code에서 저장소 선택 → 연습 요청 카드.',
        'PR 화면 <b>Checks 초록색</b> 확인 → <b>Merge</b>.',
        '테스트 주소(Apps Script ' + path('배포 › 배포 테스트 › 웹 앱 URL') + ', 편집자만)에서 확인.',
        '<b>Actions › 운영 배포 › Run workflow</b> → 실제 주소에서 확인.',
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
    + note('trap', '[운영 배포] 전에는 사장님 화면이 바뀌지 않습니다. 문제가 생기면 [운영 배포]에 <b>이전 버전 번호</b>를 넣고 실행하면 바로 돌아갑니다.'))

add(6, 'vercel', '임시 데모 정리 (코치)',
    steps(['코치 Vercel › <b>ecsproject</b> › ' + path('Settings › Delete Project') + '.', '<b>ecsproject.vercel.app</b>이 안 열리는지 확인.'])
    + note('why', '테스트용 공개 데모에는 익명화 자료와 담당자 표기가 들어 있습니다. 운영판이 생기면 남겨 둘 이유가 없습니다.'))

# ---------------- PART 7 ----------------
add(7, 'rules', '운영 · 관리 규칙',
    table(['상황', '할 일', '누가'], [
        ['입사 · 퇴사 · 팀 이동', '원본 시트 [전체 리스트] 수정 (수요일 10시 전)', '차장님'],
        ['대시보드 볼 사람 추가 · 삭제', '데이터 시트 [권한] 탭 한 줄', '차장님 · 백업'],
        ['팀장 교체', '[권한] 탭(열람시킬 때) 수정', '차장님'],
        ['화면 · 기능 수정', 'claude.ai/code → PR → Merge → [운영 배포]', '차장님 (코치 지원)'],
        ['차장님 비밀번호 변경', N('clasp') + '단계 로그인 정보 다시', '차장님'],
        ['담당자 변경 · 퇴사', '파일 · 조직 소유 이전 → 새 담당자가 setupAll · ' + N('clasp') + '단계 · 웹 앱 배포 다시', '백업 관리자'],
        ['분기 1회', '[권한] 탭 · GitHub 조직 회원 · 원본 시트 공유 점검', '차장님'],
        ['코치 지원 종료', '데이터 시트 편집 권한 · GitHub 협력자 해제', '차장님'],
    ]))

add(7, 'trouble', '문제가 생기면',
    table(['화면 · 오류', '원인', '이렇게'], [
        ['“스크립트 속성에 SNAPSHOT_FOLDER_ID(또는 SOURCE_SHEET_ID) 값이 없습니다”', '속성 미입력 · 이름 오타 · 저장 안 함', N('props') + '단계 표대로 넣고 저장 → setupAll 다시'],
        ['“…openById… 권한이 없습니다” · “찾을 수 없습니다”', 'ID에 /edit 등이 섞임 · 다른 계정 시트', 'ID만 다시 복사'],
        ['“…getFolderById…” 오류', 'PC 폴더 · 다른 계정 폴더 ID', 'drive.google.com의 스냅샷 폴더 ID로'],
        ['전체 리스트 “있음 (0명)”', '머리글만 있고 명단 없음', N('roster') + '단계 4번 — A2부터 명단 붙이기'],
        ['폴더 ID를 못 찾음 · 주소가 안 바뀜', '파일 탐색기에서 봄 / 폴더를 선택만 함', 'Chrome drive.google.com에서 <b>더블클릭해 들어가기</b>'],
        ['“상위 폴더의 액세스 권한을 삭제하시겠습니까?”', '시트가 폴더 공유를 물려받음', '원본 시트: <b>[취소]</b> · ECS MAP 폴더: 바꿔도 됨'],
        ['“이 앱은 차단되었습니다” · 관리자 정책', 'Workspace 관리자가 막음', '회사 구글 관리자에게 Apps Script · clasp 허용 요청'],
        ['승인 창이 계속 다시 뜸', 'Chrome에 계정 여러 개', '회사 계정만 있는 Chrome 프로필'],
        ['“열람 권한이 없습니다” 화면', '[권한] 탭에 그 메일이 없음 · 오타 · 개인 gmail', '[권한] 탭 한 줄 추가 · 회사 메일로'],
        ['조직 이름에 빨간 글씨', '이미 쓰는 이름', '비어 있는 다른 이름'],
        ['winget · npx를 찾을 수 없음', '설치 관리자 없음 / PowerShell 안 닫음', 'nodejs.org LTS 설치 파일 / PowerShell 새로'],
        ['Claude에서 저장소가 안 보임', 'GitHub 앱 저장소 미선택', '조직 ' + path('Settings › GitHub Apps › Claude › Configure') + '에서 ecsproject 추가'],
        ['Actions 실패 “invalid_grant”', '로그인 정보 만료', N('clasp') + '단계 다시 → Secret 덮어쓰기'],
        ['Actions “SCRIPT_ID · DEPLOYMENT_ID가 필요합니다”', '변수 미등록', N('clasp') + '단계 Variables'],
        ['수요일 자동 실행이 멈춤 · “승인 필요”', '새 코드가 권한을 더 요구', '편집기에서 setupAll 한 번 실행 → 허용 (' + N('firstpush') + '단계)'],
    ])
    + note('tip', '오류 화면은 <b>실행 로그 전체를 캡처</b>해 코치에게 보내 주세요.'))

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
hero.append(f('<p class="brandmark">ECS 인력 가동 맵 · GOOGLE · GITHUB 원격 세팅 가이드 v3</p><h1>복사하고, 붙여 넣고,<br>구글과 회사 GitHub에 자리를 만듭니다</h1>'
              '<p class="lede">강현주 차장님 PC 원격 1차(구글 세팅)를 실제로 진행하며 확인한 내용을 반영한 판입니다. 1차는 원본 시트 → 드라이브 → Apps Script → 웹 앱 → 볼 사람, 2차는 회사 GitHub 이전 → 자동 배포 → 실제 대시보드 → 차장님 Claude 연결입니다. 코치 화면에 띄워 두고 [복사하기] → 원격 화면에서 Ctrl+V.</p>'
              '<div class="chips"><span class="chip">1차 약 1시간 · 2차 약 1시간</span><span class="chip">' + str(len(sections)) + '개 단계 · ' + str(len(cards)) + '개 입력 카드</span><span class="chip">로그인 · 권한 승인은 차장님 직접</span><span class="chip">2026.12.03 기준 · v3 (앱 v0.6)</span></div>'
              '<div class="hero-acts"><a class="linkbtn" href="#outcome">진행 상황</a><a class="linkbtn ghost" href="#idhow">ID 꺼내기</a><a class="linkbtn ghost" href="#viewers">볼 사람</a><a class="linkbtn ghost" href="#gh-account">2차 시작</a><a class="linkbtn ghost" href="#trouble">문제가 생기면</a></div>'
              '<div class="levelpath"><a class="lv" href="#prep">준비</a><span class="lv-arrow">›</span><a class="lv" href="#roster">원본 시트</a><span class="lv-arrow">›</span><a class="lv" href="#folder">드라이브</a><span class="lv-arrow">›</span><a class="lv" href="#props">Apps Script</a><span class="lv-arrow">›</span><a class="lv" href="#deploy">웹 앱</a><span class="lv-arrow">›</span><a class="lv" href="#gh-org">회사 GitHub</a><span class="lv-arrow">›</span><a class="lv" href="#firstpush">첫 반영</a><span class="lv-arrow">›</span><a class="lv" href="#claude">Claude</a></div>'))

S.main.clear(); nav = S.select_one('nav.toc'); nav.clear()
nav.append(f('<p class="toc-h">목차 <span id="progress-count">0 / ' + str(len(sections)) + '</span></p><button class="reset-progress pbtn ghost" type="button" data-action="reset">진도 초기화</button>'))
S.main.append(f('<details class="mtoc"><summary>목차 열기</summary><ol>' + ''.join('<li><a href="#' + i + '">' + t + '</a></li>' for p, i, t, b in sections) + '</ol></details>'))
parts = {0: ('PART 0', '먼저 읽기', '진행 상황 · 계정 구성 · 순서 · 접속 전 확인 · ID 꺼내기.'), 1: ('1차 · PART 1', '원본 시트 정리', '직원 명단 탭 · 보호 · 공유를 정리합니다.'),
         2: ('1차 · PART 2', '저장소 만들기', 'Chrome의 구글 드라이브에서 폴더와 데이터 시트를 만듭니다.'), 3: ('1차 · PART 3', 'Apps Script', '속성 3개 · 코드 · 실행 한 번으로 탭 · 연결 · 자동 실행을 만듭니다.'),
         4: ('1차 · PART 4', '웹 앱 · 볼 사람 · 마무리', '주소를 만들고 사장님을 허용 목록에 넣습니다.'), 5: ('2차 · PART 5', '회사 GitHub', '계정 · 조직을 만들고 저장소를 회사로 옮깁니다.'),
         6: ('2차 · PART 6', '자동 배포 · 실제 대시보드 · Claude', '로그인 정보를 등록하고 실제 화면을 올린 뒤 차장님 Claude를 연결합니다.'), 7: ('PART 7', '운영 · 문제 해결', '평소 관리 규칙과 실제로 겪은 오류의 대처입니다.')}
NUM = {sid: i + 1 for i, (p, sid, tt, bb) in enumerate(sections)}
sections = [(p, sid, re.sub(r'\{\{n:([\w-]+)\}\}', lambda m: '%02d' % NUM[m.group(1)], tt), re.sub(r'\{\{n:([\w-]+)\}\}', lambda m: '%02d' % NUM[m.group(1)], bb)) for p, sid, tt, bb in sections]
prev = None
for i, (part, id, title, body) in enumerate(sections, 1):
    if part != prev:
        n, t, d = parts[part]
        S.main.append(f('<div class="part"><span class="part-n">' + n + '</span><h2 class="part-t">' + t + '</h2><p class="part-d">' + d + '</p></div>')); nav.append(f('<p class="toc-part">' + n + ' · ' + t + '</p>')); prev = part
    S.main.append(f('<section class="sec" id="' + id + '"><h2><span class="h2n">' + f'{i:02}' + '</span>' + title + '</h2>' + body + '<label class="donebox"><input type="checkbox" data-progress="' + id + '"> 이 단계 완료</label></section>'))
    nav.append(f('<a href="#' + id + '"><b>' + f'{i:02}' + '</b>' + title + '</a>'))
S.main.append(f('<footer><p class="brandword">ECS MAP</p><p>ECS 인력 가동 맵 · 구글 · GitHub 원격 세팅 가이드 v3 · 2026.12.03 · 앱 v0.6<br>구글 · GitHub · Claude 화면의 메뉴 이름 · 위치는 업데이트에 따라 조금 다를 수 있습니다.</p></footer>'))

for s in list(S.find_all('script')): s.decompose()
for img in list(S.find_all('img')): img.decompose()
toast = S.select_one('#toast'); toast.clear()
js = S.new_tag('script')
js.string = r'''
(()=>{
const KEY='ecs-map-google-setup-guide-v3';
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
