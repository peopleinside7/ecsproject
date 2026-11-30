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
add(0, 'outcome', '오늘 원격으로 끝낼 것',
    '<p>강현주 차장님 PC에 원격으로 접속해 <b>구글 안에 ECS 인력 가동 맵이 들어갈 자리</b>를 만듭니다. 오늘은 그릇을 만드는 날이고, 실제 정제 코드는 이후 제 PC에서 GitHub의 코드를 올려 채웁니다.</p>'
    + table(['오늘 끝나면 남는 것', '어디에'], [
        ['원본 시트에 <b>[전체 리스트]</b> 탭 + 범위 보호', '주간회의_FY26 (지금 쓰는 시트)'],
        ['드라이브 폴더 <b>ECS MAP / 스냅샷</b>', '운영 계정 드라이브'],
        ['<b>ECS MAP 데이터</b> 시트 (탭 11개 자동 생성)', 'ECS MAP 폴더'],
        ['<b>Apps Script 프로젝트</b> + 매주 수요일 10시대 자동 실행', '데이터 시트 › 확장 프로그램'],
        ['<b>웹 앱 주소</b> 1개 (지금은 “준비 중” 화면)', '나중에 대표님 · 팀장님께 공유할 주소'],
    ])
    + note('why', '로그인 · 권한 승인 · 소유는 모두 <b>운영 계정</b>(차장님 계정 또는 공용 계정) 이름으로 남아야 합니다. 그래서 차장님 PC에서, 차장님이 로그인한 상태로 세팅합니다. 비밀번호 입력과 권한 승인 버튼은 차장님이 직접 누르십니다.'))

add(0, 'journey', '전체 순서 한눈에',
    '<div class="journey">' + ''.join('<div class="jband ' + c + '"><p class="jband-h"><s></s>' + t + '</p><div class="jsteps">' + ''.join('<a class="jstep" href="#' + i + '"><b>' + n + '</b><span>' + a + '</span><em>' + e + '</em></a>' for i, n, a, e in items) + '</div></div>' for c, t, items in [
        ('doc', '준비 · 접속', [('prep', '03', '사전 확인', '결정 3가지'), ('record', '04', '기록표', 'ID 모아 두기')]),
        ('build', '1 · 원본 시트', [('roster', '05', '전체 리스트', '탭 · 머리글'), ('protect', '06', '범위 보호', '차장님만 수정'), ('srcid', '07', '원본 ID', '보기 권한')]),
        ('build', '2 · 저장소', [('folder', '08', '드라이브 폴더', 'ECS MAP · 스냅샷'), ('datasheet', '09', '데이터 시트', '새 스프레드시트')]),
        ('build', '3 · Apps Script', [('editor', '10', '편집기 열기', '이름 · 시간대'), ('props', '11', '스크립트 속성', 'ID 3개'), ('code', '12', '코드 붙여넣기', 'Code.gs'), ('run', '13', '실행 · 승인', 'setupAll'), ('verify', '14', '결과 확인', '탭 · 트리거')]),
        ('polish', '4 · 웹 앱 · 마무리', [('deploy', '15', '첫 배포', '웹 앱 주소'), ('access', '16', '접속 확인', 'Workspace 판별'), ('share', '17', '나에게 공유', '편집자'), ('after', '18', '다음 할 일', '점검표')]),
    ]) + '</div>'
    + note('tip', '각 단계 끝의 <b>이 단계 완료</b>를 체크하면 왼쪽 목차에 표시됩니다(이 브라우저에만 저장). 원격 도구의 <b>클립보드 공유</b>가 켜져 있으면, 이 가이드에서 [복사하기] → 원격 화면에서 <b>Ctrl+V</b>로 바로 붙습니다.'))

