/* app_ui.js — 화면 (PRD 7장 FR-D · 8장 FR-A). 한 장: 상단 바 · KPI 4 · 차트 2 · 필터 · 탭(프로젝트 · 예비 인력 · 파견 추천(2차) · 운영자) · 모달 */
var MAP = (typeof MAP !== 'undefined') ? MAP : {};
(function (M) {
  'use strict';
  const h = M.h;
  const STB = { 지원필요: 'b-danger', 주의: 'b-warn', 정상: 'b-ok', 완료: 'b-info' };
  const BIZ_COLORS = { 'AICC/AI': 'var(--c2)', 'IPCC/CTI': 'var(--c1)', 'DW/Cloud': 'var(--c3)', 'SW개발': 'var(--c4)', 'ETaaS': 'var(--c5)', '미분류': 'var(--c6)' };
  const KIND_COLORS = { '프로젝트': 'var(--c1)', '영업/PS': 'var(--c2)', '유지보수': 'var(--c3)', '솔루션': 'var(--c4)', '인수인계': 'var(--c5)', 'PMO': 'var(--c2)', '개발': 'var(--c4)', '이슈': 'var(--c5)', '기타': 'var(--c6)' };
  const dtxt = d => d ? d.replace(/-/g, '.') : '없음';
  // 아이콘 — 이모지 대신 인라인 SVG (FR-D09)
  const ICON = {
    shield: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z"/></svg>',
    sync: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/></svg>',
    folder: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h6l2 2h10v11H3z"/></svg>',
    users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c3 0 5 2 5 5"/></svg>',
    bench: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/><path d="M19 4l3 3-3 3"/></svg>',
    clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    list: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    person: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/></svg>',
    send: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 12l18-9-6 18-3-7z"/></svg>',
    gear: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c3 0 5 2 5 5"/></svg>',
    plane: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12l18-9-6 18-3-7z"/></svg>',
    cog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',
    cal: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    up: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    down: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 5v14M5 12l7 7 7-7"/></svg>',
    upload: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 20h16"/></svg>'
  };


  M.render = function () {
    const root = document.getElementById('app'); const W = M.cur();
    root.innerHTML = `<div class="shell">${sidebar(W)}<div class="main">${top(W)}<div class="wrap">${W ? body(W) : welcome()}<div class="ft">ECS 인력 가동 맵 ${h(M.VER)} · 프로토타입(브라우저 저장) · 금액 · 단가는 표시하지 않습니다</div></div></div></div>`;
  };
  function sidebar(W) {
    const on = id => M.ui.tab === id && W ? 'on' : '';
    return `<aside class="sb"><div class="sb-logo"><img src="${M.LOGO || ''}" alt="ECS"><small>인력 가동 맵</small></div>
      <div class="sb-sec">대시보드</div>
      <a class="sb-i ${on('projects')}" data-act="tab" data-id="projects">${ICON.grid}<span class="t">전사 프로젝트 현황</span></a>
      <a class="sb-i ${on('bench')}" data-act="tab" data-id="bench">${ICON.people}<span class="t">예비 인력 (Bench)</span></a>
      <a class="sb-i off" title="2차 — 스킬 데이터 정리 후">${ICON.plane}<span class="t">인력 파견 추천</span><span class="b">2차</span></a>
      <div class="sb-sec">관리</div>
      <a class="sb-i ${on('admin')}" data-act="tab" data-id="admin">${ICON.cog}<span class="t">운영자</span>${W && W.issues.length ? `<span class="b b-danger">${W.issues.length}</span>` : ''}</a>
      <div class="sb-card"><b>매주 수요일 10:00 마감</b><p>팀장 주간회의 시트가 10:30에 자동 정제됩니다. 프로토타입에서는 [주간 동기화]로 엑셀을 올려 주세요.</p></div>
      <div class="sb-ft">ECS 인력 가동 맵 ${h(M.VER)}<br>보안 필터링 · 금액/단가 차단</div></aside>`;
  }
  function top(W) {
    const weeks = M.weeks();
    return `<header class="top"><div><h1>전사 프로젝트 & 인력 가동 대시보드</h1><div class="sub">Security Filtered View · Weekly Sync</div></div><span class="sp"></span>
      <span class="pill hdonly">${ICON.shield} 보안 필터링 적용 (금액/단가 차단)</span>
      ${weeks.length ? `<span class="pill" style="padding:0 0 0 12px;gap:2px">${ICON.cal}<select class="inp" data-act="week" aria-label="주차" style="border:0;height:34px">${weeks.map(w => `<option value="${w}" ${W && W.week === w ? 'selected' : ''}>${dtxt(w)} 주차</option>`).join('')}</select></span>` : ''}
      <button class="btn btn-primary" data-act="sync">${ICON.upload} 주간 동기화</button></header>`;
  }
  function welcome() {
    return `<div class="card"><div class="card-bd"><h2 style="font-size:20px;margin-bottom:6px">주간회의 시트를 올리면 대시보드가 그려집니다</h2><p style="color:var(--tx2);margin:0 0 14px">구글시트 「주간회의_FY26」를 엑셀(.xlsx)로 내려받아 올려 주세요. 전체 리스트 탭과 팀 탭(R1 ~ R7)을 읽습니다. 금액(ERP) 탭은 읽지 않아요. 실제 운영에서는 이 단계가 매주 수요일 10:30에 자동으로 돌아갑니다.</p>
      <div class="drop" data-act="dropzone"><b>여기에 엑셀을 끌어다 놓거나</b> <button class="btn" data-act="sync">파일 선택</button>${M.DEMO ? ' <button class="btn" data-act="demo">데모 데이터(익명화 주간회의)로 보기</button>' : ''}</div></div></div>`;
  }
  function body(W) {
    const k = W.kpi, f = M.ui.f;
    const prev = M.weeks().filter(w => w < W.week).pop(); const pk = prev ? M.S.weeks[prev].kpi : null;
    const live = W.projects.filter(p => M.statusOf(p) !== '완료').length;
    const delta = pk ? live - pk.projects : null;
    const TITLE = { projects: '전사 프로젝트 현황', bench: '예비 인력 (Bench) 목록', admin: '운영자' };
    const hello = `<div class="hello"><div><h2>${TITLE[M.ui.tab] || TITLE.projects}</h2><p>${dtxt(W.week)} 주차 기준 · 팀장 주간회의 시트 ${W.R_TEAMS.length}개에서 자동 정제 · 항목 ${W.records.length}건</p></div><span class="sp"></span><button class="btn btn-sm btn-ghost" data-act="charts">${M.ui.chartsOpen ? '차트 접기' : '차트 열기'}</button></div>`;
    const kpis = `<div class="kpis">
      ${kpi('진행 중 프로젝트', live, '건', delta === null ? '<b>첫 주차</b>' : `<b>${delta >= 0 ? ICON.up : ICON.down} ${Math.abs(delta)}건</b> 전주 대비`, 'projects', ICON.folder, 'k1 ' + (delta === null ? 'gray' : ''))}
      ${kpi('투입 인력', k.assigned, '명', `<b>${k.rate}%</b> R계열 가동률`, 'projects', ICON.users, 'k2')}
      ${kpi('예비 인력 (Bench)', k.benchFresh, '명', `<b>철수 예정 ${k.leaving}명</b> · 미갱신 팀 포함 ${k.bench}명`, 'bench', ICON.bench, 'k3 ' + (k.benchFresh ? 'warn' : ''))}
      ${kpi('미갱신 시트', k.stale.length, '개', k.stale.length ? `<b>${k.stale.join(' · ')}</b>` : '<b>모두 이번 주</b>', 'admin', ICON.clock, 'k4 ' + (k.stale.length ? 'warn' : ''))}</div>`;
    const charts = M.ui.chartsOpen ? `<div class="charts"><div class="card"><div class="card-hd"><h3>팀별 가동률 (%)</h3><span class="sp"></span><span class="note">회색 = 미갱신 시트 · 빗금 = 이름 없는 양식(판정불가)</span></div><div class="card-bd">${bars(W)}</div></div>
      <div class="card"><div class="card-hd"><h3>구분별 비중</h3></div><div class="card-bd">${donut(k.kinds, KIND_COLORS)}</div></div></div>` : '';
    const tabs = '';
    const filters = M.ui.tab === 'admin' ? '' : `<div class="card"><div class="card-bd filters">
      <label>팀</label><select class="inp sm" data-act="f" data-k="team"><option value="">전체 팀 (R1 ~ R7)</option>${W.R_TEAMS.map(t => `<option ${f.team === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <label>구분</label><select class="inp sm" data-act="f" data-k="kind"><option value="">전체</option>${M.parse.KINDS.map(x => `<option ${f.kind === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      <label>상태</label><select class="inp sm" data-act="f" data-k="status"><option value="">전체</option>${['지원필요', '주의', '정상', '완료'].map(x => `<option ${f.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      <label>사업영역</label><select class="inp sm" data-act="f" data-k="biz"><option value="">전체</option>${Object.keys(BIZ_COLORS).map(x => `<option ${f.biz === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      <input class="inp sm search" placeholder="프로젝트명, 고객사, 직원 이름으로 검색…" data-act="q" value="${h(f.q)}">
      <label><input type="checkbox" data-act="f" data-k="stale" ${f.stale ? 'checked' : ''}> 미갱신 시트 포함</label><button class="btn btn-sm btn-ghost" data-act="freset">필터 초기화</button></div></div>`;
    return hello + kpis + charts + tabs + filters + ({ projects: projectsTab, bench: benchTab, admin: adminTab }[M.ui.tab] || projectsTab)(W);
  }
  const kpi = (lb, v, unit, ds, go, ic, cls) => { const c = (cls || '').split(' '); return `<div class="kpi ${c[0]}" data-act="tab" data-id="${go}"><div class="kh"><span class="ic">${ic}</span><span class="lb">${lb}</span></div><div class="v">${v}<small>${unit}</small></div><div class="ds ${c[1] || ''}">${ds}</div></div>`; };
  function bars(W) {
    return `<div class="chart"><div class="yax"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div><div class="bars">${W.R_TEAMS.map(t => { const v = W.byTeam[t]; const pct = v.rate === null ? 60 : v.rate; return `<div class="bar ${v.fresh ? '' : 'stale'} ${v.noName ? 'nn' : ''}" title="${t} 투입 ${v.assigned}/${v.members}명${v.fresh ? '' : ' · 미갱신'}${v.noName ? ' · 판정불가' : ''}"><span class="tag">${v.rate === null ? '—' : v.rate + '%'}</span><div class="trk"><i style="height:${Math.max(6, pct)}%"></i></div><small>${t}</small></div>`; }).join('')}</div></div>`;
  }
  function donut(counts, colors) {
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]); const total = entries.reduce((s, e) => s + e[1], 0) || 1;
    let acc = 0; const segs = entries.map(([k, v]) => { const a0 = acc / total * 360; acc += v; const a1 = acc / total * 360; return arc(a0, a1, colors[k] || 'var(--c6)'); }).join('');
    return `<div class="donut"><svg viewBox="0 0 100 100">${segs}<circle cx="50" cy="50" r="33" fill="var(--card)"/><text x="50" y="48" text-anchor="middle" font-size="14" font-weight="800" fill="var(--navy)" font-family="Paperlogy,Pretendard,sans-serif">${total}</text><text x="50" y="60" text-anchor="middle" font-size="7" fill="var(--tx3)">항목</text></svg>
      <div class="legend">${entries.map(([k, v]) => `<span><i style="background:${colors[k] || 'var(--c6)'}"></i>${h(k)}<b>${v}</b><small>${Math.round(v / total * 100)}%</small></span>`).join('')}</div></div>`;
  }
  function arc(a0, a1, color) { if (a1 - a0 >= 359.9) a1 = a0 + 359.9; const r = 46, c = 50; const p = a => [c + r * Math.cos((a - 90) * Math.PI / 180), c + r * Math.sin((a - 90) * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `<path d="M${c},${c} L${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0},1 ${x1.toFixed(2)},${y1.toFixed(2)} Z" fill="${color}" stroke="var(--card)" stroke-width="2.5"/>`; }

  // ---------- 탭① 프로젝트 ----------
  function visibleProjects(W) {
    const f = M.ui.f, q = f.q.trim().toLowerCase();
    return W.projects.filter(p => (f.stale || p.teams.some(t => W.sheetInfo[t] && W.sheetInfo[t].fresh)) && (!f.team || p.teams.indexOf(f.team) >= 0) && (!f.kind || p.kind === f.kind) && (!f.status || M.statusOf(p) === f.status) && (!f.biz || p.biz === f.biz)
      && (!q || (p.name + ' ' + (p.customer || '') + ' ' + p.people.join(' ') + ' ' + p.summary).toLowerCase().indexOf(q) >= 0))
      .sort((a, b) => ({ 지원필요: 0, 주의: 1, 정상: 2, 완료: 3 }[M.statusOf(a)] - { 지원필요: 0, 주의: 1, 정상: 2, 완료: 3 }[M.statusOf(b)]) || a.name.localeCompare(b.name));
  }
  function projectsTab(W) {
    const list = visibleProjects(W);
    return `<div class="card"><div class="card-hd"><h3>진행 중 프로젝트 목록</h3><span class="b b-brand">${list.length}개 표시</span><span class="sp"></span><span class="note">* 항목을 클릭하면 팀별 원문과 투입 인원, 주차 이력을 볼 수 있습니다.</span></div>
      <div class="tw"><table class="dt"><thead><tr><th>No</th><th>고객사 / 프로젝트명</th><th>구분</th><th>담당팀</th><th>투입 인력 명단</th><th>금주 진행 상황 요약</th><th>상태</th><th>변동</th></tr></thead>
      ${list.length ? list.map((p, i) => `<tr class="row" data-act="open" data-id="${h(p.name)}"><td class="num">${i + 1}</td><td><b>${h(p.name)}</b>${p.matched ? '' : ' <span class="b" title="표준명 사전에 없음 — 임시 이름">임시</span>'}<br><span class="b">${h(p.biz)}</span></td><td>${h(p.kind)}</td><td class="nw">${p.teams.map(t => `<span class="team ${W.sheetInfo[t] && !W.sheetInfo[t].fresh ? 'stale' : ''}">${t}</span>`).join('')}</td>
        <td>${chips(W, p.people)}</td><td class="sum">${h(p.summary)}</td><td class="nw"><span class="b dot ${STB[M.statusOf(p)]}">${M.statusOf(p)}</span></td><td class="nw">${p.change ? `<span class="b ${p.change === '신규' ? 'b-brand' : ''}">${p.change}</span>` : ''}</td></tr>`).join('') : `<tr><td colspan="8" class="empty">조건에 맞는 프로젝트가 없어요.</td></tr>`}</table></div>
      ${W.ended && W.ended.length ? `<div class="card-bd note">전주에 있었으나 이번 주 사라진 프로젝트 ${W.ended.length}개: ${W.ended.map(h).join(' · ')}</div>` : ''}</div>`;
  }
  const chips = (W, people) => people.map(p => { const r = W.roster[p]; return r ? `<span class="chip">${h(p)}<small>${h(r.team)} · ${h(r.job)}</small></span>` : `<span class="chip x" title="전체리스트에 없음">${h(p)}</span>`; }).join('') || '<span class="note">이름 없음</span>';
  M.openProject = function (name) {
    const W = M.cur(); const p = W.projects.find(x => x.name === name); if (!p) return;
    const hist = M.weeks().map(w => { const q = M.S.weeks[w].projects.find(x => x.name === name); return q ? `<tr><td class="nw">${dtxt(w)}</td><td>${h(q.summary)}</td><td><span class="b dot ${STB[q.status]}">${q.status}</span></td></tr>` : ''; }).join('');
    M.modal({ title: `[${p.teams.join(' · ')}] ${h(p.name)}`, body: `<div class="kv"><div>사업 영역</div><div>${h(p.biz)} · ${h(p.kind)}</div><div>투입 인력 명단</div><div>${chips(W, p.people)}</div><div>상태</div><div><select class="inp sm" data-act="ovStatus" data-id="${h(p.name)}">${['지원필요', '주의', '정상', '완료'].map(s => `<option ${M.statusOf(p) === s ? 'selected' : ''}>${s}</option>`).join('')}</select> <span class="note">키워드 판정값: ${p.status} — 바꾸면 그 값이 우선(R5)</span></div></div>
      <h4 style="margin:14px 0 6px">팀별 금주 상세 진행 업무 (원문)</h4>${p.entries.map(e => `<div class="orig"><b>${h(e.sheet)}</b> · ${h(e.kindRaw || e.kind)}\n${h(e.text.replace(/ \/ /g, '\n'))}</div>`).join('')}
      ${hist ? `<h4 style="margin:10px 0 6px">주차 이력</h4><table class="dt"><tr><th>주차</th><th>요약</th><th>상태</th></tr>${hist}</table>` : ''}
      <p class="note" style="margin-top:12px">* 본 데이터는 매주 팀장 주간회의의 구글 시트 데이터에서 자동 정규화되어 업데이트됩니다.</p>` });
  };

  // ---------- 탭② 예비 인력 ----------
  function benchTab(W) {
    const f = M.ui.f, q = f.q.trim().toLowerCase();
    const list = W.bench.filter(b => (f.stale || b.fresh) && (!f.team || b.team === f.team) && (!q || (b.name + b.team + b.job).toLowerCase().indexOf(q) >= 0));
    const groups = {}; list.forEach(b => (groups[b.job] = groups[b.job] || []).push(b));
    const unknown = W.issues.filter(i => i.type === '이름 미확인');
    return `<div class="al"><span class="ai">${ICON.bench}</span><div><b>예비 인력 (Bench Pool) 현황 — ${list.length}명 표시</b><br>전체리스트의 R계열 직원 중 이번 주 어느 팀 시트에도 이름이 나오지 않은 사람입니다(관리자 제외). 이름 없는 양식(R5)과 미갱신 시트 팀은 기본으로 빠져 있어요.</div></div>
      ${Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length).map(j => `<div class="grp">${h(j)} <span class="b">${groups[j].length}</span></div><div class="bench">${groups[j].map(b => `<div class="bc ${b.fresh ? '' : 'stale'}"><div style="display:flex;align-items:center;gap:10px"><span class="av">${h(b.name.replace(/[\[\]인력]/g, '').slice(-3) || b.name.slice(0, 2))}</span><div style="min-width:0"><div class="nm">${h(b.name)}</div><div class="tm">${h(b.team)} · ${h(b.job)}</div></div><span class="sp"></span><span class="b dot ${b.reason.indexOf('철수') >= 0 ? 'b-warn' : 'b-ok'}">${b.reason.indexOf('철수') >= 0 ? '철수 예정' : '즉시 투입 가능'}</span></div><div class="why">${b.fresh ? '이번 주 시트에 이름 없음' : '팀 시트 미갱신 — 확인 필요'}</div></div>`).join('')}</div>`).join('') || '<div class="card"><div class="empty">조건에 맞는 예비 인력이 없어요.</div></div>'}
      ${unknown.length ? `<div class="card"><div class="card-hd"><h3>미확인 이름 (운영자 확인)</h3></div><div class="card-bd">${unknown.map(i => `<span class="chip x">${h(i.text)}</span>`).join('')} <span class="note">— 전체리스트에 없는 표기(익명화 누락 · 협력사 · 퇴사자). 가용 계산에서 제외됩니다.</span></div></div>` : ''}`;
  }

  // ---------- 운영자 ----------
  function adminTab(W) {
    const dictN = Object.keys(M.S.dict).length;
    return `<div class="grid2">
      <div class="card"><div class="card-hd"><h3>시트 인식 · 갱신 상태</h3><span class="note">기준 주차 ${dtxt(W.week)} · 파일 ${h(W.file || '')}</span></div><div class="tw"><table class="dt"><tr><th>시트</th><th>유형</th><th>작성일</th><th>갱신</th><th>항목</th></tr>
        ${Object.keys(W.sheetInfo).map(n => { const i = W.sheetInfo[n]; return `<tr><td><b>${n}</b></td><td>${i.type}</td><td class="nw">${dtxt(i.date)}</td><td>${i.fresh ? '<span class="b b-ok">이번 주</span>' : '<span class="b b-warn">미갱신</span>'}</td><td class="num">${W.records.filter(r => r.sheet === n).length}</td></tr>`; }).join('')}</table></div>
        <div class="card-bd note">유형 A 구분×전주/금주 · B 사람 행 · C PM 운용 요약 · D 솔루션 매트릭스(이름 없음) · E 담당자 열</div></div>
      <div class="card"><div class="card-hd"><h3>매핑 오류</h3><span class="b ${W.issues.length ? 'b-danger' : 'b-ok'}">${W.issues.length}건</span></div><div class="tw"><table class="dt"><tr><th>시트</th><th>유형</th><th>내용</th></tr>${W.issues.length ? W.issues.map(i => `<tr><td>${h(i.sheet)}</td><td>${h(i.type)}</td><td>${h(i.text)}</td></tr>`).join('') : '<tr><td colspan="3" class="empty">오류가 없어요.</td></tr>'}</table></div>
        <div class="card-bd note">이름 미확인 → 전체리스트에 추가하거나 익명화를 맞춰 주세요. 작성일 없음 → 시트 첫 줄에 날짜를 적어 주세요(운영에서는 수정 시각으로 대체).</div></div></div>
      <div class="card"><div class="card-hd"><h3>프로젝트 표준명 사전</h3><span class="b b-brand">등록 ${dictN}</span><span class="b ${W.hints.length ? 'b-warn' : 'b-ok'}">등록 후보 ${W.hints.length}</span><span class="sp"></span>
        <button class="btn btn-sm" data-act="dictAll" ${W.hints.length ? '' : 'disabled'}>후보 전부 임시 이름으로 등록</button><button class="btn btn-sm" data-act="dictXlsx">사전 엑셀 내려받기</button></div>
        <div class="card-bd note" style="padding-bottom:0">같은 프로젝트를 팀마다 다르게 적어도 하나로 묶으려면 표준명을 정해 주세요. 한 번 등록하면 다음 주부터 자동 적용됩니다(R3). 표준명이 같으면 담당팀이 합쳐집니다. 등록 후 [다시 정제]를 누르세요.</div>
        <div class="tw" style="max-height:380px"><table class="dt dict"><tr><th>고객사</th><th>시트에 적힌 제목</th><th>등장 팀</th><th>표준명 (수정 가능)</th><th>사업영역</th><th></th></tr>
        ${W.hints.map((x, i) => `<tr><td class="nw">${h(x.customer)}</td><td>${h(x.title)}</td><td class="nw">${x.sheets.map(s => `<span class="team">${s}</span>`).join('')}</td><td><input class="inp sm" id="dn${i}" value="${h(x.name)}"></td><td><select class="inp sm" id="db${i}">${Object.keys(BIZ_COLORS).map(b => `<option ${x.biz === b ? 'selected' : ''}>${b}</option>`).join('')}</select></td><td><button class="btn btn-xs" data-act="dictAdd" data-key="${h(x.key)}" data-i="${i}">등록</button></td></tr>`).join('')}
        ${Object.keys(M.S.dict).map(k => { const d = M.S.dict[k]; return `<tr style="background:var(--muted-2)"><td class="nw">${h(k.split('|')[0])}</td><td>${h(k.split('|')[1])}</td><td></td><td><b>${h(d.name)}</b></td><td>${h(d.biz || '')}</td><td><button class="btn btn-xs btn-ghost" data-act="dictDel" data-key="${h(k)}">삭제</button></td></tr>`; }).join('')}</table></div>
        <div class="card-bd"><button class="btn btn-primary" data-act="rerun">다시 정제 (사전 반영)</button> <span class="note">이번 주차 스냅샷을 현재 사전으로 다시 계산합니다.</span></div></div>
      <div class="card"><div class="card-hd"><h3>주차 스냅샷 · 데이터</h3></div><div class="card-bd" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        ${M.weeks().map(w => `<span class="chip ${w === W.week ? '' : 't'}">${dtxt(w)} <small>${M.S.weeks[w].records.length}항목</small> <button class="btn btn-xs btn-ghost" data-act="delWeek" data-id="${w}" title="이 주차 삭제">×</button></span>`).join('')}
        <span class="sp"></span><button class="btn btn-sm" data-act="exportXlsx">보고용 시트 양식으로 내보내기 (엑셀)</button><button class="btn btn-sm btn-danger" data-act="resetAll">전체 초기화</button></div>
        <div class="card-bd note">실제 운영에서는 이 스냅샷이 강현주 차장 계정의 보고용 시트 7개 탭에 쌓입니다. 내보내기는 그 탭 구조(프로젝트 · 투입 · 예비 · 이력 · 사전 · 오류 · 설정)와 같습니다.</div></div>`;
  }
})(MAP);
