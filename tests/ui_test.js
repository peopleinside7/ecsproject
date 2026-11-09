// 화면 검사 — 데모 데이터 올리기 → KPI · 목록 · 모달 · 예비 · 운영자(사전 등록 → 다시 정제) · 상태 덮어쓰기 · 내보내기 · 새로고침 보존 · 모바일. 판정은 localStorage.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const vm = require('vm');
const URL = 'file://' + path.resolve(__dirname, '../dist/index.html');
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../build/vendor/xlsx.mini.min.js'), 'utf8'), ctx); const X = ctx.XLSX;
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => { if (!c) errs.push(m); };
  const cx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }); const p = await cx.newPage();
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  const S = () => p.evaluate(() => JSON.parse(localStorage.getItem('ecs_map_v1')));
  await p.goto(URL); await p.waitForTimeout(300);
  ok(await p.$('[data-act=demo]'), '데모 버튼(데모 빌드)');
  await p.click('[data-act=demo]'); await p.waitForTimeout(1500);
  let s = await S(); const W = s.weeks['2026-08-11']; ok(!!W, '주차 스냅샷 저장');
  ok(W.records.length === 235 && W.kpi.assigned === 91 && W.kpi.benchFresh === 20, 'KPI = parse 결과 (235 · 91 · 20)');
  ok(!W.sheets.FY25_ERP && !W.sheets.FY24_ERP, 'ERP 시트 읽지 않음');
  const kpiTxt = await p.textContent('.kpis'); ok(/91\s*명/.test(kpiTxt) && /20\s*명/.test(kpiTxt) && /R1 · R31 · R7/.test(kpiTxt), 'KPI 카드 표시: ' + kpiTxt.replace(/\s+/g, ' ').slice(0, 120));
  ok((await p.$$('.bar')).length === 12 && (await p.$$('.bar.stale')).length === 3 && (await p.$$('.bar.nn')).length === 1, '팀별 막대 12 · 미갱신 3 · 판정불가 1');
  const rows = await p.$$('tr.row'); ok(rows.length > 30, '프로젝트 행 ' + rows.length);
  ok(!/\d+\s*억|\d+\s*만\s*원/.test(await p.textContent('.dt')), '목록에 금액 없음');
  // 모달 · 상태 덮어쓰기
  const first = await p.textContent('tr.row td:nth-child(2) b');
  await p.click('tr.row'); await p.waitForTimeout(300); ok(await p.$('#ov .orig'), '모달에 원문'); ok((await p.textContent('#ov')).includes('자동 정규화'), '모달 안내문');
  await p.selectOption('[data-act=ovStatus]', '지원필요'); await p.waitForTimeout(300); await p.keyboard.press('Escape');
  s = await S(); ok(s.overrides[first] && s.overrides[first].status === '지원필요', '상태 덮어쓰기 저장 (R5)');
  await p.waitForTimeout(100); ok((await p.textContent('tr.row td:nth-child(7)')).trim() === '지원필요', '목록 맨 위가 지원필요로');
  // 필터 · 검색
  await p.selectOption('[data-act=f][data-k=team]', 'R32'); await p.waitForTimeout(200);
  ok((await p.$$('tr.row')).length > 0 && (await p.$$eval('tr.row', rs => rs.every(r => r.children[3].textContent.includes('R32')))), '팀 필터');
  await p.click('[data-act=freset]'); await p.fill('[data-act=q]', '[인력112]'); await p.waitForTimeout(400); ok((await p.$$('tr.row')).length >= 1 && (await p.textContent('.dt')).includes('[인력112]'), '이름 검색'); await p.click('[data-act=freset]');
  // 예비
  await p.click('[data-act=tab][data-id=bench]'); await p.waitForTimeout(300);
  ok((await p.$$('.bc')).length === W.bench.filter(x => x.fresh).length, '예비 카드 수 = 갱신 팀 예비');
  await p.check('[data-act=f][data-k=stale]'); await p.waitForTimeout(300); ok((await p.$$('.bc')).length === W.bench.length, '미갱신 포함 시 전체 예비'); await p.click('[data-act=freset]');
  ok((await p.textContent('.wrap')).includes('미확인 이름'), '미확인 이름 목록');
  // 운영자: 사전 등록 → 다시 정제
  await p.click('[data-act=tab][data-id=admin]'); await p.waitForTimeout(300);
  ok((await p.$$('.dict tr')).length > 50, '사전 후보 표시');
  await p.fill('#dn0', '테스트 표준명'); await p.click('[data-act=dictAdd][data-i="0"]'); await p.waitForTimeout(300);
  s = await S(); ok(Object.keys(s.dict).length === 1 && Object.values(s.dict)[0].name === '테스트 표준명', '사전 1건 저장');
  await p.click('[data-act=dictAll]'); await p.waitForTimeout(300); s = await S(); const n = Object.keys(s.dict).length; ok(n === W.hints.length, '후보 전부 등록 ' + n);
  await p.click('[data-act=rerun]'); await p.waitForTimeout(1200); s = await S(); const W2 = s.weeks['2026-08-11'];
  ok(W2.hints.length === 0 && W2.projects.some(x => x.name === '테스트 표준명') && W2.records.length === 235, '다시 정제 후 후보 0 · 표준명 반영');
  // 내보내기 (7탭)
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=exportXlsx]')]);
  const wb = X.read(fs.readFileSync(await dl.path()), { type: 'buffer' }); ok(wb.SheetNames.join() === '프로젝트,투입,예비,이력,사전,오류,설정', '보고용 7탭: ' + wb.SheetNames);
  const pr = X.utils.sheet_to_json(wb.Sheets['프로젝트'], { header: 1 }); ok(pr.length - 1 === W2.projects.length && pr[0][0] === '주차', '프로젝트 탭 행 수');
  // 새로고침 보존
  await p.reload(); await p.waitForTimeout(500); ok(await p.$('.kpis'), '새로고침 후 대시보드 유지'); ok((await p.textContent('.top')).includes('2026.08.11'), '주차 선택 유지');
  // 모바일
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
  ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), '모바일 가로 넘침 없음');
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : ' ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
