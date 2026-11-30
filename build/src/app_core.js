/* app_core.js — 상태 · 저장(저장소 어댑터: localStorage | Apps Script) · 엑셀 읽기 · 정제 실행 · 토스트/모달. 프로토타입은 브라우저 저장, 실제 운영은 보고용 시트(Apps Script). */
var MAP = (typeof MAP !== 'undefined') ? MAP : {};
(function (M) {
  'use strict';
  const KEY = 'ecs_map_v1';
  const h = M.h = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  M.DEFAULT_USERS = [{ email: 'hr-admin@회사도메인', name: '인사팀 담당(강현주 차장)', role: '관리자' }, { email: 'ceo@회사도메인', name: '대표', role: '열람(전체)' }, { email: 'leader-r2@회사도메인', name: 'R2 팀장', role: '열람(전체)' }];
  M.ROLES = ['관리자', '열람(전체)', '열람(자기 팀)'];
  M.blank = () => ({ v: 1, weeks: {}, dict: {}, overrides: {}, benchAdj: {}, settings: { leaderScope: 'all', excludeDepts: ['A', 'B', 'F', 'P'], deadline: '수요일 10:00', users: M.DEFAULT_USERS.map(u => Object.assign({}, u)) }, log: [] });
  // ---------- 저장소 어댑터 (v0.5) ----------
  // local = 브라우저 localStorage (프로토타입 · Vercel 테스트) · gas = Apps Script 서버(google.script.run → ecsLoad / ecsSave, 서버 함수는 v0.6)
  // 규칙: “저장됐다”는 저장소가 끝났다고 답한 뒤에만. gas는 비동기라 성공 문구를 서버 응답 뒤에 띄우고, 실패하면 서버 상태로 다시 불러온다.
  M.normalize = function (s) { if (!s) return null; const b = M.blank(); Object.keys(b).forEach(k => { if (s[k] === undefined) s[k] = b[k]; }); Object.keys(b.settings).forEach(k => { if (s.settings[k] === undefined) s.settings[k] = b.settings[k]; }); return s; };
  M.stores = {
    local: { name: 'local', async: false,
      load() { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; },
      save(json) { localStorage.setItem(KEY, json); } },
    gas: { name: 'gas', async: true,
      call(fn, arg) { return new Promise((ok, no) => { google.script.run.withSuccessHandler(ok).withFailureHandler(e => no(e instanceof Error ? e : new Error((e && e.message) || String(e))))[fn](arg); }); },
      load() { return this.call('ecsLoad').then(r => { const o = r ? (typeof r === 'string' ? JSON.parse(r) : r) : null; if (o && 'state' in o && 'me' in o) { M.me = o.me; return o.state; } return o; }); },   // v0.6: { state, me }
      save(json) { return this.call('ecsSave', json); } }
  };
  M.store = (typeof google !== 'undefined' && google.script && google.script.run) ? M.stores.gas : M.stores.local;
  M.load = function () { if (M.store.async) return null; try { return M.normalize(M.store.load()); } catch (e) { return null; } };   // 동기(local) 전용
  M.loadAsync = function () { try { return Promise.resolve(M.store.load()).then(M.normalize); } catch (e) { return Promise.reject(e); } };
  M.pending = 0; M.lastSave = Promise.resolve(true); let queue = Promise.resolve();
  M.save = function () {   // local: 바로 저장(실패하면 throw) · gas: 순서대로 보내고 Promise<boolean>
    const json = JSON.stringify(M.S);
    if (!M.store.async) { M.store.save(json); M.lastSave = Promise.resolve(true); return M.lastSave; }
    M.pending++;
    M.lastSave = queue = queue.then(() => M.store.save(json)).then(() => true, e => {
      M.toast('서버에 저장하지 못했어요 — 서버에 있는 마지막 상태로 다시 불러옵니다. (' + (e.message || e) + ')', 'bad', 6000);
      return M.loadAsync().then(s => { M.S = s || M.blank(); if (M.ui.week && !M.S.weeks[M.ui.week]) M.ui.week = M.weeks().pop() || null; if (M.render) M.render(); }, () => {}).then(() => false);
    }).then(r => { M.pending--; return r; });
    return M.lastSave;
  };
  M.afterSave = fn => M.lastSave.then(ok => { if (ok) fn(); });   // 성공 문구는 저장 응답 뒤에만
  M.commit = function (msg, fn) {   // 저장이 끝난 뒤에만 성공 (ECS Campus 규칙 그대로)
    const snap = JSON.stringify(M.S);
    try { const r = fn(); M.save(); if (msg) M.afterSave(() => M.toast(msg, 'ok')); return r === undefined ? true : r; }
    catch (e) { M.S = JSON.parse(snap); M.toast(e.message || '처리하지 못했어요.', 'bad'); return false; }
  };
  M.log = (action, detail) => { M.S.log.push({ at: new Date().toISOString().slice(0, 16).replace('T', ' '), action, detail: detail || '' }); if (M.S.log.length > 500) M.S.log.splice(0, M.S.log.length - 500); };
  M.ui = { adm: 'projects', tab: 'projects', f: { team: '', kind: '', status: '', biz: '', q: '', stale: false }, week: null, chartsOpen: true, upWeek: '', role: 'admin' };   // upWeek: 업로드 대상 주차('' = 파일 날짜로 새 주차) · role: 'admin' | 'viewer'(미리보기)

  // ---------- 엑셀 → 시트 그리드 ----------
  M.readXlsx = function (buf) {
    const wb = XLSX.read(buf, { type: 'array', cellDates: true });
    const sheets = {}; wb.SheetNames.forEach(n => { if (/ERP/i.test(n)) return;   // 금액 시트는 읽지 않는다 (R11)
      sheets[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null }).map(r => r.map(x => (Object.prototype.toString.call(x) === '[object Date]') ? new Date(x.getTime() + 12 * 3600e3).toISOString().slice(0, 10) : x)); });   // 날짜 셀 → 그 날짜(시간대 무관)
    return sheets;
  };
  M.weeks = () => Object.keys(M.S.weeks).sort();
  M.cur = () => M.ui.week && M.S.weeks[M.ui.week] ? M.S.weeks[M.ui.week] : null;
  // 정제 실행 (사전 · 상태 덮어쓰기 반영) → 주차 스냅샷 저장
  // sheets: 이번에 올린 시트들. weekHint가 있고 그 주차가 이미 있으면 같은 이름 시트만 바꿔 넣고(팀별 순차 업로드) 다시 정제한다
  M.runWeek = function (sheets, weekHint, fileName, opt) {
    opt = opt || {};
    const prevW = weekHint && M.S.weeks[weekHint];
    const uploads = Object.assign({}, prevW ? prevW.uploads : {}); const at = new Date().toISOString();
    if (!opt.rerun) Object.keys(sheets).forEach(n => { uploads[n] = { at, file: fileName || '' }; });
    if (prevW) sheets = Object.assign({}, prevW.sheets, sheets);
    // v0.4.7: 직원 명단은 구글시트 [전체 리스트] 탭(인사 담당 관리)에서 읽는다 — 없으면 예비 · 가동률이 0으로 그려지므로 멈추고 알린다
    const rs = sheets['전체 리스트'] || sheets['전체리스트'];
    if (!rs || !rs.some(r => (r || []).some(c => c !== null && String(c).trim() !== ''))) throw new Error('[전체 리스트] 탭이 없어요 — 구글시트 「주간회의_FY26」의 [전체 리스트] 탭(인사 담당 관리)이 들어 있는 파일을 올려 주세요. 팀 시트만 올릴 때는 그 주차에 전체 리스트가 먼저 올라와 있어야 해요.');
    const res = M.parse.run(sheets, { week: weekHint || null, dict: M.S.dict });
    if (!res.week) throw new Error('작성일을 찾지 못했어요. 시트 첫 줄에 날짜가 있어야 해요.');
    M.adjustBench(res);
    if (!prevW && M.S.weeks[res.week]) { const old = M.S.weeks[res.week]; Object.keys(sheets).forEach(n => { if (!uploads[n]) uploads[n] = { at, file: fileName || '' }; }); Object.keys(old.uploads || {}).forEach(n => { if (!uploads[n]) uploads[n] = old.uploads[n]; }); }
    const weekAt = prevW ? prevW.at : (M.S.weeks[res.week] ? M.S.weeks[res.week].at : at);
    const prev = M.weeks().filter(w => w < res.week).pop();
    const prevNames = prev ? new Set(M.S.weeks[prev].projects.map(p => p.name)) : null;
    res.projects.forEach(p => { p.change = !prevNames ? '' : (prevNames.has(p.name) ? '변동없음' : '신규'); });
    if (prevNames) { const now = new Set(res.projects.map(p => p.name)); res.ended = M.S.weeks[prev].projects.filter(p => !now.has(p.name)).map(p => p.name); } else res.ended = [];
    M.S.weeks[res.week] = { week: res.week, at: weekAt, file: fileName || '', uploads, sheets, kpi: res.kpi, sheetInfo: res.sheetInfo, projects: res.projects, bench: res.bench, benchRemoved: res.benchRemoved || [], issues: res.issues, hints: res.hints, byTeam: res.byTeam, R_TEAMS: res.R_TEAMS, roster: res.roster, records: res.records, ended: res.ended };
    M.ui.week = res.week; return res;
  };
  // 예비 인력 수동 조정(관리자): add = 시트에 나와도 예비로(철수 확정 등) · remove = 예비에서 제외(휴가 · 교육 · 파견 확정 등)
  M.adjustBench = function (res) {
    const adj = M.S.benchAdj || {};
    res.bench = res.bench.filter(b => !(adj[b.name] && adj[b.name].mode === 'remove'));
    Object.keys(adj).forEach(n => { const a = adj[n]; if (a.mode === 'add' && res.roster[n] && !res.bench.some(b => b.name === n)) res.bench.push(Object.assign({}, res.roster[n], { reason: a.note || '운영자 추가', fresh: true, manual: true })); });
    res.bench.forEach(b => { if (adj[b.name] && adj[b.name].mode === 'add') { b.manual = true; b.reason = adj[b.name].note || '운영자 추가'; } });
    res.benchRemoved = Object.keys(adj).filter(n => adj[n].mode === 'remove').map(n => Object.assign({ name: n }, res.roster[n] || {}, { note: adj[n].note || '' }));
    res.kpi.bench = res.bench.filter(b => b.reason !== '철수 예정(투입 중)').length; res.kpi.benchFresh = res.bench.filter(b => b.fresh && b.reason !== '철수 예정(투입 중)').length;
  };
  M.rerunAll = function () { M.weeks().forEach(w => M.rerun(w)); };
  M.rerun = function (week) { const w = M.S.weeks[week]; if (!w) return; M.runWeek({}, week, w.file, { rerun: true }); };
  M.delSheet = function (week, name) { const w = M.S.weeks[week]; if (!w || !w.sheets[name]) return; delete w.sheets[name]; if (w.uploads) delete w.uploads[name]; M.runWeek({}, week, w.file, { rerun: true }); };
  M.teamSheetsOf = sheets => Object.keys(sheets).filter(n => /^R\d+$/.test(n));
  M.b64buf = b64 => { const bin = atob(b64); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); return buf.buffer; };
  M.statusOf = p => (M.S.overrides[p.name] && M.S.overrides[p.name].status) || p.status;

  // ---------- 엑셀 양식 · 일괄 업로드 (관리자 공통) ----------
  M.TPL = {
    dict: { name: '표준명 사전', head: ['별칭(고객사|제목)', '표준명', '사업영역', '구분'], rows: () => Object.keys(M.S.dict).map(k => [k, M.S.dict[k].name, M.S.dict[k].biz || '', M.S.dict[k].kind || '']), sample: [['[고객사001]|IPCC 고도화', '[고객사001] IPCC 고도화', 'IPCC/CTI', '프로젝트']] },
    overrides: { name: '상태 덮어쓰기', head: ['프로젝트 표준명', '상태(지원필요/주의/정상/완료)', '메모'], rows: () => Object.keys(M.S.overrides).map(k => [k, M.S.overrides[k].status, M.S.overrides[k].note || '']), sample: [['[고객사001] IPCC 고도화', '주의', '']] },
    bench: { name: '예비 인력 조정', head: ['이름', '처리(추가/제외)', '사유'], rows: () => Object.keys(M.S.benchAdj).map(k => [k, M.S.benchAdj[k].mode === 'add' ? '추가' : '제외', M.S.benchAdj[k].note || '']), sample: [['[인력01]', '추가', '11/20 철수 확정'], ['[인력02]', '제외', '12월까지 교육']] },
    users: { name: '권한', head: ['구글 계정(메일)', '이름 · 직책', '역할(관리자/열람(전체)/열람(자기 팀))'], rows: () => M.S.settings.users.map(u => [u.email, u.name, u.role]), sample: [['leader-r4@회사도메인', 'R4 팀장', '열람(전체)']] },
    weekly: { name: '팀 주간회의 양식', head: null }
  };
  M.templateSheets = function (kind) {
    if (kind === 'weekly') { const d = new Date(); const ymd = d.toISOString().slice(0, 10).replace(/-/g, '.'); return [
      { name: '전체 리스트', rows: [['성  명', '직무', '부서'], ['[인력01]', 'Project Manager', 'R2'], ['[인력02]', 'Field Engineer', 'R32']] },
      { name: 'R0', rows: [['주간회의 (R0)'], [ymd], ['구분', '', '전주 진행사항', '금주 예정 사항'], ['프로젝트', '', '1. [고객사001] IPCC 고도화 - 개발 완료 (PM:[인력01])', '1. [고객사001] IPCC 고도화 - 통합 테스트 (PM:[인력01])'], ['유지보수', '', '', ''], ['영업/PS', '', '', ''], ['이슈사항', '', '', '']] }]; }
    const t = M.TPL[kind]; const cur = t.rows(); return [{ name: t.name, rows: [t.head].concat(cur.length ? cur : t.sample) }];
  };
  M.bulkApply = function (kind, rows) {   // rows: 머리글 제외 2차원 배열. 돌려주는 값: 반영 건수
    const c = x => String(x === null || x === undefined ? '' : x).trim(); let n = 0;
    rows.filter(r => r && c(r[0])).forEach(r => {
      if (kind === 'dict') { if (c(r[0]).indexOf('|') < 0 || !c(r[1])) return; M.S.dict[c(r[0])] = { name: c(r[1]), biz: c(r[2]) || undefined, kind: c(r[3]) || undefined }; n++; }
      else if (kind === 'overrides') { if (['지원필요', '주의', '정상', '완료'].indexOf(c(r[1])) < 0) return; M.S.overrides[c(r[0])] = { status: c(r[1]), note: c(r[2]) }; n++; }
      else if (kind === 'bench') { const m = /추가|add/i.test(c(r[1])) ? 'add' : /제외|remove|빼/i.test(c(r[1])) ? 'remove' : null; if (!m) return; M.S.benchAdj[c(r[0])] = { mode: m, note: c(r[2]) }; n++; }
      else if (kind === 'users') { if (c(r[0]).indexOf('@') < 0) return; const role = M.ROLES.indexOf(c(r[2])) >= 0 ? c(r[2]) : '열람(전체)'; const u = M.S.settings.users.find(x => x.email === c(r[0])); if (u) { u.name = c(r[1]) || u.name; u.role = role; } else M.S.settings.users.push({ email: c(r[0]), name: c(r[1]), role }); n++; }
    });
    if (kind === 'dict' || kind === 'bench') M.rerunAll();
    return n;
  };

  // ---------- 토스트 · 모달 ----------
  M.toast = function (msg, kind, ms) { let w = document.querySelector('.tst-w'); if (!w) { w = document.createElement('div'); w.className = 'tst-w'; document.body.appendChild(w); }
    const t = document.createElement('div'); t.className = 'tst ' + (kind || ''); t.textContent = msg; w.appendChild(t); setTimeout(() => t.remove(), ms || 2600); };
  M.modal = function (o) { M.closeModal(); const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'ov';
    ov.innerHTML = `<div class="mo" role="dialog" aria-modal="true"><div class="mo-hd"><h3>${o.title}</h3><span class="sp"></span><button class="btn btn-sm btn-white" data-mo="x">닫기 ×</button></div><div class="mo-bd">${o.body}</div>${o.ok ? `<div class="mo-ft"><button class="btn btn-ghost" data-mo="x">취소</button><button class="btn btn-primary" data-mo="ok">${o.ok}</button></div>` : ''}</div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', ev => { const b = ev.target.closest('[data-mo]'); if (!b && ev.target === ov) return M.closeModal(); if (!b) return; if (b.dataset.mo === 'x') return M.closeModal(); if (o.onOk && o.onOk(ov) === false) return; M.closeModal(); M.render(); });
    return ov; };
  M.closeModal = () => { const o = document.getElementById('ov'); if (o) o.remove(); };
  M.download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
})(MAP);
