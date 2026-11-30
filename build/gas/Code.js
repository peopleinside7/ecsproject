/**
 * ECS 인력 가동 맵 (ECS MAP) — Apps Script 서버 (v0.6~)
 * 원본: GitHub build/gas/Code.js → assemble.py --gas → GitHub Actions가 clasp로 올림. Apps Script 편집기에서 직접 고치지 말 것.
 * 같은 프로젝트에 00_parse.js(정제 규칙) · 01_app_core.js(주차 정제 runWeek)가 함께 올라간다 — 화면과 같은 코드.
 * 함수 이름 고정: setupAll · weeklySync(수요일 트리거) · doGet(웹 앱) · ecsLoad · ecsSave · syncNow
 * 권한 범위 고정: 스프레드시트 · 드라이브 · 트리거 · 이메일 주소. 새 구글 서비스(메일 등)를 쓰면 소유자가 다시 승인해야 하고 그 전까지 자동 실행이 멈춘다.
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
const STATE_FILE = 'state.json';           // 스냅샷 폴더 안 — 앱 상태 전체(주차 · 사전 · 덮어쓰기 · 예비 조정 · 기록)
const ROLE_LIST = ['관리자', '열람(전체)', '열람(자기 팀)'];
const CELL_MAX = 49000;                    // 시트 한 칸 5만 자 제한

function prop_(key) {
  const v = PropertiesService.getScriptProperties().getProperty(key);
  if (!v || !String(v).trim()) throw new Error('프로젝트 설정 › 스크립트 속성에 ' + key + ' 값이 없습니다.');
  return String(v).trim();
}
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function log_(work, text) { const sh = ss_().getSheetByName('작업기록'); if (sh) sh.appendRow([new Date(), work, String(text || '').slice(0, CELL_MAX)]); }
function isDate_(x) { return Object.prototype.toString.call(x) === '[object Date]' && !isNaN(x); }

// ---------- 세팅 (원격 1차와 같은 함수 — 여러 번 실행해도 중복 없음) ----------
function setupAll() {
  setupTabs();
  checkSetup();
  installTrigger();
  log_('세팅', '탭 · 연결 확인 · 자동 실행 등록 완료');
  Logger.log('완료되었습니다. 데이터 시트의 [연결확인] 탭을 확인하세요.');
}
function setupTabs() {
  const ss = ss_();
  Object.keys(TABS).forEach(function (name) {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) { sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold'); sh.setFrozenRows(1); }
  });
  ['시트1', 'Sheet1'].forEach(function (n) { const s = ss.getSheetByName(n); if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s); });
  const users = ss.getSheetByName('권한');
  if (users.getLastRow() === 1) {
    (PropertiesService.getScriptProperties().getProperty('ADMIN_EMAILS') || '').split(',').map(function (s) { return s.trim(); }).filter(String)
      .forEach(function (m) { users.appendRow([m, '운영자', '관리자']); });
  }
  const conf = ss.getSheetByName('설정');
  if (conf.getLastRow() === 1) conf.getRange(2, 1, 2, 2).setValues([['마감', '매주 수요일 10:00'], ['팀장 열람', '전체']]);
}
function checkSetup() {
  const src = SpreadsheetApp.openById(prop_('SOURCE_SHEET_ID'));
  const names = src.getSheets().map(function (s) { return s.getName(); });
  const teams = names.filter(function (n) { return /^R\d+$/.test(n); });
  const rosterName = names.indexOf('전체 리스트') >= 0 ? '전체 리스트' : (names.indexOf('전체리스트') >= 0 ? '전체리스트' : '');
  const rosterRows = rosterName ? Math.max(src.getSheetByName(rosterName).getLastRow() - 1, 0) : 0;
  const folder = DriveApp.getFolderById(prop_('SNAPSHOT_FOLDER_ID'));
  const now = new Date();
  const rows = [['항목', '값', '확인 시각'], ['원본 시트', src.getName(), now], ['팀 탭', teams.join(', ') + ' (' + teams.length + '개)', now],
    ['전체 리스트 탭', rosterName ? '있음 (' + rosterRows + '명)' : '없음 — 원본 시트에 추가 필요', now], ['스냅샷 폴더', folder.getName(), now],
    ['실행 계정', Session.getEffectiveUser().getEmail(), now], ['앱 버전', (typeof MAP !== 'undefined' && MAP.VER) || '세팅용', now]];
  const sh = ss_().getSheetByName('연결확인') || ss_().insertSheet('연결확인');
  sh.clear(); sh.getRange(1, 1, rows.length, 3).setValues(rows); sh.getRange(1, 1, 1, 3).setFontWeight('bold');
  Logger.log(rows.map(function (r) { return r.slice(0, 2).join(' : '); }).join('\n'));
  if (!rosterName) throw new Error('원본 시트에 [전체 리스트] 탭이 없습니다. 탭 이름을 확인하세요.');
}
function installTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'weeklySync') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('weeklySync').timeBased().onWeekDay(ScriptApp.WeekDay.WEDNESDAY).atHour(10).create();
  Logger.log('매주 수요일 10~11시 자동 실행을 등록했습니다.');
}

// ---------- 권한 ([권한] 탭이 기준) ----------
function users_() {
  const sh = ss_().getSheetByName('권한'); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().filter(function (r) { return String(r[0]).trim(); }).map(function (r) {
    const role = String(r[2]).trim();
    return { email: String(r[0]).trim(), name: String(r[1]).trim(), role: ROLE_LIST.indexOf(role) >= 0 ? role : '열람(전체)' };
  });
}
function writeUsers_(list) {
  if (!list || !list.length) return;   // 빈 목록으로 덮어쓰지 않는다 (잠김 방지)
  if (!list.some(function (u) { return u.role === '관리자'; })) throw new Error('관리자는 최소 1명 남겨야 합니다.');
  const sh = ss_().getSheetByName('권한'); if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).clearContent();
  sh.getRange(2, 1, list.length, 3).setValues(list.map(function (u) { return [u.email, u.name || '', u.role]; }));
}
function me_() {
  const email = String(Session.getActiveUser().getEmail() || '').trim();
  const u = users_().filter(function (x) { return x.email.toLowerCase() === email.toLowerCase() && email; })[0];
  return u ? { email: email, name: u.name, role: u.role } : { email: email, name: '', role: null };
}
function require_(admin) {
  const m = me_();
  if (!m.role) throw new Error('접근 권한이 없습니다 — 인사팀에 [권한] 등록을 요청하세요. (' + (m.email || '계정 확인 불가') + ')');
  if (admin && m.role !== '관리자') throw new Error('관리자만 할 수 있습니다.');
  return m;
}

// ---------- 저장 (드라이브 스냅샷 폴더의 state.json) ----------
function folder_() { return DriveApp.getFolderById(prop_('SNAPSHOT_FOLDER_ID')); }
function putFile_(name, text) { const it = folder_().getFilesByName(name); if (it.hasNext()) it.next().setContent(text); else folder_().createFile(name, text, 'application/json'); }
function readState_() { const it = folder_().getFilesByName(STATE_FILE); if (!it.hasNext()) return null; const t = it.next().getBlob().getDataAsString('UTF-8'); return t ? JSON.parse(t) : null; }
function writeState_(s) { putFile_(STATE_FILE, JSON.stringify(s)); }
function withLock_(fn) { const lock = LockService.getScriptLock(); lock.waitLock(30000); try { return fn(); } finally { lock.releaseLock(); } }

// ---------- 화면이 부르는 함수 (google.script.run) ----------
function ecsLoad() {
  const m = require_(false);
  const s = readState_();
  if (s) {
    s.settings = s.settings || {};
    if (m.role === '관리자') s.settings.users = users_();
    else { s.settings.users = []; s.log = []; }   // 열람자에게는 권한 목록 · 작업 기록을 보내지 않는다
  }
  return JSON.stringify({ state: s, me: m });
}
function ecsSave(json) {
  const m = require_(true);
  return withLock_(function () {
    const s = JSON.parse(json);
    writeUsers_(s.settings && s.settings.users);
    writeState_(s); writeReport_(s);
    log_('저장', m.email);
    return true;
  });
}
function syncNow() {
  const m = require_(true);
  const r = withLock_(function () { return runSync_(m.email); });
  r.state.settings.users = users_();
  return JSON.stringify({ state: r.state, summary: r.summary, me: m });
}
/** 수요일 자동 실행 (트리거) */
function weeklySync() {
  const r = withLock_(function () { return runSync_('자동 실행'); });
  Logger.log(r.summary);
}

