// Apps Script 서버 검사 (v0.6) — assemble.py --gas 결과(gas/)를 가짜 구글 객체로 node에서 실행한다.
// 원본 시트 = 익명화 주간회의 엑셀(fixtures) → 서버 정제 결과가 parse_test와 같은 숫자인지 · 권한 · 저장 · 보고 탭을 본다.
const fs = require('fs'), vm = require('vm'), path = require('path');
const R = path.resolve(__dirname, '..'); const G = path.join(R, 'gas');
const x = {}; x.window = x; x.self = x; vm.createContext(x); vm.runInContext(fs.readFileSync(path.join(R, 'build/vendor/xlsx.mini.min.js'), 'utf8'), x); const X = x.XLSX;
const errs = []; const ok = (c, m) => { if (!c) errs.push(m); };

// ---- 가짜 스프레드시트 ----
function sheet(name, rows) { return { name, rows: rows || [],
  getName() { return this.name; }, getLastRow() { return this.rows.length; }, getLastColumn() { return this.rows.reduce((m, r) => Math.max(m, r.length), 0); },
  getDataRange() { const s = this, w = s.getLastColumn(); return { getValues: () => s.rows.map(r => Array.from({ length: w }, (_, i) => (r[i] === undefined || r[i] === null ? '' : r[i]))) }; },
  getRange(r, c, nr, nc) { const s = this; return {
    setValues(v) { if (v.length !== nr || v.some(row => row.length !== nc)) throw new Error('범위 크기 불일치 ' + s.name); v.forEach((row, i) => { s.rows[r - 1 + i] = s.rows[r - 1 + i] || []; row.forEach((val, j) => { s.rows[r - 1 + i][c - 1 + j] = val; }); }); return this; },
    getValues() { return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (s.rows[r - 1 + i] || [])[c - 1 + j]; return v === undefined || v === null ? '' : v; })); },
    clearContent() { for (let i = 0; i < nr; i++) { const row = s.rows[r - 1 + i]; if (row) for (let j = 0; j < nc; j++) row[c - 1 + j] = ''; } while (s.rows.length && s.rows[s.rows.length - 1].every(v => v === '' || v === undefined)) s.rows.pop(); return this; },
    setFontWeight() { return this; } }; },
  setFrozenRows() {}, appendRow(r) { this.rows.push(r); }, clear() { this.rows = []; } }; }
function book(name, sheets) { return { name, sheets, getName() { return name; }, getSheets() { return this.sheets; },
  getSheetByName(n) { return this.sheets.find(s => s.name === n) || null; }, insertSheet(n) { const s = sheet(n); this.sheets.push(s); return s; }, deleteSheet(s) { this.sheets = this.sheets.filter(y => y !== s); } }; }
function srcFrom(file) {   // 실제 구글시트 getValues처럼: 빈칸 '' · 날짜 Date · 숫자 그대로
  const wb = X.read(fs.readFileSync(path.join(R, 'tests/fixtures', file)), { type: 'buffer', cellDates: true });
  return book('주간회의_FY26', wb.SheetNames.map(n => sheet(n, X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }))));
}
// ---- 가짜 드라이브 · 기타 ----
const files = {};
const folder = { getName: () => '스냅샷', getFilesByName: n => { let done = !files[n]; return { hasNext: () => !done, next: () => { done = true; return files[n]; } }; },
  createFile(n, t) { files[n] = { t, setContent(v) { this.t = v; }, getBlob() { const f = this; return { getDataAsString: () => f.t }; } }; return files[n]; } };
