# -*- coding: utf-8 -*-
"""주간회의 엑셀(익명화본) → 정형 레코드 변환 규칙 검증 (PRD 3.3 · 12장)
   실행: python3 -I tools/parse_weekly.py <엑셀경로> [출력폴더]
   산출: records.json(항목 레코드) · bench.json(예비 인력) · issues.json(매핑 오류) · summary.md(검증 요약)
   이 파이썬은 규칙을 숫자로 검증하기 위한 것. 실제 엔진은 같은 규칙을 Apps Script(JS)로 옮긴다."""
import sys, re, json, os, datetime
import openpyxl
from collections import Counter, defaultdict

SRC = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else 'out'
os.makedirs(OUT, exist_ok=True)
wb = openpyxl.load_workbook(SRC, data_only=True)

# ---------- 전체 리스트 ----------
roster = {}
for r in wb['전체 리스트'].iter_rows(min_row=2, values_only=True):
    if r[0]: roster[str(r[0]).strip()] = {'name': str(r[0]).strip(), 'job': str(r[1] or '').strip(), 'team': str(r[2] or '').strip()}
R_TEAMS = sorted({v['team'] for v in roster.values() if v['team'].startswith('R')})
TEAM_SHEETS = [n for n in wb.sheetnames if re.fullmatch(r'R\d+', n)]
EXCLUDE = {'Sheet1', 'FY25_ERP', 'FY24_ERP', 'P2', '전체 리스트'}

# ---------- 규칙 사전 ----------
PERSON = re.compile(r'\[인력\d+\]')
CUST = re.compile(r'\[고객사\d+\]')
NAME_LIKE = re.compile(r'[가-힣][ㅇㅁㅅㅈ]{2}|[가-힣]{2,4}(?=\s*외\s*\d+\s*명)|(?<=PM[: ])\s*[가-힣]{3}|[가-힣]{3}(?=\s*(부장|차장|과장|대리|사원)\b)')   # 익명화 안 된 이름 후보: 김ㅇㅇ · 홍길동외 3명 · PM 홍길동 · 홍길동 부장
STATUS = [('지원필요', r'지원\s*요청|인력\s*부족|지원\s*필요|긴급'), ('주의', r'이슈|지연|장애|오류|보완|연기|불가|누락|미비|결함|재협의'), ('완료', r'완료|오픈\s*(?!모니터링)|납품\s*완료|종료')]
BIZ = [('AICC/AI', r'AICC|콜봇|챗봇|음성봇|AI\b|LLM|NLP|VUI|생성형|ESP'), ('IPCC/CTI', r'IPCC|CTI|콜센터|상담|IVR|ARS|녹취|PDS|CCaaS|Genesys|Avaya|Cisco|브라이트|Bright'),
       ('DW/Cloud', r'Webex|ZOOM|Zoom|화상|회의실|IPT|Teams|코덱|영상|EVM|네트워크'), ('ETaaS', r'ETaaS|Alvaria|NiCE|NICE'), ('SW개발', r'개발|API|Portal|포털|SW|리팩토링|통계')]
KIND_MAP = {'프로젝트': '프로젝트', '프로젝트 지원': '프로젝트', '프로젝트 인수인계': '인수인계', 'DX 프로젝트': '프로젝트', 'CI 프로젝트': '프로젝트', '유지보수': '유지보수', '운영/유지보수': '유지보수',
            '영업/PS': '영업/PS', '영업지원': '영업/PS', '영업': '영업/PS', '영업활동': '영업/PS', 'PS': '영업/PS', 'IPCC PS': '영업/PS', 'CCaaS PS': '영업/PS', 'CS PS': '영업/PS', 'AICC/SI사업': '프로젝트',
            'IVR 개발': '개발', '연구개발': '개발', '솔루션': '솔루션', '솔루션 관리': '솔루션', '이슈사항': '이슈', '고객사 이슈': '이슈', '기타': '기타', 'CCaaS / VoicePOP': '프로젝트', 'CCaaS/ 프로젝트 지원': '프로젝트'}

def clean(s): return re.sub(r'\s+', ' ', str(s or '')).strip()
def kind_of(label):
    k = clean(label).replace('\n', ' ')
    for key, v in KIND_MAP.items():
        if clean(key) == k: return v
    for key, v in KIND_MAP.items():
        if key in k: return v
    return '기타' if not k else k

