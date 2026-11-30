// 저장소 어댑터 검사 (v0.5) — 가짜 google.script.run(Apps Script)을 심어 서버 모드로 띄운다.
// 판정: 화면이 아니라 가짜 서버 저장소(window.__srv.data)와 localStorage를 본다.
const { chromium } = require('playwright'); const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../dist/index.html');
const FAKE = () => {
  window.__srv = { data: null, fail: false, saves: 0, loads: 0, delay: 150 };
  const runner = (ok, no) => new Proxy({}, { get: (_, k) => {
    if (k === 'withSuccessHandler') return f => runner(f, no);
    if (k === 'withFailureHandler') return f => runner(ok, f);
    return arg => setTimeout(() => {
      const s = window.__srv;
      if (k === 'ecsLoad') { s.loads++; return ok && ok(s.data); }
      if (k === 'ecsSave') { if (s.fail) return no && no(new Error('서버 오류(가짜)')); s.saves++; s.data = arg; return ok && ok(true); }
      no && no(new Error('없는 함수 ' + String(k)));
    }, window.__srv.delay);
  } });
  window.google = { script: { run: runner(null, null) } };
};
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => { if (!c) errs.push(m); };
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.addInitScript(FAKE);
  await p.goto(URL); await p.waitForTimeout(600);
  const st = await p.evaluate(() => ({ store: MAP.store.name, loads: window.__srv.loads, ls: localStorage.getItem('ecs_map_v1'), demo: !!document.querySelector('[data-act=demo]') }));
  ok(st.store === 'gas' && st.loads === 1 && st.demo, '서버 모드로 시작 · 서버에서 1번 불러옴: ' + JSON.stringify(st));
  // 저장: 성공 문구는 서버 응답 뒤에만
  await p.evaluate(() => { window.__srv.delay = 800; });
  await p.click('[data-act=demo]'); await p.waitForTimeout(250);
  const mid = await p.evaluate(() => ({ pending: MAP.pending, toast: (document.querySelector('.tst-w') || {}).textContent || '', saves: window.__srv.saves }));
  ok(mid.pending >= 1 && mid.saves === 0 && !/완료되었습니다/.test(mid.toast), '서버 응답 전에는 “완료” 문구 없음: ' + JSON.stringify(mid));
  await p.waitForTimeout(1500);
  const done = await p.evaluate(() => { const d = JSON.parse(window.__srv.data || 'null'); return { pending: MAP.pending, toast: (document.querySelector('.tst-w') || {}).textContent || '', weeks: d ? Object.keys(d.weeks) : [], ls: localStorage.getItem('ecs_map_v1') }; });
  ok(done.pending === 0 && done.weeks.join() === '2026-08-11' && /완료되었습니다/.test(done.toast), '서버 저장 뒤 “완료” 문구 · 서버에 주차 저장: ' + JSON.stringify({ ...done, toast: done.toast.slice(0, 30) }));
  ok(done.ls === null, '서버 모드에서는 브라우저(localStorage)에 저장하지 않음');
  // 새로고침: 서버 데이터로 다시 그림
  await p.evaluate(() => { window.__keep = window.__srv.data; sessionStorage.setItem('keep', window.__srv.data); });
  await p.addInitScript(() => { const k = sessionStorage.getItem('keep'); if (k && window.__srv) window.__srv.data = k; });
  await p.reload(); await p.waitForTimeout(800);
  ok(await p.evaluate(() => !!document.querySelector('.kpis') && MAP.cur() && MAP.cur().week === '2026-08-11'), '새로고침 → 서버 데이터로 대시보드 복원');
  // 실패: 서버 저장 오류 → 실패 안내 · 서버 상태로 되돌림 · 성공 문구 없음
  const before = await p.evaluate(() => Object.keys(MAP.S.overrides).length);
  await p.evaluate(() => { window.__srv.fail = true; window.__srv.delay = 100; const name = MAP.cur().projects[0].name; MAP.commit('상태를 바꿨어요 — 이 값이 우선합니다.', () => { MAP.S.overrides[name] = { status: '완료' }; }); });
  await p.waitForTimeout(900);
  const fail = await p.evaluate(() => ({ ov: Object.keys(MAP.S.overrides).length, toast: (document.querySelector('.tst-w') || {}).textContent || '', pending: MAP.pending }));
  ok(fail.ov === before && /저장하지 못했어요/.test(fail.toast) && !/이 값이 우선합니다/.test(fail.toast) && fail.pending === 0, '저장 실패 → 서버 상태로 되돌림 · 실패 안내: ' + JSON.stringify({ ...fail, toast: fail.toast.slice(0, 30) }));
  // 불러오기 실패 화면
  const p2 = await (await b.newContext()).newPage();
  await p2.addInitScript(FAKE); await p2.addInitScript(() => { window.google.script.run = { withSuccessHandler() { return this; }, withFailureHandler(f) { this.f = f; return this; }, ecsLoad() { setTimeout(() => this.f(new Error('권한 없음')), 50); } }; });
  await p2.goto(URL); await p2.waitForTimeout(500);
  ok(/불러오지 못했어요/.test(await p2.textContent('[data-k=boot]')), '서버 불러오기 실패 안내');
  // 로컬 모드는 그대로
  const p3 = await (await b.newContext()).newPage(); await p3.goto(URL); await p3.waitForTimeout(300);
  ok(await p3.evaluate(() => MAP.store.name === 'local'), 'google 없으면 로컬(브라우저) 모드');
  await b.close();
  if (errs.length) { console.log(errs.join('\n')); process.exit(1); } console.log(' adapter OK');
})();