const data = book('ECS MAP 데이터', [sheet('시트1')]); let source = srcFrom('weekly_anon.xlsx');
const props = { SOURCE_SHEET_ID: 'SRC', SNAPSHOT_FOLDER_ID: 'FOLD', ADMIN_EMAILS: 'admin@co.kr' };
let who = 'admin@co.kr'; let triggers = []; let locks = 0;
const ctx = { console,
  SpreadsheetApp: { getActiveSpreadsheet: () => data, openById: id => { if (id !== 'SRC') throw new Error('bad id'); return source; } },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null }) },
  DriveApp: { getFolderById: () => folder },
  Session: { getActiveUser: () => ({ getEmail: () => who }), getEffectiveUser: () => ({ getEmail: () => 'admin@co.kr' }), getScriptTimeZone: () => 'Asia/Seoul' },
  Utilities: { formatDate: d => new Date(d.getTime() + 12 * 3600e3).toISOString().slice(0, 10) },   // 화면(readXlsx)과 같은 변환
  LockService: { getScriptLock: () => ({ waitLock() { locks++; }, releaseLock() { locks--; } }) },
  ScriptApp: { WeekDay: { WEDNESDAY: 'WED' }, getProjectTriggers: () => triggers.slice(), deleteTrigger: t => { triggers = triggers.filter(y => y !== t); },
    newTrigger: fn => ({ timeBased() { return this; }, onWeekDay() { return this; }, atHour() { return this; }, create() { triggers.push({ getHandlerFunction: () => fn }); } }) },
  Logger: { log() {} },
  HtmlService: { createHtmlOutput: h => ({ kind: 'deny', h, setTitle() { return this; } }), createHtmlOutputFromFile: f => ({ kind: 'file', f, setTitle() { return this; }, addMetaTag() { return this; } }) }
};
vm.createContext(ctx);
for (const f of ['00_parse.js', '01_app_core.js', 'Code.js']) vm.runInContext(fs.readFileSync(path.join(G, f), 'utf8'), ctx, { filename: f });
const run = s => vm.runInContext(s, ctx);
const throws = s => { try { run(s); return ''; } catch (e) { return e.message; } };
const tab = n => data.getSheetByName(n).rows;