def split_items(text):
    """셀 하나 → 항목 리스트. 번호(1. / 1, / 1)) · 글머리(- * ·) · [[고객사]] · [고객사]로 시작하면 새 항목, 들여쓴 줄은 이어 붙임"""
    items = []
    for raw in str(text or '').split('\n'):
        line = raw.rstrip()
        if not line.strip(): continue
        s = line.strip()
        new = bool(re.match(r'^(\d{1,2}[.,)]|[-*•※]\s|\[\[?고객사|\[LAB\])', s)) or (not items)
        cont = bool(re.match(r'^\s{1,}[:.\-–>]', line)) or s.startswith((':', '.', '->', '>')) or s.startswith('- ') and items and not re.match(r'^\d', items[-1]['head'])
        if new and not (cont and items):
            items.append({'head': s, 'lines': [s]})
        elif items: items[-1]['lines'].append(s)
    return [' / '.join(i['lines']) for i in items]

def people_of(text):
    found = PERSON.findall(text)
    extra = [m.group(0).strip() for m in NAME_LIKE.finditer(re.sub(r'\[[^\]]+\]', '', text))]
    extra = [e for e in extra if e not in ('담당영업', '협력사', '선투입')]
    return list(dict.fromkeys(found + extra))

def status_of(text):
    for st, pat in STATUS:
        if re.search(pat, text): return st
    return '정상'

def biz_of(text):
    for b, pat in BIZ:
        if re.search(pat, text): return b
    return '미분류'

def project_of(item):
    cust = CUST.findall(item)
    c = cust[0] if cust else None
    head = re.sub(r'^\s*(\d{1,2}[.,)]|[-*•※])\s*', '', item.split(' / ')[0])
    head = re.sub(r'\[\[?고객사\d+\]\]?', '', head).strip(' :-')
    head = re.sub(r'\(.*?\)', '', head).strip(' :-')
    key = re.split(r'\s[-–:]\s|\s:\s', head)[0].strip()[:40]
    return c, key

def find_date(ws):
    for row in ws.iter_rows(min_row=1, max_row=6, values_only=True):
        for x in row:
            if isinstance(x, (datetime.datetime, datetime.date)): return x.strftime('%Y-%m-%d')
            if isinstance(x, (int, float)) and 40000 < x < 50000: return (datetime.date(1899, 12, 30) + datetime.timedelta(days=int(x))).isoformat()
            m = re.search(r'(20\d\d)[.\-/ ]\s*(\d{1,2})[.\-/ ]\s*(\d{1,2})', str(x or ''))
            if m: return '%s-%02d-%02d' % (m.group(1), int(m.group(2)), int(m.group(3)))
    return None

def detect(ws):
    """시트 유형: A 구분×전주/금주 · B 사람 행 · C PM 운용 요약 · D 솔루션 매트릭스 · E 담당자 열"""
    grid = [[clean(x) for x in r] for r in ws.iter_rows(min_row=1, max_row=12, values_only=True)]
    for ri, row in enumerate(grid):
        if any(c == '이름' for c in row) and any('금주' in c for c in row): return 'B', ri
        if any(c == '담당자' for c in row): return 'E', ri
        if any('PM 인력 운용' in c for c in row): return 'C', ri
        if any(c.startswith('구') and c.replace(' ', '') == '구분' for c in row) and any('금주' in c for c in row):
            nxt = grid[ri + 1] if ri + 1 < len(grid) else []
            return ('D' if nxt.count('프로젝트') >= 2 else 'A'), ri
    return '?', None

records, issues = [], []
sheet_info = {}

def add(sheet, kind, text, col_label, row_label=None):
    for it in split_items(text):
        cust, key = project_of(it)
        ppl = people_of(it)
        rec = {'sheet': sheet, 'kind': kind_of(kind), 'kind_raw': clean(kind), 'customer': cust, 'project_key': key, 'people': ppl, 'status': status_of(it), 'biz': biz_of(it), 'col': col_label, 'text': it}
        if row_label: rec['people'] = list(dict.fromkeys([row_label] + ppl))
        if not cust and not re.search(r'[A-Za-z가-힣]', key): issues.append({'sheet': sheet, 'type': '프로젝트 미식별', 'text': it[:80]})
        records.append(rec)

