// Code.gs를 가짜 구글 객체로 실행해 보는 검사
const fs = require('fs'), vm = require('vm');
function sheet(name, rows) { return { name, rows: rows || [], frozen: 0,
  getName() { return this.name; }, getLastRow() { return this.rows.length; },
  getRange(r, c, nr, nc) { const s = this; return { setValues(v) { v.forEach((row, i) => { s.rows[r - 1 + i] = s.rows[r - 1 + i] || []; row.forEach((x, j) => s.rows[r - 1 + i][c - 1 + j] = x); }); return this; }, setFontWeight() { return this; } }; },
  setFrozenRows(n) { this.frozen = n; }, appendRow(r) { this.rows.push(r); }, clear() { this.rows = []; } }; }
function book(name, sheets) { return { name, sheets, getName() { return name; }, getSheets() { return this.sheets; },
  getSheetByName(n) { return this.sheets.find(s => s.name === n) || null; },
  insertSheet(n) { const s = sheet(n); this.sheets.push(s); return s; }, deleteSheet(s) { this.sheets = this.sheets.filter(x => x !== s); } }; }
const data = book('ECS MAP 데이터', [sheet('시트1')]);
const src = book('주간회의_FY26', [sheet('전체 리스트', [['성명', '직무', '부서'], ['[인력01]', 'PM', 'R2'], ['[인력02]', 'FE', 'R32']]), sheet('R2'), sheet('R32'), sheet('ERP')]);
const props = { SOURCE_SHEET_ID: ' abc ', SNAPSHOT_FOLDER_ID: 'fold', ADMIN_EMAILS: 'admin@co.kr' };
let triggers = []; const logs = [];
const ctx = {
  SpreadsheetApp: { getActiveSpreadsheet: () => data, openById: id => { if (id !== 'abc') throw new Error('bad id ' + id); return src; } },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null }) },
  DriveApp: { getFolderById: id => ({ getName: () => '스냅샷' }) },
  Session: { getEffectiveUser: () => ({ getEmail: () => 'ops@co.kr' }), getActiveUser: () => ({ getEmail: () => 'viewer@co.kr' }) },
  ScriptApp: { WeekDay: { WEDNESDAY: 'WED' }, getProjectTriggers: () => triggers.slice(), deleteTrigger: t => { triggers = triggers.filter(x => x !== t); },
    newTrigger: fn => ({ timeBased() { return this; }, onWeekDay(d) { this.d = d; return this; }, atHour(h) { this.h = h; return this; }, create() { triggers.push({ getHandlerFunction: () => fn, d: this.d, h: this.h }); } }) },
  Logger: { log: m => logs.push(m) },
  HtmlService: { createHtmlOutput: h => ({ h, setTitle(t) { this.t = t; return this; } }) }
};
vm.createContext(ctx); vm.runInContext(fs.readFileSync(process.argv[2], 'utf8') + '\n;this.setupAll=setupAll;this.doGet=doGet;this.weeklySync=weeklySync;', ctx);
const errs = []; const ok = (c, m) => { if (!c) errs.push(m); };
ctx.setupAll(); ctx.setupAll();
ok(data.sheets.map(s => s.name).join() === '프로젝트,투입,예비,이력,사전,오류,설정,권한,상태덮어쓰기,예비조정,작업기록,연결확인', '탭 12개: ' + data.sheets.map(s => s.name));
ok(data.getSheetByName('권한').rows.length === 2 && data.getSheetByName('권한').rows[1][0] === 'admin@co.kr', '관리자 1행(두 번 실행해도 1행)');
ok(triggers.length === 1 && triggers[0].d === 'WED' && triggers[0].h === 10, '트리거 1개 수 10시');
const cc = data.getSheetByName('연결확인').rows; ok(cc[2][1] === 'R2, R32 (2개)' && cc[3][1] === '있음 (2명)' && cc[5][1] === 'ops@co.kr', '연결확인 값: ' + JSON.stringify(cc.map(r => r[1])));
ok(data.getSheetByName('설정').rows.length === 3, '설정 2행');
ctx.weeklySync(); ok(data.getSheetByName('작업기록').rows.slice(-1)[0][1] === '자동 실행', '자동 실행 기록');
ok(/viewer@co.kr/.test(ctx.doGet().h), '웹 앱 접속 계정 표시');
src.sheets.shift(); let e = ''; try { ctx.checkSetup ? 0 : 0; vm.runInContext('checkSetup()', ctx); } catch (x) { e = x.message; } ok(/전체 리스트/.test(e), '전체 리스트 없으면 오류: ' + e);
delete props.SOURCE_SHEET_ID; e = ''; try { vm.runInContext('checkSetup()', ctx); } catch (x) { e = x.message; } ok(/SOURCE_SHEET_ID/.test(e), '속성 없으면 안내 오류');
console.log(errs.length ? 'FAIL\n' + errs.join('\n') : 'ALL PASS');
