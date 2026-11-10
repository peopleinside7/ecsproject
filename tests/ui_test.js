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
  await p.waitForTimeout(100); ok((await p.textContent('tr.row td:nth-child(6)')).trim() === '지원필요', '목록 맨 위가 지원필요로');
  // v0.4.5 — 담당팀 열 삭제(투입 인력 칩에 팀명이 있어 중복): 머리글 7칸 · 「담당팀」 없음
  const ths = await p.$$eval('.dt thead th', t => t.map(x => x.textContent.trim())); ok(ths.length === 7 && ths.indexOf('담당팀') < 0 && (await p.$$eval('tr.row', rs => rs.every(r => r.children.length === 7))), '프로젝트 목록 열 7개 · 담당팀 없음 ' + ths.join('|'));
  // 필터 · 검색
  await p.selectOption('[data-act=f][data-k=team]', 'R32'); await p.waitForTimeout(200);
  ok((await p.$$('tr.row')).length > 0 && (await p.$$eval('tr.row', rs => { const W = MAP.cur(); return rs.every(r => W.projects.find(x => x.name === r.dataset.id).teams.includes('R32')); })), '팀 필터(담당팀 열 없이 데이터로 확인)');
  await p.click('[data-act=freset]'); await p.fill('[data-act=q]', '[인력112]'); await p.waitForTimeout(400); ok((await p.$$('tr.row')).length >= 1 && (await p.textContent('.dt')).includes('[인력112]'), '이름 검색'); await p.click('[data-act=freset]');
  // 예비
  await p.click('[data-act=tab][data-id=bench]'); await p.waitForTimeout(300);
  ok((await p.$$('.bc')).length === W.bench.filter(x => x.fresh).length, '예비 카드 수 = 갱신 팀 예비');
  { const bt = (await p.textContent('.kpis')).replace(/\s+/g, ' '); ok(new RegExp('즉시 투입 가능 ?' + W.kpi.benchFresh + ' ?명').test(bt) && bt.includes('철수 예정') && !bt.includes('진행 중 프로젝트') && !bt.includes('투입 인력'), '예비 화면 상단 = 예비 인력 KPI만: ' + bt.slice(0, 120));
    ok(!(await p.$('[data-act=charts]')) && !(await p.$('.charts')) && !(await p.$('[data-act=f][data-k=kind]')) && !!(await p.$('[data-act=f][data-k=team]')) && (await p.textContent('.hello h2')).includes('예비 인력'), '예비 화면: 프로젝트 차트 · 구분/상태/사업영역 필터 숨김');
    await p.click('[data-act=tab][data-id=projects]'); await p.waitForTimeout(200); ok((await p.textContent('.kpis')).includes('진행 중 프로젝트') && !!(await p.$('[data-act=f][data-k=kind]')), '프로젝트 화면으로 돌아오면 원래 상단');
    await p.click('[data-act=tab][data-id=bench]'); await p.waitForTimeout(300); }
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
  // v0.4.7 전체 리스트: 탭 없는 파일은 멈춤 · 관리자 화면에 명단 카드
  { const before = JSON.stringify((await S()).weeks);
    const r = await p.evaluate(() => { const ok = MAP.commit(null, () => { MAP.runWeek({ R2: [['2026-12-01'], ['테스트']] }, null, '팀시트만.xlsx'); }); return { ok, toast: (document.querySelector('.tst-w') || {}).textContent || '' }; });
    ok(r.ok === false && /전체 리스트/.test(r.toast) && JSON.stringify((await S()).weeks) === before, '전체 리스트 없는 파일 → 멈추고 안내 · 저장 그대로: ' + r.toast.slice(0, 40)); }
  await p.click('[data-act=adm][data-id=weekly]'); await p.waitForTimeout(200);
  { const rt = (await p.textContent('[data-k=roster]')).replace(/\s+/g, ' '); const Wr = (await S()).weeks['2026-08-11']; const nR = Object.keys(Wr.roster).length;
    ok(rt.includes(nR + '명') && rt.includes('입퇴사 반영 규칙') && rt.includes('첫 주차'), '전체 리스트 카드: ' + rt.slice(0, 80)); }
  // 내보내기 (7탭)
  await p.click('[data-act=adm][data-id=weekly]'); await p.waitForTimeout(200);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=exportXlsx]')]);
  const wb = X.read(fs.readFileSync(await dl.path()), { type: 'buffer' }); ok(wb.SheetNames.join() === '프로젝트,투입,예비,이력,사전,오류,설정', '보고용 7탭: ' + wb.SheetNames);
  const pr = X.utils.sheet_to_json(wb.Sheets['프로젝트'], { header: 1 }); ok(pr.length - 1 === W2.projects.length && pr[0][0] === '주차', '프로젝트 탭 행 수');
  // 새로고침 보존
  await p.reload(); await p.waitForTimeout(500); ok(await p.$('.kpis'), '새로고침 후 대시보드 유지'); ok((await p.textContent('.top')).includes('2026.08.11'), '주차 선택 유지');
  // ---- 시뮬레이션: 이번 주차(2026-11-09) 팀장 12명 순차 업로드 → 취합 → 주차 전환 → 강제 삭제 → 권한 → 미리보기 ----
  await p.setViewportSize({ width: 1440, height: 900 }); await p.click('[data-act=tab][data-id=admin]'); await p.waitForTimeout(300); await p.click('[data-act=adm][data-id=weekly]'); await p.waitForTimeout(200);
  await p.click('[data-act=simTeams]'); await p.waitForTimeout(12 * 400 + 2500);
  s = await S(); const W3 = s.weeks['2026-11-09']; ok(!!W3, '이번 주차 스냅샷 생성');
  ok(W3 && Object.keys(W3.uploads || {}).filter(n => /^R\d+$/.test(n)).length === 12 && W3.R_TEAMS.every(t => W3.sheets[t]), '팀 시트 12개 모두 취합 (uploads 12)');
  ok(W3 && W3.records.length === 234 && W3.kpi.stale.join() === 'R1,R7', '취합 결과 = 파일 전체 정제 결과 (234항목 · 미갱신 R1,R7)');
  ok(W3 && W3.projects.some(x => /고객사901/.test(x.name) && x.change === '신규') && W3.ended && W3.ended.length >= 0, '신규 프로젝트 [고객사901] 변동=신규');
  ok(W3 && W3.bench.some(b => b.name === '[인력82]' && b.fresh), 'R21 [인력82] 예비로 이동');
  { const W1 = s.weeks['2026-08-11']; const add = Object.keys(W3.roster).filter(n => !W1.roster[n]).length, gone = Object.keys(W1.roster).filter(n => !W3.roster[n]).length;
    const dt = await p.evaluate(() => { MAP.ui.tab = 'admin'; MAP.ui.adm = 'weekly'; MAP.ui.week = '2026-11-09'; MAP.render(); const t = (document.querySelector('[data-k=rdiff]') || {}).textContent || ''; return t.replace(/\s+/g, ' '); });
    ok(dt.includes('새로 들어옴 (입사) ' + add) && dt.includes('빠짐 (퇴사) ' + gone), `전주 대비 명단 변동 표시 (입사 ${add} · 퇴사 ${gone}): ` + dt.slice(0, 60)); }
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
  await p.click('[data-act=adm][data-id=users]'); await p.waitForTimeout(200);
  await p.fill('#ue', 'leader-r4@회사도메인'); await p.fill('#un', 'R4 팀장'); await p.selectOption('#ur', '열람(자기 팀)'); await p.click('[data-act=userAdd]'); await p.waitForTimeout(300);
  s = await S(); ok(s.settings.users.some(u => u.email === 'leader-r4@회사도메인' && u.role === '열람(자기 팀)'), '권한 등록 저장');
  await p.selectOption('[data-act=userRole][data-id="leader-r4@회사도메인"]', '열람(전체)'); await p.waitForTimeout(300); s = await S(); ok(s.settings.users.find(u => u.email === 'leader-r4@회사도메인').role === '열람(전체)', '역할 변경');
  await p.click('[data-act=userDel][data-id="leader-r4@회사도메인"]'); await p.waitForTimeout(300); s = await S(); ok(!s.settings.users.some(u => u.email === 'leader-r4@회사도메인'), '권한 삭제');
  // 미리보기(대표 · 팀장 화면): 관리자 메뉴 없음
  await p.click('[data-act=preview]'); await p.waitForTimeout(300); ok(!(await p.$('[data-act=tab][data-id=admin]')) && !!(await p.$('[data-act=previewOff]')) && !!(await p.$('.kpis')), '미리보기: 관리자 메뉴 숨김');
  await p.click('.sb [data-act=previewOff]'); await p.waitForTimeout(300); ok(!!(await p.$('[data-act=tab][data-id=admin]')), '관리자 복귀');
  // ---- v0.4: 오늘 날짜 · 관리자 가로 메뉴 · 예비 인력 넣기/빼기 · 양식 다운 · 일괄 업로드 ----
  const td = new Date(); const tds = td.getFullYear() + '-' + String(td.getMonth() + 1).padStart(2, '0') + '-' + String(td.getDate()).padStart(2, '0');
  ok((await p.textContent('.top .today')).includes(tds) && /\([일월화수목금토]\)/.test(await p.textContent('.top .today')), '상단 TODAY ' + tds + ' (요일)');
  // v0.4.3 — 제목이 TODAY보다 왼쪽 · 영문 부제 없음 / v0.4.4 — 상단 바와 로고 칸 배경은 흰색(--card)으로 원상복귀
  const hd = await p.evaluate(() => { const t = document.querySelector('.top'), h1 = t.querySelector('h1').getBoundingClientRect(), td = t.querySelector('.today').getBoundingClientRect(), g = getComputedStyle(document.documentElement).getPropertyValue('--card').trim(), rgb = c => { const d = document.createElement('i'); d.style.color = c; document.body.appendChild(d); const v = getComputedStyle(d).color; d.remove(); return v; };
    return { order: h1.right <= td.left, sub: /Security Filtered View/.test(t.textContent), top: getComputedStyle(t).backgroundColor === rgb(g), logo: ['rgba(0, 0, 0, 0)', rgb(g)].includes(getComputedStyle(document.querySelector('.sb-logo')).backgroundColor) && getComputedStyle(document.querySelector('.sb')).backgroundColor === rgb(g) }; });
  ok(hd.order && !hd.sub && hd.top && hd.logo, '상단 바: 제목 → TODAY 순서 · 영문 부제 제거 · 흰색 배경(바 · 로고 칸) ' + JSON.stringify(hd));
  await p.click('[data-act=tab][data-id=admin]'); await p.waitForTimeout(200); ok((await p.$$('.admnav a')).length === 5 && !!(await p.$('.admnav a.off')) && !(await p.$('.sb a.off')), '관리자 가로 메뉴 4 + 파견 추천(2차, 관리자에만)');
  await p.click('.top [data-act=sync]'); await p.waitForTimeout(200); ok((await p.textContent('#ov')).includes('Apps Script') && (await p.textContent('#ov')).includes('엑셀'), '주간 동기화 안내 모달'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.click('[data-act=adm][data-id=weekly]'); await p.waitForTimeout(200); await p.click('[data-act=demo2]'); await p.waitForTimeout(800);
  const tst = await p.textContent('.tst-w').catch(() => ''); ok(/완료되었습니다/.test(tst) && /12팀 중 10팀 갱신/.test(tst) && /미갱신 R1 · R7/.test(tst), '완료 메시지: ' + tst.slice(0, 80));
  await p.click('[data-act=tab][data-id=admin]'); await p.waitForTimeout(200);
  await p.click('[data-act=adm][data-id=bench]'); await p.waitForTimeout(300);
  const Wb = (await S()).weeks['2026-11-09']; const assignedOne = Wb.records.flatMap(r => r.people).find(n => Wb.roster[n] && /^R/.test(Wb.roster[n].team) && !Wb.bench.some(b => b.name === n)); const benchOne = Wb.bench.find(b => b.fresh && !b.manual).name;
  await p.fill('#bn', assignedOne); await p.fill('#bnote', '11/20 철수 확정'); await p.click('[data-act=benchAdd]'); await p.waitForTimeout(800);
  s = await S(); ok(s.benchAdj[assignedOne] && s.benchAdj[assignedOne].mode === 'add' && s.weeks['2026-11-09'].bench.some(b => b.name === assignedOne && b.manual) && s.weeks['2026-08-11'].bench.some(b => b.name === assignedOne), '예비 추가(투입 중인 사람) → 두 주차 모두 반영: ' + assignedOne);
  await p.click(`[data-act=benchRemove][data-id="${benchOne}"]`); await p.waitForTimeout(200); await p.fill('#brn', '12월까지 교육'); await p.click('#ov [data-mo=ok]'); await p.waitForTimeout(800);
  s = await S(); ok(s.benchAdj[benchOne].mode === 'remove' && !s.weeks['2026-11-09'].bench.some(b => b.name === benchOne) && s.weeks['2026-11-09'].benchRemoved.some(b => b.name === benchOne) && s.weeks['2026-11-09'].kpi.benchFresh === Wb.kpi.benchFresh, '예비 제외 → 목록에서 빠지고 KPI 반영(+1 -1): ' + benchOne);
  await p.click(`[data-act=benchReset][data-id="${benchOne}"]`); await p.waitForTimeout(800); s = await S(); ok(!s.benchAdj[benchOne] && s.weeks['2026-11-09'].bench.some(b => b.name === benchOne), '조정 해제 → 시트 기준 복귀');
  const [tdl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=tplDown][data-kind=bench]')]); const twb = X.read(fs.readFileSync(await tdl.path()), { type: 'buffer' }); const trows = X.utils.sheet_to_json(twb.Sheets[twb.SheetNames[0]], { header: 1 });
  ok(trows[0][0] === '이름' && trows[0][1].indexOf('추가/제외') >= 0 && trows.some(r => r[0] === assignedOne && r[1] === '추가'), '예비 양식 다운(현재 조정 포함)');
  for (const k of ['dict', 'overrides', 'users', 'weekly']) { const [d] = await Promise.all([p.waitForEvent('download'), p.evaluate(k => MAP.ACT.tplDown({ dataset: { kind: k } }), k)]); const w = X.read(fs.readFileSync(await d.path()), { type: 'buffer' }); ok(w.SheetNames.length >= 1 && X.utils.sheet_to_json(w.Sheets[w.SheetNames[0]], { header: 1 }).length >= 2, k + ' 양식 다운'); }
  const nUsers = s.settings.users.length;
  const applied = await p.evaluate(() => { let r = {}; MAP.commit(null, () => { r.users = MAP.bulkApply('users', [['bulk-a@회사도메인', 'A 팀장', '열람(자기 팀)'], ['bulk-b@회사도메인', 'B', '관리자'], ['없는메일', 'x', 'y']]); r.ov = MAP.bulkApply('overrides', [['[고객사901] 신규 AI콜봇 구축', '완료', '일괄']]); r.bench = MAP.bulkApply('bench', [[MAP.cur().bench[0].name, '제외', '휴가'], ['[인력999]', '추가', '']]); r.dict = MAP.bulkApply('dict', [['[고객사901]|신규 AI콜봇 구축', '[고객사901] AI콜봇 구축(표준)', 'AICC/AI', '프로젝트']]); }); MAP.render(); return r; });
  s = await S(); ok(applied.users === 2 && s.settings.users.length === nUsers + 2 && s.settings.users.find(u => u.email === 'bulk-a@회사도메인').role === '열람(자기 팀)', '권한 일괄 업로드 2건(잘못된 메일 제외)');
  ok(applied.ov === 1 && s.overrides['[고객사901] 신규 AI콜봇 구축'].status === '완료', '상태 덮어쓰기 일괄');
  ok(applied.bench === 2 && Object.values(s.benchAdj).filter(a => a.mode === 'remove').length >= 1 && s.weeks['2026-11-09'].benchRemoved.length >= 1, '예비 조정 일괄(모든 주차 재정제)');
  ok(applied.dict === 1 && s.weeks['2026-11-09'].projects.some(x => x.name === '[고객사901] AI콜봇 구축(표준)'), '사전 일괄 → 표준명 즉시 반영');
  // v0.4.2 — 목록 머리의 숫자가 KPI와 맞물리는지 (진행 + 숨김 = KPI 진행 중, 예비 즉시 투입 = KPI 예비)
  const nums = await p.evaluate(() => { MAP.ui.role = 'admin'; MAP.ui.f = { team: '', kind: '', status: '', biz: '', q: '', stale: false }; MAP.ui.tab = 'projects'; MAP.render();
    const W = MAP.cur(), pl = document.querySelector('[data-k=plist]').textContent, ph = document.querySelector('[data-k=phid]');
    MAP.ui.tab = 'bench'; MAP.render(); const bl = document.querySelector('[data-k=blist]').textContent; MAP.ui.tab = 'projects'; MAP.render();
    return { pl, ph: ph ? ph.textContent : '', bl, live: W.projects.filter(x => MAP.statusOf(x) !== '완료').length, bench: W.kpi.benchFresh, leaving: W.bench.filter(b => b.fresh && b.reason === '철수 예정(투입 중)').length }; });
  const pLive = +(/진행 (\d+)/.exec(nums.pl) || [])[1], pHid = +((/(\d+)건/.exec(nums.ph) || [])[1] || 0);
  ok(pLive + pHid === nums.live, `프로젝트 목록 진행 ${pLive} + 숨김 ${pHid} = KPI ${nums.live} (${nums.pl})`);
  const bNow = nums.leaving ? +(/즉시 투입 (\d+)/.exec(nums.bl) || [])[1] : +(/(\d+)명 표시/.exec(nums.bl) || [])[1];
  ok(bNow === nums.bench && (!nums.leaving || nums.bl.includes('철수 예정 ' + nums.leaving)), `예비 목록 즉시 투입 ${bNow} = KPI ${nums.bench} (${nums.bl})`);
  await p.reload(); await p.waitForTimeout(600); ok((await p.textContent('.top')).includes('2026.11.09') && Object.keys((await S()).weeks).length === 2, '새로고침 후 2개 주차 유지 · 최신 주차 표시');
  // v0.4.2 — 좁은 데스크톱 · 태블릿 폭에서 상단 바 글자가 바 밖으로 넘치지 않음
  for (const w of [1024, 820]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(250);
    const spill = await p.evaluate(() => { const t = document.querySelector('.top'), r = t.getBoundingClientRect(); return [...t.querySelectorAll('*')].filter(e => e.getBoundingClientRect().bottom > r.bottom + 1).length; });
    ok(spill === 0, `${w}px 상단 바 넘침 없음 (${spill})`); }
  // 모바일
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
  ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), '모바일 가로 넘침 없음');
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : ' ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