for name in TEAM_SHEETS:
    ws = wb[name]; typ, hr = detect(ws); date = find_date(ws)
    sheet_info[name] = {'type': typ, 'date': date}
    rows = list(ws.iter_rows(values_only=True))
    if typ in ('A', 'D'):
        hdr = [clean(x) for x in rows[hr]]
        gcol = next(i for i, c in enumerate(hdr) if '금주' in c)
        pcol = next((i for i, c in enumerate(hdr) if '전주' in c or '지난' in c), None)
        kcols = [i for i, c in enumerate(hdr) if c.replace(' ', '') == '구분']
        start = hr + 2 if typ == 'D' else hr + 1
        last_kind = ''
        for r in rows[start:]:
            cells = [x for x in r]
            # 구분 = '구분' 열과 그 오른쪽 1~2칸 중 짧은 텍스트
            labels = [clean(cells[i]) for i in range(kcols[0], min(kcols[0] + 3, gcol)) if i < len(cells) and clean(cells[i])]
            labels = [l for l in labels if len(l) < 20 and not re.search(r'\[고객사|\d\.', l)]
            known = [l for l in labels if kind_of(l) in ('프로젝트', '유지보수', '영업/PS', '인수인계', '개발', '솔루션', '이슈', '기타', 'PMO')]
            if known: last_kind = known[0]
            elif labels and typ != 'D': last_kind = labels[-1]
            g = cells[gcol] if gcol < len(cells) else None
            if clean(g):
                add(name, last_kind, g, '금주')
            elif pcol is not None and clean(cells[pcol] if pcol < len(cells) else None) and typ == 'D':
                pass
    elif typ == 'B':
        hdr = [clean(x) for x in rows[hr]]
        gcol = next(i for i, c in enumerate(hdr) if '금주' in c)
        for r in rows[hr + 1:]:
            who = clean(r[0]); g = r[gcol] if gcol < len(r) else None
            if who and who != '비고' and clean(g): add(name, 'PMO', g, '금주', row_label=who)
            elif who and who != '비고' and PERSON.match(who):
                records.append({'sheet': name, 'kind': 'PMO', 'kind_raw': '', 'customer': None, 'project_key': '(업무 미기재)', 'people': [who], 'status': '정상', 'biz': '미분류', 'col': '금주', 'text': ''})
    elif typ == 'E':
        hdr = [clean(x) for x in rows[hr]]
        kcol = hdr.index('구분'); dcol = hdr.index('담당자'); icol = next(i for i, c in enumerate(hdr) if '이슈' in c); gcol = next(i for i, c in enumerate(hdr) if '진행' in c)
        for r in rows[hr + 1:]:
            kind = clean(r[kcol]); ppl_txt = str(r[dcol] or '')
            for c in (icol, gcol):
                if clean(r[c]): add(name, kind, r[c], '금주' if c == gcol else '이슈')
            for p in people_of(ppl_txt):
                records.append({'sheet': name, 'kind': kind_of(kind), 'kind_raw': kind, 'customer': None, 'project_key': '(담당자 열)', 'people': [p], 'status': '정상', 'biz': '미분류', 'col': '담당자', 'text': ppl_txt[:60]})
    elif typ == 'C':
        txt = '\n'.join(clean(x) for r in rows for x in r if clean(x))
        m = re.search(r'1달 내 철수.*?\n?.*?(\d+)명\s*\(([^)]*)\)', txt)
        sheet_info[name]['leaving'] = PERSON.findall(m.group(2)) if m else []
        m2 = re.search(r'PM 총인원[^\n]*\n[^\n]*?(\d+)명', txt); m3 = re.search(r'(\d+)명 \((\d+)개 프로젝트\)', txt)
        sheet_info[name]['pm_total'] = int(m2.group(1)) if m2 else None; sheet_info[name]['pm_assigned'] = int(m3.group(1)) if m3 else None
        for r in rows:
            for x in r:
                s = str(x or '')
                if CUST.search(s):
                    for it in re.split(r'(?<=\)),\s*|\n', s):
                        if CUST.search(it): add(name, '프로젝트', it.strip(' -'), '금주')
    else:
        issues.append({'sheet': name, 'type': '시트 유형 인식 실패', 'text': ''})

# ---------- 매칭 · 예비 인력 ----------
assigned = defaultdict(set); unknown = Counter(); cross = []
for rec in records:
    for p in rec['people']:
        if p in roster:
            assigned[p].add(rec['sheet'])
            if roster[p]['team'] != rec['sheet'] and roster[p]['team'].startswith('R'): cross.append((p, roster[p]['team'], rec['sheet']))
        else: unknown[p] += 1
for p, n in unknown.items(): issues.append({'sheet': '-', 'type': '이름 미확인(전체리스트에 없음)', 'text': f'{p} ×{n}'})

