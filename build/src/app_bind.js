/* app_bind.js — 시작 · 이벤트 위임 (버튼이 실제로 하는 일). 반드시 마지막에 합친다. */
var MAP = (typeof MAP !== 'undefined') ? MAP : {};
(function (M) {
  'use strict';
  const A = M.ACT = {};
  const h = M.h;
  function ingest(buf, name) {
    let res; const ok = M.commit(null, () => { const sheets = M.readXlsx(buf); res = M.runWeek(sheets, null, name); M.log('주간 동기화', name + ' → ' + res.week); });
    if (ok === false) return;
    M.ui.tab = 'projects'; M.render();
    M.toast(`${res.week.replace(/-/g, '.')} 주차 반영 — 항목 ${res.records.length} · 프로젝트 ${res.projects.length} · 예비 ${res.kpi.benchFresh}명 · 오류 ${res.issues.length}건`, 'ok', 4000);
  }
  A.sync = () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls'; inp.onchange = () => { const f = inp.files[0]; if (!f) return; f.arrayBuffer().then(b => ingest(b, f.name)).catch(e => M.toast('엑셀을 읽지 못했어요: ' + e.message, 'bad')); }; document.body.appendChild(inp); inp.click(); setTimeout(() => inp.remove(), 60000); };
  A.demo = () => { if (!M.DEMO_XLSX) return; const bin = atob(M.DEMO_XLSX); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); ingest(buf.buffer, '주간회의_FY26(익명화 데모).xlsx'); };
  A.week = el => { M.ui.week = el.value; M.render(); };
  A.tab = el => { M.ui.tab = el.dataset.id; M.render(); };
  A.charts = () => { M.ui.chartsOpen = !M.ui.chartsOpen; M.render(); };
  A.f = el => { M.ui.f[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; M.render(); };
  A.q = el => { M.ui.f.q = el.value; clearTimeout(M._qt); M._qt = setTimeout(() => { M.render(); const i = document.querySelector('[data-act=q]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); };
  A.freset = () => { M.ui.f = { team: '', kind: '', status: '', biz: '', q: '', stale: false }; M.render(); };
  A.open = el => M.openProject(el.dataset.id);
  A.ovStatus = el => { const name = el.dataset.id; M.commit('상태를 바꿨어요 — 이 값이 우선합니다.', () => { M.S.overrides[name] = { status: el.value }; M.log('상태 변경', name + ' → ' + el.value); }); M.render(); };   // 뒤의 목록도 바로 갱신
  A.dictAdd = el => { const i = el.dataset.i; const name = document.getElementById('dn' + i).value.trim(); const biz = document.getElementById('db' + i).value; if (!name) return M.toast('표준명을 적어 주세요.', 'warn');
    M.commit(`「${name}」 등록 — [다시 정제]를 누르면 반영돼요.`, () => { M.S.dict[el.dataset.key] = { name, biz }; M.log('표준명 등록', el.dataset.key + ' → ' + name); }); M.render(); };
  A.dictAll = () => { const W = M.cur(); if (!W) return; M.commit(`${W.hints.length}개를 임시 이름 그대로 등록했어요 — [다시 정제]를 누르세요.`, () => { W.hints.forEach(x => { if (!M.S.dict[x.key]) M.S.dict[x.key] = { name: x.name, biz: x.biz }; }); /* 이미 등록한 것은 그대로 */ M.log('표준명 일괄 등록', W.hints.length + '개'); }); M.render(); };
  A.dictDel = el => { M.commit('사전에서 지웠어요.', () => { delete M.S.dict[el.dataset.key]; }); M.render(); };
  A.rerun = () => { const w = M.ui.week; const ok = M.commit('현재 사전으로 다시 정제했어요.', () => { M.rerun(w); M.log('다시 정제', w); }); if (ok !== false) M.render(); };
  A.delWeek = el => M.modal({ title: '주차 삭제', ok: '삭제', body: `<p>${h(el.dataset.id)} 주차 스냅샷을 지울까요? 되돌릴 수 없어요.</p>`, onOk: () => { M.commit('지웠어요.', () => { delete M.S.weeks[el.dataset.id]; M.ui.week = M.weeks().pop() || null; }); } });
  A.resetAll = () => M.modal({ title: '전체 초기화', ok: '초기화', body: '<p>모든 주차 · 사전 · 설정을 지우고 처음 상태로 돌아갑니다.</p>', onOk: () => { M.S = M.blank(); M.save(); M.ui.week = null; } });
  A.dictXlsx = () => { const rows = [['별칭(고객사|제목)', '표준명', '사업영역']].concat(Object.keys(M.S.dict).map(k => [k, M.S.dict[k].name, M.S.dict[k].biz || ''])); xlsx([{ name: '사전', rows }], '인력가동맵_표준명사전.xlsx'); };
  A.exportXlsx = () => {   // 보고용 시트 7개 탭 구조 (PRD 6장)
    const W = M.cur(); if (!W) return;
    const sheets = [
      { name: '프로젝트', rows: [['주차', '표준명', '고객사', '사업영역', '구분', '담당팀', '투입인력', '상태', '변동', '요약', '원문(팀별)']].concat(W.projects.map(p => [W.week, p.name, p.customer || '', p.biz, p.kind, p.teams.join(','), p.people.join(','), M.statusOf(p), p.change || '', p.summary, p.entries.map(e => '[' + e.sheet + '] ' + e.text).join('\n')])) },
      { name: '투입', rows: [['주차', '이름', '팀', '직무', '프로젝트', '출처 시트', '구분']].concat(W.records.flatMap(r => r.people.filter(p => W.roster[p]).map(p => [W.week, p, W.roster[p].team, W.roster[p].job, r.name, r.sheet, r.kind]))) },
      { name: '예비', rows: [['주차', '이름', '팀', '직무', '사유', '팀 시트 갱신']].concat(W.bench.map(b => [W.week, b.name, b.team, b.job, b.reason, b.fresh ? 'Y' : 'N'])) },
      { name: '이력', rows: [['주차', '진행 프로젝트', '투입 인력', '가동률', '예비(갱신 팀)', '예비(전체)', '철수 예정', '미갱신 시트', '항목', '오류']].concat(M.weeks().map(w => { const k = M.S.weeks[w].kpi; return [w, k.projects, k.assigned, k.rate, k.benchFresh, k.bench, k.leaving, k.stale.join(','), k.records, k.issues]; })) },
      { name: '사전', rows: [['별칭(고객사|제목)', '표준명', '사업영역']].concat(Object.keys(M.S.dict).map(k => [k, M.S.dict[k].name, M.S.dict[k].biz || ''])) },
      { name: '오류', rows: [['주차', '시트', '유형', '내용']].concat(W.issues.map(i => [W.week, i.sheet, i.type, i.text])) },
      { name: '설정', rows: [['항목', '값'], ['마감', M.S.settings.deadline], ['팀장 열람', M.S.settings.leaderScope], ['가용 판정 제외 부서', M.S.settings.excludeDepts.join(',')], ['시트 유형', Object.keys(W.sheetInfo).map(n => n + ':' + W.sheetInfo[n].type).join(' ')]] }];
    xlsx(sheets, `인력가동맵_보고_${W.week}.xlsx`); M.commit(null, () => M.log('보고용 내보내기', W.week));
  };
  function xlsx(sheets, name) { const wb = XLSX.utils.book_new(); sheets.forEach(s => { const ws = XLSX.utils.aoa_to_sheet(s.rows); XLSX.utils.book_append_sheet(wb, ws, s.name); }); const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }); M.download(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name); }

  document.addEventListener('click', ev => { const el = ev.target.closest('[data-act]'); if (!el || el.matches('select,input')) return; const f = A[el.dataset.act]; if (f) { try { f(el, ev); } catch (x) { console.error(x); M.toast('처리하지 못했어요: ' + x.message, 'bad'); } } });
  document.addEventListener('change', ev => { const el = ev.target.closest('[data-act]'); if (el && el.matches('select,input[type=checkbox]')) { const f = A[el.dataset.act]; if (f) f(el, ev); } });
  document.addEventListener('input', ev => { const el = ev.target; if (el.matches('input[data-act=q]')) A.q(el); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && document.getElementById('ov')) { M.closeModal(); M.render(); } });
  document.addEventListener('dragover', ev => { ev.preventDefault(); }); document.addEventListener('drop', ev => { ev.preventDefault(); const f = ev.dataTransfer && ev.dataTransfer.files[0]; if (f && /\.xlsx?$/i.test(f.name)) f.arrayBuffer().then(b => ingest(b, f.name)); });
  M.start = function () { M.S = M.load() || M.blank(); M.ui.week = M.weeks().pop() || null; M.render(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', M.start); else M.start();
})(MAP);
