/* parse.js — 주간회의 시트 → 정형 레코드 (PRD 5장 정제 규칙). 순수 함수.
   같은 파일을 ① 로컬 프로토타입(브라우저, SheetJS로 읽은 시트) ② Apps Script(SpreadsheetApp) ③ node 검사에서 쓴다.
   입력: sheets = { 시트명: [[셀,셀,…], …] }  (값은 문자열·숫자·Date·null)
   출력: { week, roster, sheetInfo, records, assignments, bench, issues, projects, byTeam, kpi } */
var MAP = (typeof MAP !== 'undefined') ? MAP : {};
(function (M) {
  'use strict';
  const P = M.parse = {};

  // ---------- 사전 (설정 탭에서 덮어쓸 수 있음) ----------
  P.KIND_MAP = { '프로젝트': '프로젝트', '프로젝트 지원': '프로젝트', '프로젝트 인수인계': '인수인계', 'DX 프로젝트': '프로젝트', 'CI 프로젝트': '프로젝트', 'AICC/SI사업': '프로젝트', 'CCaaS / VoicePOP': '프로젝트', 'CCaaS/ 프로젝트 지원': '프로젝트',
    '유지보수': '유지보수', '운영/유지보수': '유지보수', '영업/PS': '영업/PS', '영업지원': '영업/PS', '영업': '영업/PS', '영업활동': '영업/PS', 'PS': '영업/PS', 'IPCC PS': '영업/PS', 'CCaaS PS': '영업/PS', 'CS PS': '영업/PS',
    'IVR 개발': '개발', '연구개발': '개발', '솔루션': '솔루션', '솔루션 관리': '솔루션', '이슈사항': '이슈', '고객사 이슈': '이슈', '기타': '기타', 'PMO': 'PMO' };
  P.KINDS = ['프로젝트', '인수인계', '유지보수', '영업/PS', '개발', '솔루션', '이슈', 'PMO', '기타'];
  P.STATUS = [['지원필요', /지원\s*요청|인력\s*부족|지원\s*필요|긴급/], ['주의', /이슈|지연|장애|오류|보완|연기|불가|누락|미비|결함|재협의/], ['완료', /완료|오픈(?!\s*모니터링)|종료/]];
  P.BIZ = [['AICC/AI', /AICC|콜봇|챗봇|음성봇|\bAI\b|LLM|NLP|VUI|생성형|ESP/], ['IPCC/CTI', /IPCC|CTI|콜센터|상담|IVR|ARS|녹취|PDS|CCaaS|Genesys|Avaya|Cisco|브라이트|Bright/],
    ['DW/Cloud', /Webex|ZOOM|Zoom|화상|회의실|IPT|Teams|코덱|영상|EVM|네트워크/], ['ETaaS', /ETaaS|Alvaria|NiCE|NICE/], ['SW개발', /개발|API|Portal|포털|SW|리팩토링|통계/]];
  P.MONEY = /(\d[\d,.]*\s*(억|만\s*원|원|M\/M)|단가|견적\s*금액|계약\s*금액)/g;
  const PERSON = /\[인력\d+\]/g, CUST = /\[고객사\d+\]/g;
  const NAME_LIKE = /[가-힣][ㅇㅁㅅㅈ]{2}|[가-힣]{2,4}(?=\s*외\s*\d+\s*명)|(?<=PM[: ])\s*[가-힣]{3}|[가-힣]{3}(?=\s*(부장|차장|과장|대리|사원)\b)/g;
  const NOT_NAME = new Set(['담당영업', '협력사', '선투입']);

  const clean = s => String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim();
  const isDate = x => Object.prototype.toString.call(x) === '[object Date]' && !isNaN(x);   // vm · iframe 등 다른 realm의 Date도 인식
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  P.kindOf = function (label) {
    const k = clean(label);
    for (const key in P.KIND_MAP) if (clean(key) === k) return P.KIND_MAP[key];
    for (const key in P.KIND_MAP) if (k && k.indexOf(key) >= 0) return P.KIND_MAP[key];
    return k ? k : '기타';
  };
  P.splitItems = function (text) {
    const items = [];
    String(text || '').split('\n').forEach(raw => {
      const line = raw.replace(/\s+$/, ''); if (!line.trim()) return;
      const s = line.trim();
      const isNew = /^(\d{1,2}[.,)]|[-*•※]\s|\[\[?고객사|\[LAB\])/.test(s) || !items.length;
      const cont = /^\s+[:.\-–>]/.test(line) || /^(:|\.|->|>)/.test(s);   // 들여쓴 「-」「:」 줄은 앞 항목의 세부, 맨 앞 「-」는 새 항목
      if (isNew && !(cont && items.length)) items.push({ head: s, lines: [s] }); else if (items.length) items[items.length - 1].lines.push(s);
    });
    return items.map(i => i.lines.join(' / '));
  };
  P.peopleOf = function (text) {
    const found = String(text || '').match(PERSON) || [];
    const stripped = String(text || '').replace(/\[[^\]]+\]/g, '');
    const extra = (stripped.match(NAME_LIKE) || []).map(x => x.trim()).filter(x => !NOT_NAME.has(x));
    const out = []; found.concat(extra).forEach(p => { if (out.indexOf(p) < 0) out.push(p); }); return out;
  };
  P.statusOf = text => { for (const [st, re] of P.STATUS) if (re.test(text)) return st; return '정상'; };
  P.bizOf = text => { for (const [b, re] of P.BIZ) if (re.test(text)) return b; return '미분류'; };
  P.maskMoney = text => String(text || '').replace(P.MONEY, '[금액]');
  P.projectOf = function (item) {
    const cust = item.match(CUST); const c = cust ? cust[0] : null;
    let head = item.split(' / ')[0].replace(/^\s*(\d{1,2}[.,)]|[-*•※])\s*/, '');
    head = head.replace(/\[\[?고객사\d+\]\]?/g, '').replace(/^[\s:\-]+|[\s:\-]+$/g, '');
    head = head.replace(/\(.*?\)/g, '').replace(/^[\s:\-]+|[\s:\-]+$/g, '');
    const key = head.split(/\s[-–:]\s|\s:\s/)[0].trim().slice(0, 40);
    return { customer: c, key };
  };
  P.findDate = function (grid) {
    for (let r = 0; r < Math.min(10, grid.length); r++) for (const x of grid[r] || []) {   // 위에 행이 끼어도 찾도록 10행까지
      if (isDate(x)) return new Date(x.getTime() + 12 * 3600e3).toISOString().slice(0, 10);   // 시간대(KST·UTC) 어느 쪽에서 읽어도 그 날짜
      if (typeof x === 'number' && x > 40000 && x < 50000) { const d = new Date(Date.UTC(1899, 11, 30) + x * 864e5); return d.toISOString().slice(0, 10); }
      const m = String(x || '').match(/(20\d\d)[.\-/ ]\s*(\d{1,2})[.\-/ ]\s*(\d{1,2})/); if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    }
    return null;
  };
  P.detect = function (grid) {   // 시트 유형: A 구분×전주/금주 · B 사람 행 · C PM 운용 요약 · D 솔루션 매트릭스 · E 담당자 열
    const g = grid.slice(0, 12).map(r => (r || []).map(clean));
    for (let i = 0; i < g.length; i++) {
      const row = g[i];
      if (row.some(c => c === '이름') && row.some(c => c.indexOf('금주') >= 0)) return { type: 'B', hr: i };
      if (row.some(c => c === '담당자')) return { type: 'E', hr: i };
      if (row.some(c => c.indexOf('PM 인력 운용') >= 0)) return { type: 'C', hr: i };
      if (row.some(c => c.replace(/ /g, '') === '구분') && row.some(c => c.indexOf('금주') >= 0)) {
        const nxt = g[i + 1] || []; return { type: nxt.filter(c => c === '프로젝트').length >= 2 ? 'D' : 'A', hr: i };
      }
    }
    return { type: '?', hr: null };
  };

  // ---------- 본체 ----------
  P.run = function (sheets, opt) {
    opt = opt || {};
    const week = opt.week || null;                 // 기준 주차(YYYY-MM-DD). 없으면 가장 많은 작성일
    const dict = opt.dict || {};                   // 표준명 사전 { '고객사코드|제목키': {name, biz, kind} }
    const teamSheets = Object.keys(sheets).filter(n => /^R\d+$/.test(n));
    // 전체 리스트
    const roster = {}; const rs = sheets['전체 리스트'] || sheets['전체리스트'] || [];
    // 머리글(성명 · 직무 · 부서)을 찾아 열 위치를 정한다 — 위에 안내 행이 끼거나 열이 추가돼도 맥락으로 매칭 (R13)
    let hr = rs.findIndex(r => (r || []).some(c => /^(성\s*명|이름)$/.test(clean(c)))); if (hr < 0) hr = 0;
    const hrow = (rs[hr] || []).map(clean); const col = (re, dflt) => { const i = hrow.findIndex(c => re.test(c)); return i >= 0 ? i : dflt; };
    const nc = col(/^(성\s*명|이름)$/, 0), jc = col(/직무|직책/, 1), tc = col(/부서|팀/, 2);
    rs.slice(hr + 1).forEach(r => { const nm = clean((r || [])[nc]); if (nm && !/^(성\s*명|이름)$/.test(nm)) roster[nm] = { name: nm, job: clean(r[jc]), team: clean(r[tc]) }; });
    const R_TEAMS = Object.values(roster).map(v => v.team).filter(t => /^R/.test(t)).filter((t, i, a) => a.indexOf(t) === i).sort();
    const records = [], issues = [], sheetInfo = {};
    function add(sheet, kindLabel, text, col, rowPerson) {
      P.splitItems(text).forEach(it => {
        const pj = P.projectOf(it); let ppl = P.peopleOf(it); if (rowPerson) ppl = [rowPerson].concat(ppl.filter(p => p !== rowPerson));
        const dkey = (pj.customer || '') + '|' + pj.key; const d = dict[dkey];
        const rec = { sheet, kind: P.kindOf(kindLabel), kindRaw: clean(kindLabel), customer: pj.customer, key: pj.key, name: d ? d.name : ((pj.customer ? pj.customer + ' ' : '') + pj.key).trim() || '(제목 없음)',
          matched: !!d, people: ppl, status: P.statusOf(it), biz: d && d.biz ? d.biz : P.bizOf(it), col, summary: P.maskMoney(it.split(' / ')[0].replace(/^\s*(\d{1,2}[.,)]|[-*•※])\s*/, '')).slice(0, 80), text: P.maskMoney(it) };
        if (d && d.kind) rec.kind = d.kind;
        if (!pj.customer && !/[A-Za-z가-힣]/.test(pj.key)) issues.push({ sheet, type: '프로젝트 미식별', text: it.slice(0, 80) });
        records.push(rec);
      });
    }
    teamSheets.forEach(name => {
      const grid = sheets[name] || []; const det = P.detect(grid); const date = P.findDate(grid);
      sheetInfo[name] = { type: det.type, date, modified: opt.modified && opt.modified[name] || null };
      const rows = grid;
      if (det.type === 'A' || det.type === 'D') {
        const hdr = rows[det.hr].map(clean); const gcol = hdr.findIndex(c => c.indexOf('금주') >= 0); const kcol = hdr.findIndex(c => c.replace(/ /g, '') === '구분');
        let lastKind = '';
        for (let r = det.hr + (det.type === 'D' ? 2 : 1); r < rows.length; r++) {
          const cells = rows[r] || [];
          let labels = []; for (let i = kcol; i < Math.min(kcol + 3, gcol); i++) { const l = clean(cells[i]); if (l) labels.push(l); }
          labels = labels.filter(l => l.length < 20 && !/\[고객사|\d\./.test(l));
          const known = labels.filter(l => P.KINDS.indexOf(P.kindOf(l)) >= 0);
          if (known.length) lastKind = known[0]; else if (labels.length && det.type !== 'D') lastKind = labels[labels.length - 1];
          if (clean(cells[gcol])) add(name, lastKind, cells[gcol], '금주');
        }
      } else if (det.type === 'B') {
        const hdr = rows[det.hr].map(clean); const gcol = hdr.findIndex(c => c.indexOf('금주') >= 0); const ncol = Math.max(0, hdr.indexOf('이름'));   // 이름 열도 머리글로 (R13)
        for (let r = det.hr + 1; r < rows.length; r++) { const who = clean((rows[r] || [])[ncol]); const g = (rows[r] || [])[gcol];
          if (who && who !== '비고' && clean(g)) add(name, 'PMO', g, '금주', who);
          else if (who && who !== '비고' && /^\[인력\d+\]$/.test(who)) records.push({ sheet: name, kind: 'PMO', kindRaw: '', customer: null, key: '(업무 미기재)', name: '(업무 미기재)', matched: false, people: [who], status: '정상', biz: '미분류', col: '금주', summary: '', text: '' }); }
      } else if (det.type === 'E') {
        const hdr = rows[det.hr].map(clean); const kcol = hdr.indexOf('구분'), dcol = hdr.indexOf('담당자'), icol = hdr.findIndex(c => c.indexOf('이슈') >= 0), gcol = hdr.findIndex(c => c.indexOf('진행') >= 0);
        for (let r = det.hr + 1; r < rows.length; r++) { const row = rows[r] || []; const kind = clean(row[kcol]);
          [icol, gcol].forEach(c => { if (c >= 0 && clean(row[c])) add(name, kind, row[c], c === gcol ? '금주' : '이슈'); });
          P.peopleOf(row[dcol]).forEach(p => records.push({ sheet: name, kind: P.kindOf(kind), kindRaw: kind, customer: null, key: '(담당자 열)', name: '(담당자 열)', matched: false, people: [p], status: '정상', biz: '미분류', col: '담당자', summary: '', text: clean(row[dcol]).slice(0, 60) })); }
      } else if (det.type === 'C') {
        const txt = rows.map(r => (r || []).map(clean).filter(Boolean).join('\n')).filter(Boolean).join('\n');
        const m = txt.match(/1달 내 철수[^\n]*\n?[^\n]*?(\d+)명\s*\(([^)]*)\)/); sheetInfo[name].leaving = m ? (m[2].match(PERSON) || []) : [];
        const m3 = txt.match(/(\d+)명 \((\d+)개 프로젝트\)/); sheetInfo[name].pmAssigned = m3 ? +m3[1] : null; sheetInfo[name].pmProjects = m3 ? +m3[2] : null;
        const m2 = txt.match(/PM 총인원[^\n]*\n[^\n]*?(\d+)명/); sheetInfo[name].pmTotal = m2 ? +m2[1] : null;
        rows.forEach(r => (r || []).forEach(x => { const s = String(x || ''); if (CUST.test(s)) { CUST.lastIndex = 0; s.split(/(?<=\)),\s*|\n/).forEach(it => { if (/\[고객사\d+\]/.test(it)) add(name, '프로젝트', it.replace(/^[\s\-]+/, ''), '금주'); }); } CUST.lastIndex = 0; }));
      } else issues.push({ sheet: name, type: '시트 유형 인식 실패', text: '' });
    });
    // 기준 주차
    const dates = Object.values(sheetInfo).map(i => i.date).filter(Boolean);
    const wk = week || (dates.length ? dates.sort((a, b) => dates.filter(x => x === b).length - dates.filter(x => x === a).length)[0] : null);
    const fresh = {}; Object.keys(sheetInfo).forEach(n => { const d = sheetInfo[n].date || sheetInfo[n].modified; fresh[n] = !!(d && wk && Math.abs((new Date(d) - new Date(wk)) / 864e5) <= 7); sheetInfo[n].fresh = fresh[n]; });
    // 매칭 · 투입
    const assigned = {}; const unknown = {}; let cross = 0; const assignments = [];
    records.forEach(rec => rec.people.forEach(p => {
      if (roster[p]) { (assigned[p] = assigned[p] || new Set()).add(rec.sheet); assignments.push({ person: p, team: roster[p].team, job: roster[p].job, sheet: rec.sheet, project: rec.name, kind: rec.kind }); if (roster[p].team !== rec.sheet && /^R/.test(roster[p].team)) cross++; }
      else { unknown[p] = (unknown[p] || 0) + 1; }
    }));
    Object.keys(unknown).forEach(p => issues.push({ sheet: '-', type: '이름 미확인', text: p + ' ×' + unknown[p] }));
    // 표준명 사전에 없는 프로젝트 = 오류가 아니라 '등록 후보'(hints). 임시 표준명(고객사+제목)으로 화면에는 그대로 나온다 (R1 · R6)
    const hints = []; records.filter(r => !r.matched && r.customer && ['프로젝트', '인수인계', 'PMO'].indexOf(r.kind) >= 0).forEach(r => { const k = r.customer + '|' + r.key; const h = hints.find(i => i.key === k); if (h) { if (h.sheets.indexOf(r.sheet) < 0) h.sheets.push(r.sheet); } else hints.push({ key: k, customer: r.customer, title: r.key, name: r.name, biz: r.biz, sheets: [r.sheet] }); });
    Object.keys(sheetInfo).forEach(n => { if (!sheetInfo[n].date && !sheetInfo[n].modified) issues.push({ sheet: n, type: '작성일 없음', text: '' }); });
    const noName = Object.keys(sheetInfo).filter(n => sheetInfo[n].type === 'D');
    const leaving = (sheetInfo.R2 && sheetInfo.R2.leaving) || [];
    const bench = Object.values(roster).filter(v => R_TEAMS.indexOf(v.team) >= 0 && noName.indexOf(v.team) < 0 && !assigned[v.name] && v.job !== '관리자')
      .map(v => Object.assign({}, v, { reason: leaving.indexOf(v.name) >= 0 ? '철수 예정' : '미등장', fresh: !!fresh[v.team] }));
    leaving.forEach(p => { if (roster[p] && assigned[p] && !bench.some(b => b.name === p)) bench.push(Object.assign({}, roster[p], { reason: '철수 예정(투입 중)', fresh: true })); });
    const byTeam = {}; R_TEAMS.forEach(t => { const mem = Object.values(roster).filter(v => v.team === t && v.job !== '관리자'); const a = mem.filter(v => assigned[v.name]);
      byTeam[t] = { members: mem.length, assigned: a.length, rate: noName.indexOf(t) >= 0 ? null : (mem.length ? Math.round(a.length / mem.length * 100) : 0), type: (sheetInfo[t] || {}).type || '없음', date: (sheetInfo[t] || {}).date || null, fresh: !!fresh[t], noName: noName.indexOf(t) >= 0 }; });
    // 프로젝트 집계 (표준명 기준)
    const pmap = {};
    records.filter(r => ['프로젝트', '인수인계', 'PMO'].indexOf(r.kind) >= 0 && r.customer).forEach(r => {   // PMO 지원도 그 프로젝트의 투입
      const k = r.matched ? r.name : (r.customer || r.name); const p = pmap[k] = pmap[k] || { name: r.name, customer: r.customer, biz: r.biz, kind: r.kind, teams: [], people: [], status: '정상', entries: [], matched: r.matched };
      // 임시 이름은 가장 설명적인 항목(프로젝트 구분 · 긴 제목)에서 — PMO 지원 행의 "PMO 업무" 같은 머리말이 이름이 되지 않게
      if (!p.matched && !r.matched && titleScore(r) < titleScore(p)) { p.name = r.name; p.key = r.key; p.kind = r.kind; }
      if (p.teams.indexOf(r.sheet) < 0) p.teams.push(r.sheet); r.people.forEach(x => { if (p.people.indexOf(x) < 0) p.people.push(x); });
      const rank = { 지원필요: 3, 주의: 2, 정상: 1, 완료: 0 }; if ((rank[r.status] || 0) > (rank[p.status] || 0)) p.status = r.status; if (p.status === '정상' && r.status === '완료' && p.entries.length === 0) p.status = '완료';
      if (p.biz === '미분류' && r.biz !== '미분류') p.biz = r.biz; p.entries.push(r);
    });
    const projects = Object.values(pmap).map(p => { if (p.entries.every(e => e.status === '완료')) p.status = '완료'; p.summary = p.entries[0].summary; return p; });
    const rosterR = Object.values(roster).filter(v => R_TEAMS.indexOf(v.team) >= 0 && v.job !== '관리자').length;
    const kpi = { week: wk, projects: projects.filter(p => p.status !== '완료').length, projectsAll: projects.length, assigned: Object.keys(assigned).length, rosterR, rate: rosterR ? Math.round(Object.keys(assigned).length / rosterR * 100) : 0,
      bench: bench.filter(b => b.reason !== '철수 예정(투입 중)').length, benchFresh: bench.filter(b => b.fresh && b.reason !== '철수 예정(투입 중)').length, leaving: leaving.length, stale: Object.keys(sheetInfo).filter(n => !fresh[n]), records: records.length, issues: issues.length, cross, unknown: Object.keys(unknown).length,
      kinds: count(records.map(r => r.kind)), status: count(records.map(r => r.status)), biz: count(records.map(r => r.biz)) };
    return { week: wk, roster, R_TEAMS, sheetInfo, records, assignments, bench, issues, hints, projects, byTeam, kpi };
  };
  // 임시 표준명 고르기: 사업명답게 짧고(구축·고도화·전환…) 쉼표 없는 제목이 점수가 낮다(좋다). PMO 행 · 활동 나열은 뒤로
  function titleScore(r) { const k = r.key || ''; if (!k || /^\(/.test(k)) return 99; let sc = k.length / 10 + (k.split(',').length - 1) * 5; if (r.kind === 'PMO') sc += 8; if (/구축|고도화|전환|도입|업그레이드|시스템|프로젝트|재구축|증설|제안|통합|연동/.test(k)) sc -= 6; if (/테스트|작성|수정|검토|준비|회의|모니터링|지원$/.test(k)) sc += 4; return sc; }
  function count(arr) { const c = {}; arr.forEach(x => { c[x] = (c[x] || 0) + 1; }); return c; }
})(MAP);
if (typeof module !== 'undefined') module.exports = MAP;
