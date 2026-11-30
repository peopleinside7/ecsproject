/**
 * ECS 인력 가동 맵 (ECS MAP) — 원격 세팅용 1차 코드 (2026-11-30)
 * 하는 일: 데이터 탭 만들기 · 원본 시트 연결 확인 · 매주 수요일 자동 실행 등록 · 준비 중 화면
 * 실제 정제 코드는 이후 GitHub(ecsproject)에서 이 프로젝트에 덮어씁니다.
 * 실행: 위쪽 함수 칸에서 setupAll 선택 → ▷ 실행 (여러 번 실행해도 중복으로 만들지 않음)
 */
const TABS = {
  '프로젝트': ['주차', '표준명', '고객사', '사업영역', '구분', '담당팀', '투입인력', '상태', '변동', '요약', '원문(팀별)'],
  '투입': ['주차', '이름', '팀', '직무', '프로젝트', '출처 시트', '구분'],
  '예비': ['주차', '이름', '팀', '직무', '사유', '팀 시트 갱신'],
  '이력': ['주차', '진행 프로젝트', '투입 인력', '가동률', '예비(갱신 팀)', '예비(전체)', '철수 예정', '미갱신 시트', '항목', '오류'],
  '사전': ['별칭(고객사|제목)', '표준명', '사업영역', '구분'],
  '오류': ['주차', '시트', '유형', '내용'],
  '설정': ['항목', '값'],
  '권한': ['구글 계정(메일)', '이름 · 직책', '역할(관리자/열람(전체)/열람(자기 팀))'],
  '상태덮어쓰기': ['프로젝트 표준명', '상태(지원필요/주의/정상/완료)', '메모'],
  '예비조정': ['이름', '처리(추가/제외)', '사유'],
  '작업기록': ['시각', '작업', '내용']
};

function prop_(key) {
  const v = PropertiesService.getScriptProperties().getProperty(key);
  if (!v || !v.trim()) throw new Error('프로젝트 설정 › 스크립트 속성에 ' + key + ' 값이 없습니다.');
  return v.trim();
}

function log_(work, text) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('작업기록');
  if (sh) sh.appendRow([new Date(), work, text]);
}

/** 한 번에: 탭 만들기 → 연결 확인 → 자동 실행 등록 */
function setupAll() {
  setupTabs();
  checkSetup();
  installTrigger();
  log_('세팅', '탭 · 연결 확인 · 자동 실행 등록 완료');
  Logger.log('완료되었습니다. 데이터 시트의 [연결확인] 탭을 확인하세요.');
}

/** 데이터 시트에 탭 11개와 머리글을 만든다 (이미 있으면 건드리지 않음) */
function setupTabs() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (name) {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
  });
  ['시트1', 'Sheet1'].forEach(function (n) {   // 처음 생긴 빈 탭만 정리
    const s = ss.getSheetByName(n);
    if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s);
  });
  const users = ss.getSheetByName('권한');
  if (users.getLastRow() === 1) {
    const admins = (PropertiesService.getScriptProperties().getProperty('ADMIN_EMAILS') || '')
      .split(',').map(function (s) { return s.trim(); }).filter(String);
    admins.forEach(function (m) { users.appendRow([m, '운영자', '관리자']); });
  }
  const conf = ss.getSheetByName('설정');
  if (conf.getLastRow() === 1) conf.getRange(2, 1, 2, 2).setValues([['마감', '매주 수요일 10:00'], ['팀장 열람', '전체']]);
}

/** 원본 시트 · 스냅샷 폴더에 운영 계정이 접근되는지 확인하고 [연결확인] 탭에 기록 */
function checkSetup() {
  const src = SpreadsheetApp.openById(prop_('SOURCE_SHEET_ID'));
  const names = src.getSheets().map(function (s) { return s.getName(); });
  const teams = names.filter(function (n) { return /^R\d+$/.test(n); });
  const rosterName = names.indexOf('전체 리스트') >= 0 ? '전체 리스트' : (names.indexOf('전체리스트') >= 0 ? '전체리스트' : '');
  const rosterRows = rosterName ? Math.max(src.getSheetByName(rosterName).getLastRow() - 1, 0) : 0;
  const folder = DriveApp.getFolderById(prop_('SNAPSHOT_FOLDER_ID'));
  const now = new Date();
  const rows = [
    ['항목', '값', '확인 시각'],
    ['원본 시트', src.getName(), now],
    ['팀 탭', teams.join(', ') + ' (' + teams.length + '개)', now],
    ['전체 리스트 탭', rosterName ? '있음 (' + rosterRows + '명)' : '없음 — 원본 시트에 추가 필요', now],
    ['스냅샷 폴더', folder.getName(), now],
    ['실행 계정', Session.getEffectiveUser().getEmail(), now]
  ];
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName('연결확인') || ss.insertSheet('연결확인');
  sh.clear();
  sh.getRange(1, 1, rows.length, 3).setValues(rows);
  sh.getRange(1, 1, 1, 3).setFontWeight('bold');
  Logger.log(rows.map(function (r) { return r.slice(0, 2).join(' : '); }).join('\n'));
  if (!rosterName) throw new Error('원본 시트에 [전체 리스트] 탭이 없습니다. 탭 이름을 확인하세요.');
}

/** 매주 수요일 10~11시 자동 실행 (기존 등록은 지우고 1개만) */
function installTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'weeklySync') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('weeklySync').timeBased().onWeekDay(ScriptApp.WeekDay.WEDNESDAY).atHour(10).create();
  Logger.log('매주 수요일 10~11시 자동 실행을 등록했습니다.');
}

/** 자동 실행 본체 — 지금은 연결만 기록. 정제 코드를 올리면 이 함수가 바뀝니다 */
function weeklySync() {
  checkSetup();
  log_('자동 실행', '정제 코드 설치 전 — 연결만 확인');
}

/** 웹 앱 화면 — 지금은 준비 중 + 접속 계정 표시 (Workspace 여부 판별용) */
function doGet() {
  const me = (Session.getActiveUser().getEmail() || '').replace(/[<>&"']/g, '');
  const html = '<div style="font-family:sans-serif;padding:40px;line-height:1.7">'
    + '<h2 style="margin:0 0 8px">ECS 인력 가동 맵</h2><p>대시보드를 준비하고 있습니다.</p>'
    + '<p style="color:#555">접속 계정: <b>' + (me || '확인 불가 (회사 도메인 밖 계정)') + '</b></p></div>';
  return HtmlService.createHtmlOutput(html).setTitle('ECS 인력 가동 맵');
}