add(0, 'prep', '사전 확인 (접속 전에 차장님께)',
    table(['확인할 것', '왜', '정하지 못했으면'], [
        ['① 회사가 <b>Google Workspace</b>(회사 도메인 메일)를 쓰는지', '보는 사람이 누구인지 앱이 알 수 있는지가 여기에 달림', '16단계에서 화면으로 판별합니다'],
        ['② 앱을 소유할 <b>운영 계정</b>', '자동 실행 · 데이터 · 웹 앱이 이 계정 이름으로 돌아감. 소유자가 없어지면 멈춤', '공용 계정 권장. 없으면 차장님 계정'],
        ['③ 팀장님 <b>열람 범위</b>(전체 / 자기 팀)', '설정 탭에 적어 두고 화면에 반영', '“전체”로 시작'],
        ['원격 도구 · <b>클립보드 공유</b>', '복사 카드를 원격 화면에 붙이려면 필요', 'AnyDesk · TeamViewer · Chrome 원격 데스크톱 모두 기본 켜짐'],
        ['차장님 PC <b>Chrome</b>에 운영 계정 로그인', '다른 계정으로 만들면 소유자가 바뀜', '오른쪽 위 프로필 사진으로 확인'],
        ['기존 엑셀의 <b>[전체 리스트]</b> 내용', '5단계에서 붙여 넣음', '차장님 PC의 엑셀 또는 인사 자료'],
    ])
    + note('trap', 'Chrome에 계정이 여러 개 로그인돼 있으면 구글 문서가 <b>엉뚱한 계정</b>으로 열리기 쉽습니다. 세팅하는 동안은 운영 계정 하나만 쓰는 Chrome 프로필(또는 시크릿 창이 아닌 별도 프로필)을 쓰세요.')
    + '<p>예상 소요 시간 <b>40분 ~ 1시간</b>.</p>')

add(0, 'record', '세팅 기록표 만들기',
    '<p>세팅 중에 ID와 주소가 5개 나옵니다. <b>제 PC 메모장</b>에 아래 기록표를 붙여 두고 하나씩 채웁니다. 이 값들은 이후 코드를 올릴 때 꼭 필요합니다.</p>'
    + card('0-1', '세팅 기록표 (내 PC 메모장)', '''ECS MAP 구글 세팅 기록표
세팅 날짜: 2026-  -
운영 계정(소유):
원본 시트 ID (주간회의_FY26):
스냅샷 폴더 ID:
데이터 시트 ID (ECS MAP 데이터):
스크립트 ID:
웹 앱 주소:
Workspace 여부 (16단계 접속 계정 표시됨 Y/N):
팀장 열람 범위:
메모: ''', '내 PC 메모장 (원격 화면 아님)', '나')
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
        '왼쪽 아래 <b>+</b>(시트 추가)를 누르고, 새 탭을 더블클릭해 이름을 바꿉니다. 이름은 아래 카드를 붙여 넣으세요.',
        '새 탭의 <b>A1</b> 칸을 클릭하고 머리글 카드를 붙여 넣습니다. 탭 문자가 들어 있어 A1 · B1 · C1에 나뉘어 들어갑니다.',
        '2행부터 기존 엑셀 [전체 리스트]의 성명 · 직무 · 부서를 그대로 붙여 넣습니다.',
    ])
    + card('1-1', '탭 이름', '전체 리스트', '새 탭 이름 칸 (띄어쓰기 한 칸 포함)')
    + card('1-2', '머리글 (A1에 붙이기)', '성명\t직무\t부서', '[전체 리스트] 탭의 A1 칸')
    + note('check', '이름은 팀장님들이 팀 시트에 적는 표기와 <b>글자까지 같아야</b> 투입 · 예비 계산이 맞습니다. 관리직은 직무를 <b>관리자</b>로 적으면 가동률 · 예비 계산에서 빠집니다. 부서는 R2 · R32처럼 팀 탭 이름과 같게 적습니다.'))

add(1, 'protect', '범위 보호 — 차장님만 수정',
    steps([
        '[전체 리스트] 탭 이름을 <b>마우스 오른쪽 클릭 › 시트 보호</b>를 누릅니다. 메뉴로는 ' + path('데이터 › 시트 및 범위 보호') + '입니다.',
        '오른쪽 창의 설명 칸에 아래 카드를 붙여 넣고, <b>시트</b> 탭에서 [전체 리스트]가 선택됐는지 확인한 뒤 <b>권한 설정</b>을 누릅니다.',
        '<b>이 범위를 수정할 수 있는 사용자 제한</b> › <b>나만</b>을 고르거나, <b>맞춤</b>에서 차장님 · 운영 계정만 남기고 <b>완료</b>를 누릅니다.',
    ])
    + card('1-3', '보호 설명', '인사 담당 관리 — 입퇴사 반영용 (수정 문의: 강현주 차장)', '시트 보호 › 설명 칸')
    + note('why', '팀장님들이 실수로 명단을 지우면 그 주의 예비 인력 · 가동률이 모두 틀어집니다. 앱은 [전체 리스트] 탭이 없으면 정제를 멈추도록 만들어져 있습니다(v0.4.7).'))

