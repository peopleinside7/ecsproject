/* app_core.js — 상태 · 저장(localStorage) · 엑셀 읽기 · 정제 실행 · 토스트/모달. 프로토타입은 브라우저 저장, 실제 운영은 보고용 시트(Apps Script). */
var MAP = (typeof MAP !== 'undefined') ? MAP : {};
(function (M) {
  'use strict';
  const KEY = 'ecs_map_v1';
  const h = M.h = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  M.blank = () => ({ v: 1, weeks: {}, dict: {}, overrides: {}, settings: { leaderScope: 'all', excludeDepts: ['A', 'B', 'F', 'P'], deadline: '수요일 10:00' }, log: [] });
  M.load = function () { try { const r = localStorage.getItem(KEY); if (!r) return null; const s = JSON.parse(r); const b = M.blank(); Object.keys(b).forEach(k => { if (s[k] === undefined) s[k] = b[k]; }); return s; } catch (e) { return null; } };
  M.save = function () { localStorage.setItem(KEY, JSON.stringify(M.S)); };
  M.commit = function (msg, fn) {   // 저장이 끝난 뒤에만 성공 (ECS Campus 규칙 그대로)
    const snap = JSON.stringify(M.S);
    try { const r = fn(); M.save(); if (msg) M.toast(msg, 'ok'); return r === undefined ? true : r; }
    catch (e) { M.S = JSON.parse(snap); M.toast(e.message || '처리하지 못했어요.', 'bad'); return false; }
  };
  M.log = (action, detail) => { M.S.log.push({ at: new Date().toISOString().slice(0, 16).replace('T', ' '), action, detail: detail || '' }); if (M.S.log.length > 500) M.S.log.splice(0, M.S.log.length - 500); };
  M.ui = { tab: 'projects', f: { team: '', kind: '', status: '', biz: '', q: '', stale: false }, week: null, chartsOpen: true };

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
  M.runWeek = function (sheets, weekHint, fileName) {
    const res = M.parse.run(sheets, { week: weekHint || null, dict: M.S.dict });
    if (!res.week) throw new Error('작성일을 찾지 못했어요. 시트 첫 줄에 날짜가 있어야 해요.');
    const prev = M.weeks().filter(w => w < res.week).pop();
    const prevNames = prev ? new Set(M.S.weeks[prev].projects.map(p => p.name)) : null;
    res.projects.forEach(p => { p.change = !prevNames ? '' : (prevNames.has(p.name) ? '변동없음' : '신규'); });
    if (prevNames) { const now = new Set(res.projects.map(p => p.name)); res.ended = M.S.weeks[prev].projects.filter(p => !now.has(p.name)).map(p => p.name); } else res.ended = [];
    M.S.weeks[res.week] = { week: res.week, at: new Date().toISOString(), file: fileName || '', sheets, kpi: res.kpi, sheetInfo: res.sheetInfo, projects: res.projects, bench: res.bench, issues: res.issues, hints: res.hints, byTeam: res.byTeam, R_TEAMS: res.R_TEAMS, roster: res.roster, records: res.records, ended: res.ended };
    M.ui.week = res.week; return res;
  };
  M.rerun = function (week) { const w = M.S.weeks[week]; if (!w) return; M.runWeek(w.sheets, week, w.file); };
  M.statusOf = p => (M.S.overrides[p.name] && M.S.overrides[p.name].status) || p.status;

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
