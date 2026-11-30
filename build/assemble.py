# -*- coding: utf-8 -*-
"""ECS 인력 가동 맵 — 한 장 HTML 빌드. python3 assemble.py [--demo]
   --demo: 익명화 주간회의 엑셀(tests/fixtures/weekly_anon.xlsx)을 base64로 내장 → [데모 데이터] 버튼
   --gas : Apps Script 프로젝트 파일(v0.6) → gas/ (00_parse.js · 01_app_core.js · Code.js · appsscript.json · index.html). 데모 데이터 없음, git 제외
   산출: dist/index.html · releases/ECS_MAP_<버전>[_demo].html"""
import os, sys, re, base64, subprocess, json, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B = os.path.join(ROOT, 'build')
ver = open(os.path.join(B, 'VERSION'), encoding='utf-8').read().strip()
demo = '--demo' in sys.argv
gas = '--gas' in sys.argv
if gas and demo: print('--gas와 --demo는 같이 쓸 수 없어요'); sys.exit(1)
ORDER = ['parse.js', 'app_core.js', 'app_ui.js', 'app_bind.js']   # 의존성 순서 — 바꾸지 말 것
rd = lambda p: open(os.path.join(B, p), encoding='utf-8').read()
css = rd('fonts.css') + '\n' + rd('tokens.css') + '\n' + rd('app.css')
logo = base64.b64encode(open(os.path.join(B, 'img', 'ecs_logo.png'), 'rb').read()).decode()   # ecstel.co.kr 정식 로고
js = 'var MAP = {}; MAP.VER = %s; MAP.DEMO = %s; MAP.LOGO = "data:image/png;base64,%s";\n' % (json.dumps(ver), 'true' if demo else 'false', logo)
for m in ORDER:
    src = rd('src/' + m)
    chk = os.path.join(ROOT, '.build_check.js'); open(chk, 'w', encoding='utf-8').write(src)
    r = subprocess.run(['node', '--check', chk], capture_output=True, text=True); os.remove(chk)
    if r.returncode: print('문법 오류', m, r.stderr); sys.exit(1)
    js += '\n/* ===== %s ===== */\n' % m + src.replace('if (typeof module !== \'undefined\') module.exports = MAP;', '')
if demo:
    fx = os.path.join(ROOT, 'tests', 'fixtures', 'weekly_anon.xlsx')
    js += '\nMAP.DEMO_XLSX = "%s";\n' % base64.b64encode(open(fx, 'rb').read()).decode()
    fx2 = os.path.join(ROOT, 'tests', 'fixtures', 'weekly_anon_w2.xlsx')   # 이번 주차(2026-11-09) 시뮬레이션용
    js += 'MAP.DEMO2_XLSX = "%s";\n' % base64.b64encode(open(fx2, 'rb').read()).decode()
html = '''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ECS 전사 프로젝트 & 인력 가동 대시보드</title>
<style>%s</style></head>
<body><div id="app"></div>
<script>/* SheetJS xlsx.mini 0.18.5 (Apache-2.0) */%s</script>
<script>%s</script></body></html>''' % (css, rd('vendor/xlsx.mini.min.js'), js)
# 개인정보 검사: 주민번호 형식 · 실명 목록
bad = []
if re.search(r'\b\d{6}-[1-4]\d{6}\b', html): bad.append('주민등록번호 형식')
pii = os.path.join(ROOT, 'tools', 'pii_names.txt')
if os.path.exists(pii):
    for n in open(pii, encoding='utf-8').read().split():
        if len(n) >= 2 and n in js: bad.append('실명 ' + n[0] + '*' * (len(n) - 1))
if bad: print('개인정보 검사 실패:', ', '.join(bad)); sys.exit(1)
if gas:   # Apps Script: 서버 파일(정제 · 상태 코드는 화면과 같은 원본) + 화면(index.html). releases 사본은 만들지 않는다
    G = os.path.join(ROOT, 'gas'); shutil.rmtree(G, ignore_errors=True); os.makedirs(G)
    head = 'var MAP = (typeof MAP !== \'undefined\') ? MAP : {}; MAP.VER = %s; MAP.DEMO = false;\n' % json.dumps(ver)
    srv = {'00_parse.js': head + rd('src/parse.js'), '01_app_core.js': rd('src/app_core.js'), 'Code.js': rd('gas/Code.js')}
    for n, s in srv.items():
        s = s.replace('if (typeof module !== \'undefined\') module.exports = MAP;', '')
        chk = os.path.join(ROOT, '.build_check.js'); open(chk, 'w', encoding='utf-8').write(s)
        r = subprocess.run(['node', '--check', chk], capture_output=True, text=True); os.remove(chk)
        if r.returncode: print('문법 오류', n, r.stderr); sys.exit(1)
        open(os.path.join(G, n), 'w', encoding='utf-8', newline='\n').write(s)
    shutil.copy(os.path.join(B, 'gas', 'appsscript.json'), os.path.join(G, 'appsscript.json'))
    open(os.path.join(G, 'index.html'), 'w', encoding='utf-8', newline='\n').write(html)
    print('OK %s gas → gas/ (화면 %.2f MB · 서버 %d개 파일)' % (ver, len(html) / 1e6, len(srv)))
    sys.exit(0)
out = os.path.join(ROOT, 'dist', 'index.html'); os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf-8').write(html)
rel = os.path.join(ROOT, 'releases', 'ECS_MAP_%s%s.html' % (ver, '_demo' if demo else '')); os.makedirs(os.path.dirname(rel), exist_ok=True)
open(rel, 'w', encoding='utf-8').write(html)
print('OK %s %s → %s (%.2f MB)' % (ver, 'demo' if demo else 'plain', os.path.relpath(out, ROOT), len(html) / 1e6))
