// parse.js 검증 — 익명화 엑셀 12시트를 읽어 PRD 12장 수치와 대조 (파이썬 검증과 동일해야 함)
const path = require('path'), fs = require('fs'), vm = require('vm');
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../build/vendor/xlsx.mini.min.js'), 'utf8'), ctx); const XLSX = ctx.XLSX;
const MAP = require('../build/src/parse.js');
const wb = XLSX.read(fs.readFileSync(path.resolve(__dirname, 'fixtures/weekly_anon.xlsx')), { type: 'buffer', cellDates: true });
const sheets = {}; wb.SheetNames.forEach(n => { sheets[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null }); });
const r = MAP.parse.run(sheets, { week: '2026-08-11' });
const errs = []; const ok = (c, m) => { if (!c) errs.push(m); };
const types = Object.fromEntries(Object.entries(r.sheetInfo).map(([k, v]) => [k, v.type]));
ok(JSON.stringify(types) === JSON.stringify({ R1: 'E', R2: 'C', R21: 'B', R31: 'A', R32: 'A', R4: 'A', R41: 'A', R5: 'D', R51: 'A', R6: 'A', R61: 'A', R7: 'A' }), '시트 유형 12/12: ' + JSON.stringify(types));
ok(r.records.length === 235, '항목 235(R21 글머리 분리 후) ≠ ' + r.records.length);
ok(r.kpi.assigned === 91, '매칭 91 ≠ ' + r.kpi.assigned);
ok(r.kpi.unknown === 3, '미확인 3 ≠ ' + r.kpi.unknown);
ok(r.kpi.cross === 12, '타팀 12 ≠ ' + r.kpi.cross);
ok(r.kpi.bench === 47 && r.kpi.benchFresh === 20, '예비 47/20 ≠ ' + r.kpi.bench + '/' + r.kpi.benchFresh);
ok(r.byTeam.R5.rate === null && r.byTeam.R32.rate === 78, 'R5 판정불가 · R32 78%: ' + JSON.stringify(r.byTeam.R5) + JSON.stringify(r.byTeam.R32));
ok(r.kpi.stale.sort().join() === 'R1,R31,R7', '미갱신 R1 R31 R7 ≠ ' + r.kpi.stale);
ok(r.sheetInfo.R2.leaving.length === 3 && r.sheetInfo.R2.pmAssigned === 12, 'R2 철수 3 · 투입 12');
ok(r.kpi.kinds['프로젝트'] === 88 && r.kpi.kinds['영업/PS'] === 66, '구분 프로젝트 88 · 영업/PS 66: ' + JSON.stringify(r.kpi.kinds));
ok(r.kpi.status['주의'] === 15 && r.kpi.status['완료'] === 14, '상태 주의 15 · 완료 14(오픈 모니터링은 완료 아님): ' + JSON.stringify(r.kpi.status));
const p18 = r.projects.find(p => p.customer === '[고객사018]'); ok(p18 && p18.teams.length === 5, '[고객사018] 5개 팀 묶임: ' + (p18 && p18.teams));
ok(r.records.every(x => !/\d\s*억|\d\s*만\s*원/.test(x.text)), '금액 가림');
// 사전 적용 → 미매칭 감소
ok(r.issues.length === 3 + 1, '오류 = 미확인 3 + 작성일 없음 1: ' + JSON.stringify(r.issues));
const dict = {}; r.hints.forEach(i => { dict[i.key] = { name: i.name, biz: 'IPCC/CTI' }; });
const r2 = MAP.parse.run(sheets, { week: '2026-08-11', dict });
ok(r2.hints.length === 0 && r2.records.length === r.records.length && r2.projects.every(p => p.matched), '사전 등록 후 등록 후보 0 · 항목 수 동일 · 전부 표준명');

// ---- 2주차(2026-11-09) 고정 데이터 · 행/열 삽입 내성 (R13) ----
const rd = f => { const w = XLSX.read(fs.readFileSync(path.resolve(__dirname, f)), { type: 'buffer', cellDates: true }); const o = {}; w.SheetNames.forEach(n => { o[n] = XLSX.utils.sheet_to_json(w.Sheets[n], { header: 1, raw: true, defval: null }).map(row => row.map(x => Object.prototype.toString.call(x) === '[object Date]' ? new Date(x.getTime() + 12 * 3600e3).toISOString().slice(0, 10) : x)); }); return o; };
const s2 = rd('fixtures/weekly_anon_w2.xlsx'); const w2 = MAP.parse.run(s2, {});
ok(w2.week === '2026-11-09', '2주차 기준일 ' + w2.week);
ok(w2.kpi.stale.join() === 'R1,R7', '2주차 미갱신 = R1 · R7 (R31 갱신됨) ≠ ' + w2.kpi.stale);
ok(w2.projects.some(p => /고객사901/.test(p.name)) && w2.kpi.status['지원필요'] >= 1, '2주차 신규 [고객사901] · 지원필요');
ok(w2.records.some(x => x.sheet === 'R32' && x.status === '완료' && /검수 완료/.test(x.text)), '2주차 R32 완료 항목');
ok(w2.bench.some(b => b.name === '[인력82]'), '2주차 R21 [인력82] 예비로');
// 행 · 열 삽입: 전체리스트 위 2행 · R32 왼쪽 1열 + 위 1행 · R21 왼쪽 번호 열 · R4 위 1행 → 결과가 같아야 한다
const sh = JSON.parse(JSON.stringify(s2));
sh['전체 리스트'] = [['※ 인사팀 관리 — 수정 금지'], []].concat(sh['전체 리스트']);
sh.R32 = sh.R32.map(row => [null].concat(row)); sh.R32.splice(1, 0, []);
sh.R21 = sh.R21.map((row, i) => [row.some(x => x) ? i + 1 : null].concat(row));
sh.R4.splice(2, 0, []);
const r3 = MAP.parse.run(sh, {});
ok(r3.records.length === w2.records.length && r3.kpi.assigned === w2.kpi.assigned && r3.projects.length === w2.projects.length && r3.kpi.bench === w2.kpi.bench && r3.issues.length === w2.issues.length, `행·열 삽입 후 동일: ${r3.records.length}/${w2.records.length} 항목 · ${r3.kpi.assigned}/${w2.kpi.assigned} 매칭 · ${r3.projects.length}/${w2.projects.length} 프로젝트 · ${r3.kpi.bench}/${w2.kpi.bench} 예비 · 오류 ${r3.issues.length}/${w2.issues.length}`);

console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : ` parse OK (항목 ${r.records.length} · 매칭 ${r.kpi.assigned} · 프로젝트 ${r.projects.length} · 미확인 ${r.kpi.unknown} · 예비 ${r.kpi.bench}/${r.kpi.benchFresh} · 2주차 ${w2.records.length}/${w2.kpi.assigned} · 사전 후보 ${r.hints.length}→0)`);
process.exit(errs.length ? 1 : 0);
