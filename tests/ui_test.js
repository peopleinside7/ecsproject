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
  // ---- 시뮬레이션: 이번 주차(2026-11-09) 팀장 12명 순차 업로드 → 취합 → 주차 전환 → 강제 삭제 → 권한 → 미리보기 ----
  await p.setViewportSize({ width: 1440, height: 900 }); await p.click('[data-act=tab][data-id=admin]'); await p.waitForTimeout(300);
  await p.click('[data-act=simTeams]'); await p.waitForTimeout(12 * 400 + 2500);
  s = await S(); const W3 = s.weeks['2026-11-09']; ok(!!W3, '이번 주차 스냅샷 생성');
  ok(W3 && Object.keys(W3.uploads || {}).filter(n => /^R\d+$/.test(n)).length === 12 && W3.R_TEAMS.every(t => W3.sheets[t]), '팀 시트 12개 모두 취합 (uploads 12)');
  ok(W3 && W3.records.length === 234 && W3.kpi.stale.join() === 'R1,R7', '취합 결과 = 파일 전체 정제 결과 (234항목 · 미갱신 R1,R7)');
  ok(W3 && W3.projects.some(x => /고객사901/.test(x.name) && x.change === '신규') && W3.ended && W3.ended.length >= 0, '신규 프로젝트 [고객사901] 변동=신규');
  ok(W3 && W3.bench.some(b => b.name === '[인력82]' && b.fresh), 'R21 [인력82] 예비로 이동');
  ok((await p.textContent('.top')).includes('2026.11.09'), '상단 기준 주차 = 이번 주');
  const kTop = await p.textContent('.kpis'); ok(new RegExp(W3.kpi.assigned + '\\s*명').test(kTop) && new RegExp(W3.kpi.benchFresh + '\\s*명').test(kTop) && /R1 · R7/.test(kTop), '이번 주 KPI 표시: ' + kTop.replace(/\s+/g, ' ').slice(0, 100));
  // 주차 전환
  await p.selectOption('.wk-s', '2026-08-11'); await p.waitForTimeout(300); const k1 = await p.textContent('.kpis'); ok(/91\s*명/.test(k1) && /R1 · R31 · R7/.test(k1) && (await p.textContent('.top')).includes('2026.08.11'), '지난 주차로 전환 시 KPI 91명 · 미갱신 3');
  await p.click('[data-act=weekStep][data-d="1"]'); await p.waitForTimeout(300); ok(new RegExp(W3.kpi.assigned + '\\s*명').test(await p.textContent('.kpis')), '▶ 다음 주차 버튼');
  await p.click('.sb [data-act=tab][data-id=projects]'); await p.waitForTimeout(300); ok((await p.$$('tr.row')).length > 30 && (await p.textContent('.dt')).includes('[고객사901]'), '이번 주 목록에 신규 프로젝트');
  // 강제 삭제 (R4) → 다시 정제
  await p.click('[data-act=tab][data-id=admin]'); await p.waitForTimeout(300);
  await p.click('[data-act=delSheet][data-id=R4]'); await p.waitForTimeout(200); await p.click('#ov [data-mo=ok]'); await p.waitForTimeout(800);
  s = await S(); ok(!s.weeks['2026-11-09'].sheets.R4 && s.weeks['2026-11-09'].records.length === 234 - 15 && !s.weeks['2026-11-09'].projects.some(x => /고객사901/.test(x.name)), 'R4 강제 삭제 → 항목 ' + s.weeks['2026-11-09'].records.length + ' · [고객사901] 사라짐');
  ok((await p.textContent('.wrap')).includes('미업로드'), '삭제된 팀은 미업로드 표시');
  // 다시 올리기 (같은 주차에 합치기)
  await p.selectOption('[data-act=upWeek]', '2026-11-09'); await p.waitForTimeout(200);
  await p.evaluate(() => { const sh = MAP.readXlsx(MAP.b64buf(MAP.DEMO2_XLSX)); MAP.commit(null, () => MAP.runWeek({ R4: sh.R4 }, '2026-11-09', 'R4 재업로드.xlsx')); MAP.render(); }); await p.waitForTimeout(500);
  s = await S(); ok(s.weeks['2026-11-09'].records.length === 234 && s.weeks['2026-11-09'].uploads.R4.file === 'R4 재업로드.xlsx', 'R4 재업로드 → 234 복구');
  // 권한
  await p.fill('#ue', 'leader-r4@회사도메인'); await p.fill('#un', 'R4 팀장'); await p.selectOption('#ur', '열람(자기 팀)'); await p.click('[data-act=userAdd]'); await p.waitForTimeout(300);
  s = await S(); ok(s.settings.users.some(u => u.email === 'leader-r4@회사도메인' && u.role === '열람(자기 팀)'), '권한 등록 저장');
  await p.selectOption('[data-act=userRole][data-id="leader-r4@회사도메인"]', '열람(전체)'); await p.waitForTimeout(300); s = await S(); ok(s.settings.users.find(u => u.email === 'leader-r4@회사도메인').role === '열람(전체)', '역할 변경');
  await p.click('[data-act=userDel][data-id="leader-r4@회사도메인"]'); await p.waitForTimeout(300); s = await S(); ok(!s.settings.users.some(u => u.email === 'leader-r4@회사도메인'), '권한 삭제');
  // 미리보기(대표 · 팀장 화면): 관리자 메뉴 없음
  await p.click('[data-act=preview]'); await p.waitForTimeout(300); ok(!(await p.$('[data-act=tab][data-id=admin]')) && !!(await p.$('[data-act=previewOff]')) && !!(await p.$('.kpis')), '미리보기: 관리자 메뉴 숨김');
  await p.click('.sb [data-act=previewOff]'); await p.waitForTimeout(300); ok(!!(await p.$('[data-act=tab][data-id=admin]')), '관리자 복귀');
  await p.reload(); await p.waitForTimeout(600); ok((await p.textContent('.top')).includes('2026.11.09') && Object.keys((await S()).weeks).length === 2, '새로고침 후 2개 주차 유지 · 최신 주차 표시');
  // 모바일
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
  ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), '모바일 가로 넘침 없음');
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : ' ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