add(1, 'srcid', '원본 시트 ID 기록 · 운영 계정 보기 권한',
    steps([
        '주간회의_FY26 주소창에서 <b>/d/</b>와 <b>/edit</b> 사이 글자를 복사해 기록표의 <b>원본 시트 ID</b>에 적습니다.',
        '운영 계정이 이 시트의 소유자 · 편집자가 아니면 <b>공유</b>를 눌러 운영 계정 메일을 <b>뷰어</b>로 추가합니다. 이미 편집자면 건너뜁니다.',
    ])
    + note('check', 'Apps Script는 운영 계정 이름으로 이 시트를 읽습니다. 운영 계정이 열 수 없으면 13단계에서 “권한이 없습니다” 오류가 납니다.'))

# ---------------- PART 2 ----------------
add(2, 'folder', '드라이브 폴더 만들기',
    steps([
        '운영 계정으로 <b>drive.google.com</b>을 엽니다.',
        '<b>+ 신규 › 새 폴더</b>로 아래 이름의 폴더를 만들고, 들어가서 같은 방법으로 하위 폴더를 하나 더 만듭니다.',
        '<b>스냅샷</b> 폴더를 연 상태에서 주소창 맨 끝의 폴더 ID를 기록표에 적습니다.',
    ])
    + card('2-1', '상위 폴더 이름', 'ECS MAP', '드라이브 › 새 폴더 이름')
    + card('2-2', '하위 폴더 이름', '스냅샷', 'ECS MAP 폴더 안 › 새 폴더 이름')
    + note('why', '주차마다 전체 정제 결과(원문 포함)를 JSON 파일 1개로 이 폴더에 보관합니다. 시트 한 칸에는 5만 자 제한이 있어 원문은 파일로 둡니다.'))

add(2, 'datasheet', 'ECS MAP 데이터 시트 만들기',
    steps([
        '<b>ECS MAP</b> 폴더 안에서 <b>+ 신규 › Google 스프레드시트 › 빈 스프레드시트</b>를 누릅니다.',
        '왼쪽 위 “제목 없는 스프레드시트”를 눌러 이름을 아래 카드로 바꿉니다.',
        '주소창의 시트 ID를 기록표의 <b>데이터 시트 ID</b>에 적습니다. 탭은 만들지 않습니다(13단계에서 자동 생성).',
    ])
    + card('2-3', '데이터 시트 이름', 'ECS MAP 데이터', '스프레드시트 제목')
    + note('trap', '이 시트는 대표님 · 팀장님께 <b>공유하지 않습니다</b>. 다른 분들은 웹 앱 화면으로만 봅니다. (17단계에서 제 계정에만 편집자로 공유)'))

# ---------------- PART 3 ----------------
add(3, 'editor', 'Apps Script 편집기 열기 · 이름 · 시간대',
    steps([
        '방금 만든 <b>ECS MAP 데이터</b> 시트에서 ' + path('확장 프로그램 › Apps Script') + '를 누릅니다. 새 탭에 편집기가 열립니다.',
        '왼쪽 위 “제목 없는 프로젝트”를 눌러 이름을 아래 카드로 바꾸고 <b>이름 바꾸기</b>를 누릅니다.',
        '왼쪽 톱니 <b>프로젝트 설정</b> › <b>시간대</b>를 <b>(GMT+09:00) 서울</b>로 고릅니다.',
        '같은 화면 아래 <b>ID › 스크립트 ID</b>의 [복사]를 눌러 기록표에 적습니다.',
    ])
    + card('3-1', '프로젝트 이름', 'ECS MAP', 'Apps Script › 프로젝트 이름')
    + note('why', '시간대가 서울이 아니면 “수요일 10시 자동 실행”이 다른 나라 시간으로 돌아갑니다.'))