// ---------- 정제: 원본 시트 → 화면과 같은 runWeek → 저장 · 보고 탭 · 주차 스냅샷 ----------
function readSource_() {
  const src = SpreadsheetApp.openById(prop_('SOURCE_SHEET_ID'));
  const tz = Session.getScriptTimeZone() || 'Asia/Seoul'; const out = {};
  src.getSheets().forEach(function (sh) {
    const n = sh.getName(); if (/ERP/i.test(n)) return;   // 금액 시트는 읽지 않는다 (R11)
    const g = sh.getDataRange().getValues().map(function (row) {
      const r = row.map(function (x) { return isDate_(x) ? Utilities.formatDate(x, tz, 'yyyy-MM-dd') : (x === '' ? null : x); });
      while (r.length && r[r.length - 1] === null) r.pop();   // 행 끝 빈칸 덜기 — 넓은 빈 열 때문에 주차당 1MB+ → 50KB대
      return r;
    });
    while (g.length && !g[g.length - 1].length) g.pop();
    out[n] = g;
  });
  return out;
}
function summary_(res) {
  const all = Object.keys(res.sheetInfo).length, fr = all - res.kpi.stale.length;
  return '완료되었습니다 — ' + res.week.replace(/-/g, '.') + ' 주차 · ' + all + '팀 중 ' + fr + '팀 갱신' + (res.kpi.stale.length ? ' · 미갱신 ' + res.kpi.stale.join(' · ') : '')
    + ' · 항목 ' + res.records.length + ' · 프로젝트 ' + res.projects.length + ' · 예비 ' + res.kpi.benchFresh + '명 · 오류 ' + res.issues.length + '건';
}
function runSync_(by) {
  const M = MAP;
  M.S = M.normalize(readState_()) || M.blank();
  M.S.settings.users = users_();
  const sheets = readSource_();
  const res = M.runWeek(sheets, null, '주간회의_FY26 (' + by + ')');
  M.log('주간 동기화', by + ' → ' + res.week);
  writeState_(M.S); writeReport_(M.S);
  putFile_('week_' + res.week + '.json', JSON.stringify(M.S.weeks[res.week]));
  const sum = summary_(res); log_('주간 동기화', by + ' · ' + sum);
  return { state: M.S, summary: sum };
}
function setRows_(name, rows) {
  const sh = ss_().getSheetByName(name); if (!sh) return;
  const w = TABS[name].length;
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(w, sh.getLastColumn())).clearContent();
  if (!rows.length) return;
  sh.getRange(2, 1, rows.length, w).setValues(rows.map(function (r) {
    return TABS[name].map(function (_, i) { const v = r[i] === undefined || r[i] === null ? '' : r[i]; return typeof v === 'string' ? v.slice(0, CELL_MAX) : v; });
  }));
}
/** 보고용 탭(지금 화면의 [보고용 시트 양식으로 내보내기]와 같은 열) — 마지막 주차 기준. 시트는 사람이 보는 사본이고 기준은 state.json */
function writeReport_(S) {
  const M = MAP; const prevS = M.S; M.S = S;
  try {
    const weeks = Object.keys(S.weeks || {}).sort(); const W = weeks.length ? S.weeks[weeks[weeks.length - 1]] : null;
    if (W) {
      setRows_('프로젝트', W.projects.map(function (p) { return [W.week, p.name, p.customer || '', p.biz, p.kind, p.teams.join(','), p.people.join(','), M.statusOf(p), p.change || '', p.summary, p.entries.map(function (e) { return '[' + e.sheet + '] ' + e.text; }).join('\n')]; }));
      const asg = []; W.records.forEach(function (r) { r.people.filter(function (p) { return W.roster[p]; }).forEach(function (p) { asg.push([W.week, p, W.roster[p].team, W.roster[p].job, r.name, r.sheet, r.kind]); }); });
      setRows_('투입', asg);
      setRows_('예비', W.bench.map(function (b) { return [W.week, b.name, b.team, b.job, b.reason, b.fresh ? 'Y' : 'N']; }));
      setRows_('오류', W.issues.map(function (i) { return [W.week, i.sheet, i.type, i.text]; }));
    }
    setRows_('이력', weeks.map(function (w) { const k = S.weeks[w].kpi; return [w, k.projects, k.assigned, k.rate, k.benchFresh, k.bench, k.leaving, k.stale.join(','), k.records, k.issues]; }));
    setRows_('사전', Object.keys(S.dict || {}).map(function (k) { return [k, S.dict[k].name, S.dict[k].biz || '', S.dict[k].kind || '']; }));
    setRows_('상태덮어쓰기', Object.keys(S.overrides || {}).map(function (k) { return [k, S.overrides[k].status, S.overrides[k].note || '']; }));
    setRows_('예비조정', Object.keys(S.benchAdj || {}).map(function (k) { return [k, S.benchAdj[k].mode === 'add' ? '추가' : '제외', S.benchAdj[k].note || '']; }));
    const st = S.settings || {};
    setRows_('설정', [['마감', st.deadline || ''], ['팀장 열람', st.leaderScope === 'all' || !st.leaderScope ? '전체' : '자기 팀'], ['가용 판정 제외 부서', (st.excludeDepts || []).join(',')], ['앱 버전', M.VER || ''], ['마지막 저장', new Date()]]);
  } finally { M.S = prevS; }
}

// ---------- 웹 앱 ----------
function doGet() {
  const m = me_();
  if (!m.role) {
    const who = (m.email || '').replace(/[<>&"']/g, '');
    return HtmlService.createHtmlOutput('<div style="font-family:sans-serif;padding:40px;line-height:1.7"><h2 style="margin:0 0 8px">ECS 인력 가동 맵</h2>'
      + '<p>이 계정에는 열람 권한이 없습니다. 인사팀에 [권한] 등록을 요청해 주세요.</p><p style="color:#555">접속 계정: <b>' + (who || '확인 불가 (회사 도메인 밖 계정)') + '</b></p></div>')
      .setTitle('ECS 인력 가동 맵');
  }
  return HtmlService.createHtmlOutputFromFile('index').setTitle('ECS 인력 가동 맵').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