ok(fs.existsSync(path.join(G, 'index.html')) && JSON.parse(fs.readFileSync(path.join(G, 'appsscript.json'), 'utf8')).webapp.access === 'DOMAIN', 'gas/ 산출물 · 웹 앱 접근 = 회사 도메인');
run('setupAll()');
ok(tab('권한').length === 2 && tab('권한')[1][2] === '관리자' && triggers.length === 1, '세팅: 권한 관리자 · 트리거 1개');
// 권한 없는 사람
who = 'stranger@co.kr';
ok(/접근 권한이 없습니다/.test(throws('ecsLoad()')) && run('doGet()').kind === 'deny', '등록 안 된 계정 → 불러오기 거부 · 권한 없음 화면');
// 관리자: 지금 동기화 = 원본 시트 직접 정제
who = 'admin@co.kr';
ok(run('doGet()').kind === 'file' && run('doGet()').f === 'index', '관리자 → 앱 화면');
const r1 = JSON.parse(run('syncNow()')); const W1 = r1.state.weeks['2026-08-11'];
ok(W1 && W1.records.length === 235 && W1.kpi.assigned === 91 && W1.kpi.benchFresh === 20 && W1.kpi.stale.join() === 'R1,R31,R7', '서버 정제 = parse_test 수치 (235 · 91 · 20 · 미갱신 R1 R31 R7): ' + (W1 && [W1.records.length, W1.kpi.assigned, W1.kpi.benchFresh, W1.kpi.stale].join(' ')));
ok(/^완료되었습니다 — 2026\.08\.11 주차/.test(r1.summary) && r1.me.role === '관리자', '완료 문구 · 내 권한: ' + r1.summary.slice(0, 40));
ok(!Object.keys(W1.sheets).some(n => /ERP/i.test(n)), 'ERP 탭 읽지 않음');
ok(files['state.json'] && files['week_2026-08-11.json'] && locks === 0, '드라이브에 state.json · 주차 스냅샷 저장 · 잠금 해제');
ok(tab('프로젝트').length - 1 === W1.projects.length && tab('이력').length === 2 && tab('예비').length - 1 === W1.bench.length, '보고 탭: 프로젝트 ' + (tab('프로젝트').length - 1) + ' · 이력 1 · 예비 ' + (tab('예비').length - 1));
ok(tab('프로젝트').every(r => r.every(v => typeof v !== 'string' || v.length <= 49000)), '한 칸 5만 자 제한 지킴');
// 열람자
data.getSheetByName('권한').appendRow(['viewer@co.kr', '대표', '열람(전체)']); who = 'viewer@co.kr';
const v = JSON.parse(run('ecsLoad()'));
ok(v.me.role === '열람(전체)' && v.state.weeks['2026-08-11'] && v.state.settings.users.length === 0 && v.state.log.length === 0, '열람자 불러오기: 주차는 보이고 권한 목록 · 기록은 빠짐');
ok(/관리자만/.test(throws('ecsSave(' + JSON.stringify(JSON.stringify(v.state)) + ')')) && /관리자만/.test(throws('syncNow()')), '열람자는 저장 · 동기화 불가');
// 관리자 저장: 사전 · 권한 반영
who = 'admin@co.kr';
const a = JSON.parse(run('ecsLoad()')); ok(a.state.settings.users.length === 2, '관리자 불러오기: 권한 탭 2명');
a.state.dict['[고객사001]|테스트'] = { name: '[고객사001] 테스트 표준명', biz: 'AICC/AI' };
a.state.settings.users.push({ email: 'leader@co.kr', name: 'R2 팀장', role: '열람(전체)' });
ok(run('ecsSave(' + JSON.stringify(JSON.stringify(a.state)) + ')') === true, '관리자 저장 성공');
ok(JSON.parse(files['state.json'].t).dict['[고객사001]|테스트'] && tab('사전').some(r => r[1] === '[고객사001] 테스트 표준명') && tab('권한').length === 4, '저장 → state.json · 사전 탭 · 권한 탭 3명');
const noAdmin = JSON.parse(JSON.stringify(a.state)); noAdmin.settings.users = noAdmin.settings.users.map(u => Object.assign(u, { role: '열람(전체)' }));
ok(/관리자는 최소 1명/.test(throws('ecsSave(' + JSON.stringify(JSON.stringify(noAdmin)) + ')')) && tab('권한').length === 4, '관리자 0명 저장 막음');
// 다음 주: 수요일 자동 실행(트리거, 로그인 사용자 없음)
source = srcFrom('weekly_anon_w2.xlsx'); who = '';
run('weeklySync()'); const S2 = JSON.parse(files['state.json'].t); const W2 = S2.weeks['2026-11-09'];
ok(W2 && W2.records.length === 234 && W2.kpi.stale.join() === 'R1,R7' && Object.keys(S2.weeks).length === 2 && S2.dict['[고객사001]|테스트'], '자동 실행: 2주차(234항목 · 미갱신 R1 R7) 추가 · 사전 유지');
ok(tab('이력').length === 3 && tab('작업기록').some(r => r[1] === '주간 동기화' && /자동 실행/.test(r[2])), '이력 2주 · 작업 기록');
// 전체 리스트 탭이 없으면 멈추고 저장하지 않음
const before = files['state.json'].t; source.sheets = source.sheets.filter(s => !/전체\s*리스트/.test(s.name)); who = 'admin@co.kr';
ok(/전체 리스트/.test(throws('syncNow()')) && files['state.json'].t === before && locks === 0, '전체 리스트 없음 → 오류 · 저장 그대로 · 잠금 해제');
const kb = Math.round(Buffer.byteLength(files['state.json'].t) / 1024);
ok(kb < 800, 'state.json 크기 2주 ' + kb + 'KB (< 800KB — 주당 약 300KB, 1년 약 15MB)');
if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
console.log(' gas OK (서버 정제 235/91/20 · 2주차 234 · 권한 · 저장 · 보고 탭 · state.json ' + kb + 'KB/2주)');