add(3, 'props', '스크립트 속성 3개 넣기',
    '<p>' + path('프로젝트 설정 › 스크립트 속성 › 스크립트 속성 추가') + '를 세 번 눌러 아래 이름(속성)과 값을 넣고 <b>스크립트 속성 저장</b>을 누릅니다. 이름은 카드로 복사하고, 값은 기록표에서 복사합니다.</p>'
    + card('3-2', '속성 이름 ① — 값: 원본 시트 ID', 'SOURCE_SHEET_ID', '스크립트 속성 › 속성 칸')
    + card('3-3', '속성 이름 ② — 값: 스냅샷 폴더 ID', 'SNAPSHOT_FOLDER_ID', '스크립트 속성 › 속성 칸')
    + card('3-4', '속성 이름 ③ — 값: 관리자 메일 (여러 명이면 쉼표로)', 'ADMIN_EMAILS', '스크립트 속성 › 속성 칸')
    + note('check', '값 앞뒤에 공백이 들어가도 코드가 지우지만, ID 중간에 <b>/</b>나 <b>edit</b>가 섞이면 안 됩니다. 관리자 메일은 차장님 계정을 넣습니다.'))

add(3, 'code', 'Code.gs 붙여넣기',
    steps([
        '왼쪽 <b>&lt;&gt; 편집기</b>를 누르고 <b>Code.gs</b>를 엽니다.',
        '안에 있는 <code>function myFunction() {}</code>를 <b>Ctrl+A</b>로 모두 선택해 지웁니다.',
        '아래 카드를 붙여 넣고 <b>Ctrl+S</b>(저장)를 누릅니다. 위쪽 디스크 아이콘이 회색이 되면 저장된 것입니다.',
    ])
    + card('3-5', 'Code.gs 전체 (원격 세팅용 1차 코드)', CODE_GS, 'Apps Script › Code.gs (기존 내용 지우고)')
    + note('why', '이 코드는 <b>탭 11개 만들기 · 원본 시트 연결 확인 · 수요일 자동 실행 등록 · 준비 중 화면</b>만 합니다. 실제 정제 코드는 이후 제 PC에서 GitHub의 코드를 같은 프로젝트에 덮어써 넣습니다. 함수 이름(<code>weeklySync</code> · <code>doGet</code>)은 그때도 같아서 오늘 등록한 자동 실행과 웹 앱 주소가 그대로 이어집니다.'))

add(3, 'run', '처음 실행 · 권한 승인 (차장님 클릭)',
    steps([
        '편집기 위쪽 함수 선택 칸에서 <b>setupAll</b>을 고르고 <b>▷ 실행</b>을 누릅니다.',
        '“승인 필요” 창 › <b>권한 검토</b> › 운영 계정 선택을 누릅니다. <b>이 단계는 차장님이 직접</b> 누르십니다.',
        '“Google에서 확인하지 않은 앱” 화면이 나오면 왼쪽 아래 <b>고급</b> › <b>ECS MAP(으)로 이동(안전하지 않음)</b>을 누릅니다. 회사 Workspace 계정이면 이 화면 없이 넘어가기도 합니다.',
        '권한 목록(스프레드시트 · 드라이브 · 트리거 · 이메일 주소 보기)을 확인하고 <b>허용</b>을 누릅니다.',
        '아래 <b>실행 로그</b>에 “완료되었습니다”가 나오면 성공입니다.',
    ])
    + card('3-6', '실행할 함수 이름', 'setupAll', '편집기 위쪽 함수 선택 칸')
    + note('why', '“확인하지 않은 앱” 경고는 구글 심사를 받지 않은 <b>자체 제작 스크립트</b>라서 나오는 정상 화면입니다. 이 코드는 운영 계정 안의 시트 · 폴더만 다루고 바깥으로 보내는 기능이 없습니다.')
    + note('trap', '로그에 빨간 오류가 나오면 19단계 표를 보고 고친 뒤 <b>다시 setupAll을 실행</b>합니다. 여러 번 실행해도 탭 · 자동 실행이 중복으로 생기지 않게 만들어져 있습니다.'))

