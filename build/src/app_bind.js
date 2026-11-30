/* app_bind.js — 시작 · 이벤트 위임 (버튼이 실제로 하는 일). 반드시 마지막에 합친다. */
var MAP = (typeof MAP !== 'undefined') ? MAP : {};
(function (M) {
  'use strict';
  const A = M.ACT = {};
  const h = M.h;
  // 올리기: 대상 주차(M.ui.upWeek)가 있으면 그 주차에 시트를 합치고(팀별 순차 업로드), 없으면 파일 날짜로 새 주차
  function ingest(buf, name, opt) {
    opt = opt || {}; let res; const target = opt.week !== undefined ? opt.week : (M.ui.upWeek || null);
    const ok = M.commit(null, () => { let sheets = opt.sheets || M.readXlsx(buf); if (opt.only) { const o = {}; opt.only.forEach(n => { if (sheets[n]) o[n] = sheets[n]; }); sheets = o; }
      res = M.runWeek(sheets, target, name); M.log('주간 동기화', name + (opt.only ? ' [' + opt.only.join(',') + ']' : '') + ' → ' + res.week); });
    if (ok === false) return null;
    if (!opt.quiet) { if (!opt.stay) M.ui.tab = 'projects'; M.render(); M.afterSave(() => M.toast(syncMsg(res), 'ok', 5000)); }
    return res;
  }
  // 완료 메시지: "완료되었습니다 · 12팀 중 10팀 갱신 · 미갱신 R1 · R7 …"
  const syncMsg = res => { const all = Object.keys(res.sheetInfo).length, fr = all - res.kpi.stale.length; return `완료되었습니다 — ${res.week.replace(/-/g, '.')} 주차 · ${all}팀 중 ${fr}팀 갱신${res.kpi.stale.length ? ' · 미갱신 ' + res.kpi.stale.join(' · ') : ''} · 항목 ${res.records.length} · 프로젝트 ${res.projects.length} · 예비 ${res.kpi.benchFresh}명 · 오류 ${res.issues.length}건`; };
  // [주간 동기화]: 실제 운영은 Apps Script가 구글시트를 직접 읽는다. 프로토타입은 안내 뒤 엑셀을 올려 같은 정제를 돌린다
  // v0.6 서버 모드: [주간 동기화] = Apps Script가 원본 구글시트를 직접 읽어 정제 · 저장 (syncNow). 성공 문구는 서버 응답 뒤
  A.syncServer = () => {
    if (M.pending) return M.toast('저장 중이에요 — 잠시 뒤 다시 눌러 주세요.', 'warn');
    M.pending++; M.toast('원본 구글시트를 읽어 정제하는 중이에요…', '', 15000);
    return M.stores.gas.call('syncNow').then(r => { const o = typeof r === 'string' ? JSON.parse(r) : r; M.S = M.normalize(o.state) || M.blank(); M.ui.week = M.weeks().pop() || null; M.ui.tab = 'projects'; M.render(); M.toast(o.summary, 'ok', 6000); },
      e => M.toast('동기화하지 못했어요: ' + (e.message || e), 'bad', 7000)).then(() => { M.pending--; });
  };
  A.sync = () => M.store.async ? A.syncServer() : M.modal({ title: '주간 동기화', ok: '엑셀 선택해서 동기화', body: `<div class="al" style="margin-bottom:12px"><span class="ai">${M.ICON.sync}</span><div><b>실제 운영</b>: 이 버튼을 누르면 강현주 차장 계정의 스크립트(Apps Script)가 팀장 구글시트 ${(M.cur() && M.cur().R_TEAMS.length) || 12}개를 직접 읽어 정제하고, "완료되었습니다 · ○○팀 중 ○○팀 갱신"을 띄웁니다. 매주 수요일 10:30에는 자동으로 돌아갑니다.</div></div>
      <p style="margin:0 0 6px"><b>지금(프로토타입)</b>: 구글시트가 연결되기 전이라, 주간회의 구글시트를 <b>엑셀(.xlsx)로 내려받아</b> 올리면 같은 정제가 실행됩니다. 전체 파일이든 팀 시트 하나든 올릴 수 있어요.</p>
      <p class="note" style="margin:0">올릴 주차: ${M.ui.upWeek ? M.ui.upWeek.replace(/-/g, '.') + ' 주차에 합치기' : '파일 작성일로 새 주차 (관리자 › 주간업무 관리에서 바꿀 수 있음)'}</p>`, onOk: () => { A.pick(); } });
  A.pick = () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls'; inp.onchange = () => { const f = inp.files[0]; if (!f) return; f.arrayBuffer().then(b => ingest(b, f.name)).catch(e => M.toast('엑셀을 읽지 못했어요: ' + e.message, 'bad')); }; document.body.appendChild(inp); inp.click(); setTimeout(() => inp.remove(), 60000); };
  A.demo = () => { if (!M.DEMO_XLSX) return; ingest(M.b64buf(M.DEMO_XLSX), '주간회의_FY26(익명화 데모).xlsx', { week: null }); };
  A.demo2 = () => { if (!M.DEMO2_XLSX) return; ingest(M.b64buf(M.DEMO2_XLSX), '주간회의_FY26_2026-11-09(익명화 데모).xlsx', { week: null }); };
  // 시뮬레이션: 이번 주차 파일을 팀장 12명이 각자 순차 업로드하는 상황 — 전체 리스트 + R시트 하나씩 합쳐 넣는다
  A.simTeams = () => { if (!M.DEMO2_XLSX) return; const sheets = M.readXlsx(M.b64buf(M.DEMO2_XLSX)); const teams = M.teamSheetsOf(sheets); const roster = Object.keys(sheets).filter(n => !/^R\d+$/.test(n));
    const wk = M.parse.run(sheets, {}).week;   // 파일 전체의 기준 주차(가장 많은 작성일) — 첫 팀이 미갱신 시트여도 주차가 밀리지 않게
    const first = ingest(null, `주간회의_${teams[0]}_전체리스트포함.xlsx`, { sheets, only: roster.concat(teams[0]), week: wk, quiet: true }); if (!first) return; M.ui.upWeek = wk; M.ui.week = wk; M.ui.tab = 'admin';
    let i = 1; const step = () => { if (i >= teams.length) { M.ui.upWeek = ''; M.render(); M.toast(`${wk.replace(/-/g, '.')} 주차 — 팀장 ${teams.length}명 업로드 취합 완료`, 'ok', 4000); return; }
      const t = teams[i++]; ingest(null, `주간회의_${t}_${wk}.xlsx`, { sheets, only: [t], week: wk, quiet: true }); M.render(); M.toast(`${t} 팀장 업로드 (${i}/${teams.length})`, '', 900); setTimeout(step, 350); };
    M.render(); step(); };
  A.week = el => { M.ui.week = el.value; M.render(); };
  A.weekStep = el => { const ws = M.weeks(); const i = ws.indexOf(M.ui.week) + (+el.dataset.d); if (ws[i]) { M.ui.week = ws[i]; M.render(); } };
  A.upWeek = el => { M.ui.upWeek = el.value; M.render(); };
  A.delSheet = el => M.modal({ title: '시트 강제 삭제', ok: '삭제', body: `<p><b>${h(el.dataset.id)}</b> 시트를 ${h(el.dataset.w)} 주차에서 지우고 다시 정제합니다. 팀장이 다시 올리면 복구돼요.</p>`, onOk: () => { M.commit('지우고 다시 정제했어요.', () => { M.delSheet(el.dataset.w, el.dataset.id); M.log('시트 강제 삭제', el.dataset.w + ' ' + el.dataset.id); }); } });
  A.delOv = el => { M.commit('상태 덮어쓰기를 지웠어요 — 키워드 판정값으로 돌아갑니다.', () => { delete M.S.overrides[el.dataset.id]; }); M.render(); };
  A.userAdd = () => { const email = (document.getElementById('ue').value || '').trim(), name = (document.getElementById('un').value || '').trim(), role = document.getElementById('ur').value; if (!email || email.indexOf('@') < 0) return M.toast('이메일(구글 계정)을 적어 주세요.', 'warn'); if (M.S.settings.users.some(u => u.email === email)) return M.toast('이미 등록된 계정이에요.', 'warn');
    M.commit(`${email} 등록 — 링크로 열람할 수 있어요.`, () => { M.S.settings.users.push({ email, name, role }); M.log('권한 등록', email + ' ' + role); }); M.render(); };
  A.userRole = el => { M.commit('역할을 바꿨어요.', () => { const u = M.S.settings.users.find(x => x.email === el.dataset.id); if (u) u.role = el.value; M.log('권한 변경', el.dataset.id + ' → ' + el.value); }); M.render(); };
  A.userDel = el => { if (M.S.settings.users.filter(u => u.role === '관리자').length <= 1 && (M.S.settings.users.find(u => u.email === el.dataset.id) || {}).role === '관리자') return M.toast('관리자는 최소 1명 남겨야 해요.', 'warn'); M.commit('권한을 지웠어요.', () => { M.S.settings.users = M.S.settings.users.filter(u => u.email !== el.dataset.id); M.log('권한 삭제', el.dataset.id); }); M.render(); };
  A.scope = el => { M.commit('열람 범위를 바꿨어요.', () => { M.S.settings.leaderScope = el.value; }); M.render(); };
  A.preview = () => { M.ui.role = 'viewer'; M.ui.tab = 'projects'; M.render(); window.scrollTo(0, 0); M.toast('대표 · 팀장에게 보이는 보고용 화면이에요. 상단 [관리자로 돌아가기]로 복귀.', '', 3500); };
  A.previewOff = () => { if (M.locked) return; M.ui.role = 'admin'; M.render(); };
  A.tab = el => { M.ui.tab = el.dataset.id; M.render(); };
  A.adm = el => { M.ui.adm = el.dataset.id; M.render(); };
  // 관리자 공통: 엑셀 양식 다운 · 일괄 업로드
  A.tplDown = el => { const k = el.dataset.kind; xlsx(M.templateSheets(k), `인력가동맵_${k === 'weekly' ? '팀주간회의양식' : M.TPL[k].name + '_양식'}.xlsx`); };
  A.bulkUp = el => { const k = el.dataset.kind; if (k === 'weekly') return A.pick(); const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls';
    inp.onchange = () => { const f = inp.files[0]; if (!f) return; f.arrayBuffer().then(b => { const wb = XLSX.read(b, { type: 'array' }); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null }).slice(1); let n = 0;
      const ok = M.commit(null, () => { n = M.bulkApply(k, rows); M.log('일괄 업로드', M.TPL[k].name + ' ' + n + '건 (' + f.name + ')'); }); if (ok !== false) { M.render(); M.afterSave(() => M.toast(`${M.TPL[k].name} ${n}건 반영${n ? '' : ' — 양식(머리글 · 값)을 확인해 주세요'}`, n ? 'ok' : 'warn', 3500)); } }).catch(e => M.toast('엑셀을 읽지 못했어요: ' + e.message, 'bad')); };
    document.body.appendChild(inp); inp.click(); setTimeout(() => inp.remove(), 60000); };
  // 예비 인력 관리
  A.benchAdd = () => { const name = (document.getElementById('bn').value || '').trim(), note = (document.getElementById('bnote').value || '').trim(); const W = M.cur(); if (!W) return;
    if (!W.roster[name]) return M.toast('전체리스트에 있는 이름을 골라 주세요.', 'warn'); if (!/^R/.test(W.roster[name].team)) return M.toast('R계열(기술) 직원만 예비 인력으로 관리해요.', 'warn');
    M.commit(`${name} 예비 인력에 추가 — 모든 주차에 반영`, () => { M.S.benchAdj[name] = { mode: 'add', note }; M.rerunAll(); M.log('예비 추가', name + ' ' + note); }); M.render(); };
  A.benchRemove = el => { const name = el.dataset.id; M.modal({ title: '예비 인력에서 제외', ok: '제외', body: `<p><b>${h(name)}</b>을(를) 예비 인력 목록에서 뺍니다(휴가 · 교육 · 파견 확정 등). 사유:</p><input class="inp" id="brn" style="width:100%" placeholder="예: 12월까지 교육">`, onOk: ov => { const note = (ov.querySelector('#brn').value || '').trim(); M.commit(`${name} 예비에서 제외`, () => { M.S.benchAdj[name] = { mode: 'remove', note }; M.rerunAll(); M.log('예비 제외', name + ' ' + note); }); } }); };
  A.benchReset = el => { const name = el.dataset.id; M.commit(`${name} 수동 조정을 지웠어요 — 시트 기준으로 돌아갑니다.`, () => { delete M.S.benchAdj[name]; M.rerunAll(); M.log('예비 조정 해제', name); }); M.render(); };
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
  A.dictXlsx = () => A.tplDown({ dataset: { kind: 'dict' } });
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
  // 시작: local은 바로, gas(Apps Script)는 서버에서 불러온 뒤 그린다. 저장 중에 창을 닫으면 경고
  M.start = function () {
    const go = s => { M.S = s || M.blank(); M.ui.week = M.weeks().pop() || null; if (M.me && M.me.role && M.me.role !== '관리자') { M.ui.role = 'viewer'; M.locked = true; } M.render(); };   // v0.6: 열람자는 보고용 화면에 고정
    if (!M.store.async) return go(M.load());
    document.getElementById('app').innerHTML = '<div class="boot" data-k="boot">불러오는 중…</div>';
    M.loadAsync().then(go, e => { document.getElementById('app').innerHTML = '<div class="boot bad" data-k="boot">데이터를 불러오지 못했어요 — 새로고침해 주세요. (' + h(e.message || e) + ')</div>'; });
  };
  window.addEventListener('beforeunload', ev => { if (M.pending > 0) { ev.preventDefault(); ev.returnValue = ''; } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', M.start); else M.start();
})(MAP);