this_week = '2026-08-11'
fresh = {n for n, i in sheet_info.items() if i['date'] and abs((datetime.date.fromisoformat(i['date']) - datetime.date.fromisoformat(this_week)).days) <= 7}
NO_NAME_TEAMS = {n for n, i in sheet_info.items() if i['type'] == 'D'}     # 이름 없는 양식(R5) → 가용 판정 불가
bench = [v for v in roster.values() if v['team'] in R_TEAMS and v['team'] not in NO_NAME_TEAMS and v['name'] not in assigned and v['job'] != '관리자']
bench_fresh = [v for v in bench if v['team'] in fresh]

by_team = {}
for t in R_TEAMS:
    mem = [v for v in roster.values() if v['team'] == t and v['job'] != '관리자']
    a = [v for v in mem if v['name'] in assigned]
    by_team[t] = {'인원': len(mem), '투입': len(a), '가동률': ('판정불가' if t in NO_NAME_TEAMS else (str(round(len(a) / len(mem) * 100)) + '%' if mem else '-')), '시트': sheet_info.get(t, {}).get('type', '없음'), '작성일': sheet_info.get(t, {}).get('date'), '갱신': t in fresh}

projects = Counter((r['customer'] or r['project_key']) for r in records if r['kind'] in ('프로젝트', '인수인계'))
summary = {
    'sheets': sheet_info, 'records': len(records), 'items_by_sheet': Counter(r['sheet'] for r in records), 'kind': Counter(r['kind'] for r in records), 'status': Counter(r['status'] for r in records), 'biz': Counter(r['biz'] for r in records),
    'people_mentions': sum(len(r['people']) for r in records), 'people_matched': len(assigned), 'people_unknown': dict(unknown), 'cross_team': len(cross),
    'roster_R': sum(1 for v in roster.values() if v['team'] in R_TEAMS), 'bench': len(bench), 'bench_fresh_only': len(bench_fresh), 'by_team': by_team, 'projects_distinct': len(projects), 'issues': len(issues)}
json.dump(records, open(f'{OUT}/records.json', 'w'), ensure_ascii=False, indent=1)
json.dump(bench, open(f'{OUT}/bench.json', 'w'), ensure_ascii=False, indent=1)
json.dump(issues, open(f'{OUT}/issues.json', 'w'), ensure_ascii=False, indent=1)
json.dump(summary, open(f'{OUT}/summary.json', 'w'), ensure_ascii=False, indent=1, default=str)

md = ['# 정제 규칙 검증 결과', f'원본: {os.path.basename(SRC)} · 기준 주차 {this_week}', '',
      '## 시트 인식', '| 시트 | 유형 | 작성일 | 이번 주 | 항목 수 |', '|---|---|---|---|---|']
for n in TEAM_SHEETS: md.append(f"| {n} | {sheet_info[n]['type']} | {sheet_info[n]['date']} | {'○' if n in fresh else '×'} | {summary['items_by_sheet'].get(n, 0)} |")
md += ['', f"## 추출: 항목 {len(records)}건 · 프로젝트(고객사 기준) {len(projects)}개 · 담당자 언급 {summary['people_mentions']}회 · 전체리스트 매칭 {len(assigned)}명 · 미확인 이름 {len(unknown)}종 · 타팀 인력 등장 {len(cross)}회",
       '', '구분: ' + ', '.join(f'{k} {v}' for k, v in summary['kind'].most_common()), '', '상태(키워드): ' + ', '.join(f'{k} {v}' for k, v in summary['status'].most_common()),
       '', '사업영역(키워드): ' + ', '.join(f'{k} {v}' for k, v in summary['biz'].most_common()),
       '', f"## 예비 인력 (R계열 {summary['roster_R']}명 중 관리자 제외, 이번 주 시트에 이름 없음): {len(bench)}명 → 갱신된 시트 팀만: {len(bench_fresh)}명",
       '', '| 팀 | 인원 | 투입 | 가동률 | 시트 유형 | 작성일 | 갱신 |', '|---|---|---|---|---|---|---|']
for t, v in by_team.items(): md.append(f"| {t} | {v['인원']} | {v['투입']} | {v['가동률']} | {v['시트']} | {v['작성일']} | {'○' if v['갱신'] else '×'} |")
md += ['', '## 매핑 오류 ' + str(len(issues)) + '건', '| 시트 | 유형 | 내용 |', '|---|---|---|'] + [f"| {i['sheet']} | {i['type']} | {i['text']} |" for i in issues[:40]]
if 'R2' in sheet_info: md += ['', f"R2 PM 운용: 총 {sheet_info['R2'].get('pm_total')}명 · 투입 {sheet_info['R2'].get('pm_assigned')}명 · 1달 내 철수 {sheet_info['R2'].get('leaving')}"]
open(f'{OUT}/summary.md', 'w').write('\n'.join(md))
print('\n'.join(md))