add(3, 'verify', '결과 확인 — 탭 · 연결 · 자동 실행',
    table(['어디서', '이렇게 보이면 정상'], [
        ['ECS MAP 데이터 시트 (새로고침)', '탭 12개: 프로젝트 · 투입 · 예비 · 이력 · 사전 · 오류 · 설정 · 권한 · 상태덮어쓰기 · 예비조정 · 작업기록 · <b>연결확인</b>'],
        ['[연결확인] 탭', '원본 시트 이름, 팀 탭 목록(R… n개), 전체 리스트 탭 <b>있음 (n명)</b>, 스냅샷 폴더, 실행 계정 = 운영 계정'],
        ['[권한] 탭', '2행에 관리자 메일 · 운영자 · 관리자'],
        ['Apps Script 왼쪽 <b>시계 아이콘(트리거)</b>', '<code>weeklySync</code> · 시간 기반 · 매주 수요일 · 오전 10시~11시 — <b>1개</b>'],
    ])
    + note('check', '[연결확인]의 팀 탭 개수가 실제 팀 수(12개 안팎)와 다르면, 원본 시트의 탭 이름이 R2 · R32처럼 <b>R+숫자</b>로 돼 있는지 확인합니다.'))

# ---------------- PART 4 ----------------
add(4, 'deploy', '웹 앱 첫 배포 — 주소 만들기',
    steps([
        '편집기 오른쪽 위 <b>배포 › 새 배포</b>를 누릅니다.',
        '<b>유형 선택</b> 옆 톱니 › <b>웹 앱</b>을 고릅니다.',
        '설명 칸에 아래 카드를 붙입니다.',
        '<b>다음 사용자 인증 정보로 실행</b>: <b>나 (운영 계정)</b>',
        '<b>액세스 권한이 있는 사용자</b>: Workspace면 <b>[회사 도메인] 내 모든 사용자</b>, 일반 Gmail이면 <b>Google 계정이 있는 모든 사용자</b>',
        '<b>배포</b> › (처음이면 다시 액세스 승인) › 완료 창의 <b>웹 앱 URL</b>을 [복사]해 기록표에 적습니다.',
    ])
    + card('4-1', '배포 설명', 'v0.0 준비 중 화면 (원격 세팅)', '새 배포 › 설명 칸')
    + note('why', '지금 만든 주소는 앞으로도 <b>바뀌지 않습니다</b>. 정제 코드를 올린 뒤에는 ' + path('배포 › 배포 관리 › 연필 › 버전: 새 버전') + '으로 같은 주소에 새 화면을 연결합니다.')
    + note('trap', '지금은 이름 · 숫자가 없는 “준비 중” 화면이라 회사 사람 누구나 열어도 문제없습니다. 실제 화면을 올릴 때는 [권한] 탭의 허용 목록으로 막습니다.'))

add(4, 'access', '접속 확인 — Workspace 여부 판별',
    steps([
        '복사한 웹 앱 주소를 차장님 Chrome 새 탭에서 엽니다.',
        '“ECS 인력 가동 맵 — 대시보드를 준비하고 있습니다”와 <b>접속 계정</b>이 보이는지 확인합니다.',
    ])
    + table(['접속 계정 칸', '뜻', '기록표'], [
        ['차장님 메일이 보임', '회사 Workspace — 허용 목록 · 팀별 열람을 계획대로 진행', 'Workspace 여부: <b>Y</b>'],
        ['“확인 불가”로 보임', '도메인 밖 계정 — 로그인 방식 재설계 필요 (제가 다시 보고)', 'Workspace 여부: <b>N</b>'],
    ]))

add(4, 'share', '제 계정에 편집자로 공유',
    steps([
        '<b>ECS MAP 데이터</b> 시트 오른쪽 위 <b>공유</b>를 누릅니다.',
        '제 구글 계정 메일을 넣고 권한을 <b>편집자</b>로 고른 뒤, 메시지 칸에 아래 카드를 붙이고 <b>보내기</b>를 누릅니다.',
    ])
    + card('4-2', '공유 메시지', 'ECS MAP 정제 코드 반영용 편집 권한입니다. 데이터 시트와 Apps Script 코드 수정에만 사용합니다.', '공유 창 › 메시지 칸')
    + note('why', '시트에 묶인 Apps Script는 시트 편집자가 같이 고칠 수 있습니다. 그래서 다음부터는 원격 접속 없이 제 PC에서 코드를 올릴 수 있습니다. 다만 <b>웹 앱 새 버전 배포</b>는 “운영 계정으로 실행”을 유지하기 위해 차장님 계정에서 한 번 눌러 주셔야 합니다.'))

add(4, 'after', '마무리 점검 · 다음 할 일',
    table(['점검', '완료'], [
        ['원본 시트 [전체 리스트] 탭 · 범위 보호', '☐'],
        ['드라이브 ECS MAP / 스냅샷 폴더', '☐'],
        ['ECS MAP 데이터 시트 탭 12개 · [연결확인] 정상', '☐'],
        ['트리거 weeklySync 수요일 10~11시 1개', '☐'],
        ['웹 앱 주소 열림 · Workspace 여부 기록', '☐'],
        ['데이터 시트 제 계정 편집자 공유', '☐'],
        ['기록표 5개 값 모두 채움', '☐'],
    ])
    + '<h3>세팅 뒤 진행</h3>'
    + table(['누가', '무엇', '언제'], [
        ['나 (내 PC)', path('script.google.com/home/usersettings') + '에서 <b>Google Apps Script API</b> 사용 설정 (내 계정)', '오늘'],
        ['나 + Claude', 'GitHub ecsproject에서 정제 코드 · 화면을 Apps Script에 올림 (v0.5 ~ v0.7)', '다음 주'],
        ['차장님 (원격 5분)', path('배포 관리 › 새 버전') + ' 한 번 클릭 — 실제 화면 연결', '코드가 준비되면'],
        ['차장님 + 나', '실제 시트로 2주 시범 운영 → 대표님 · 팀장님께 주소 공유', '그다음 2주'],
        ['차장님 (평소)', '입퇴사 때 [전체 리스트] 탭만 수정', '수요일 10시 전'],
    ]))

# ---------------- PART 5 ----------------
add(5, 'trouble', '문제가 생기면',
    table(['화면 · 오류', '원인', '이렇게'], [
        ['“스크립트 속성에 SOURCE_SHEET_ID 값이 없습니다”', '11단계 저장 누락 · 속성 이름 오타', '속성 이름을 카드로 다시 붙이고 <b>스크립트 속성 저장</b>'],
        ['“…openById… 권한이 없습니다” · “찾을 수 없습니다”', '운영 계정이 원본 시트를 못 엶, 또는 ID에 /edit 등이 섞임', '7단계 공유 확인, ID만 다시 복사'],
        ['“원본 시트에 [전체 리스트] 탭이 없습니다”', '탭 이름이 다름 (띄어쓰기 · 오타)', '5단계 탭 이름 카드로 다시 붙이기'],
        ['“…getFolderById…” 오류', '스냅샷 폴더 ID 오류 · 다른 계정 폴더', '운영 계정 드라이브의 스냅샷 폴더 ID로 교체'],
        ['“이 앱은 차단되었습니다” · 관리자 정책', '회사 Workspace 관리자가 자체 스크립트를 막음', '회사 구글 관리자에게 Apps Script 허용 요청 후 다시'],
        ['승인 창이 계속 다시 뜸', 'Chrome에 계정이 여러 개 로그인', '운영 계정만 있는 Chrome 프로필에서 다시'],
        ['트리거가 2개 이상 보임', '예전 버전 코드로 여러 번 등록', 'setupAll을 한 번 더 실행하면 1개로 정리'],
        ['웹 앱이 “페이지를 찾을 수 없음”', '배포 전 · 또는 다른 계정으로 열림', '배포 관리에서 URL 다시 복사, 운영 계정으로 열기'],
    ])
    + note('tip', '오류 화면은 <b>실행 로그 전체를 캡처</b>해 두시면 원인을 바로 찾을 수 있습니다.'))

# ---------------- 조립 ----------------
for link in list(S.head.select('link')): link.decompose()
S.title.string = 'ECS MAP 구글 원격 세팅 가이드'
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
hero.append(f('<p class="brandmark">ECS 인력 가동 맵 · GOOGLE 원격 세팅 가이드 v1</p><h1>복사하고, 붙여 넣고,<br>구글에 자리를 만듭니다</h1>'
              '<p class="lede">강현주 차장님 PC에 원격으로 접속해 원본 시트 정리 → 저장소 → Apps Script → 웹 앱 주소까지 순서대로 진행합니다. 이 가이드를 제 화면에 띄워 두고, 카드의 [복사하기] → 원격 화면에서 Ctrl+V로 따라갑니다.</p>'
              '<div class="chips"><span class="chip">원격 40분 ~ 1시간</span><span class="chip">' + str(len(sections)) + '개 단계 · ' + str(len(cards)) + '개 입력 카드</span><span class="chip">로그인 · 권한 승인은 차장님 직접</span><span class="chip">2026.11.30 기준</span></div>'
              '<div class="hero-acts"><a class="linkbtn" href="#prep">사전 확인부터</a><a class="linkbtn ghost" href="#code">코드 붙여넣기로</a><a class="linkbtn ghost" href="#trouble">문제가 생기면</a></div>'
              '<div class="levelpath"><a class="lv" href="#prep">준비</a><span class="lv-arrow">›</span><a class="lv" href="#roster">원본 시트</a><span class="lv-arrow">›</span><a class="lv" href="#folder">저장소</a><span class="lv-arrow">›</span><a class="lv" href="#editor">Apps Script</a><span class="lv-arrow">›</span><a class="lv" href="#deploy">웹 앱</a></div>'))

S.main.clear(); nav = S.select_one('nav.toc'); nav.clear()
nav.append(f('<p class="toc-h">목차 <span id="progress-count">0 / ' + str(len(sections)) + '</span></p><button class="reset-progress pbtn ghost" type="button" data-action="reset">진도 초기화</button>'))
S.main.append(f('<details class="mtoc"><summary>목차 열기</summary><ol>' + ''.join('<li><a href="#' + i + '">' + t + '</a></li>' for p, i, t, b in sections) + '</ol></details>'))
parts = {0: ('PART 0', '먼저 읽기', '오늘 할 일과 접속 전 확인 사항입니다.'), 1: ('PART 1', '원본 시트 정리', '주간회의_FY26에 직원 명단 탭을 두고 보호합니다.'),
         2: ('PART 2', '저장소 만들기', '운영 계정 드라이브에 폴더와 데이터 시트를 만듭니다.'), 3: ('PART 3', 'Apps Script', '코드를 붙이고 한 번 실행해 탭 · 연결 · 자동 실행을 만듭니다.'),
         4: ('PART 4', '웹 앱 · 마무리', '주소를 만들고 접속 · 공유 · 다음 할 일을 확인합니다.'), 5: ('PART 5', '문제 해결', '자주 나오는 오류와 대처입니다.')}
prev = None
for i, (part, id, title, body) in enumerate(sections, 1):
    if part != prev:
        n, t, d = parts[part]
        S.main.append(f('<div class="part"><span class="part-n">' + n + '</span><h2 class="part-t">' + t + '</h2><p class="part-d">' + d + '</p></div>')); nav.append(f('<p class="toc-part">' + n + ' · ' + t + '</p>')); prev = part
    S.main.append(f('<section class="sec" id="' + id + '"><h2><span class="h2n">' + f'{i:02}' + '</span>' + title + '</h2>' + body + '<label class="donebox"><input type="checkbox" data-progress="' + id + '"> 이 단계 완료</label></section>'))
    nav.append(f('<a href="#' + id + '"><b>' + f'{i:02}' + '</b>' + title + '</a>'))
S.main.append(f('<footer><p class="brandword">ECS MAP</p><p>ECS 인력 가동 맵 · 구글 원격 세팅 가이드 v1 · 2026.11.30<br>구글 화면의 메뉴 이름 · 위치는 업데이트에 따라 조금 다를 수 있습니다.</p></footer>'))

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
