# CLAUDE.md — ECS 인력 가동 맵 작업 규칙서

> Claude Code는 이 저장소에서 작업을 시작할 때 **매번 이 파일을 먼저 읽는다.**
> 상충하면 이 파일 → `docs/ECS_인력가동맵_PRD_v1.1.html` → 기획서 v0.3 순서로 따른다.
> 대화 언어는 한국어. 코드 · 명령 · 파일 경로 · 고유명사만 원문.

---

## 0. 가장 중요한 두 가지

1. **버전 관리가 최우선이다.** 모든 변경은 기록되고, "vX.Y.Z로 돌려줘"면 그 시점으로 되돌릴 수 있어야 한다.
2. **대화창에서 요청한 것만 작업한다.** 기존 화면 · 규칙 · 디자인을 마음대로 바꾸지 않는다. 구조를 안 바꾸는 작은 수정만 허용하고 반드시 보고한다.

---

## 1. 이 앱이 무엇인가 (한 줄)

팀장 12명이 각자 회사 구글 계정으로 쓰는 주간회의 구글시트(양식 그대로, 매주 덮어쓰기) → 강현주 차장 계정의 **Apps Script**가 수요일 10시대 자동 정제 → 같은 계정의 **「ECS MAP 데이터」 시트 + 드라이브 스냅샷**에 저장 → **Apps Script 웹 앱**(회사 도메인 내 사용자 + [권한] 탭 허용 목록)으로 대표님 · 팀장 열람. 외부 서비스 0개, 비용 0원. (PRD 2장 · 운영 전환 계획 2026-11-30)

**이 저장소**는 그 정제 규칙(`parse.js`)과 대시보드 화면을 만들고 검사하는 곳이다. 지금(v0.4.x)은 로컬 프로토타입(엑셀 올리기 → 브라우저 localStorage, Vercel 테스트 배포)이고, 같은 `parse.js` · 화면을 Apps Script로 옮긴다(v0.5 저장 어댑터 → v0.6 `Code.gs` · `--gas` 빌드 · 자동 배포 → v1.0 운영 전환, MAJOR · 사용자 승인).

- 원격 세팅 가이드: `docs/구글세팅/ECS_MAP_원격세팅가이드_v3.html` (1차 구글 세팅 · 2차 회사 GitHub · Claude 연결). 1차용 `Code_원격세팅용.gs`는 `weeklySync` · `doGet` 이름을 유지해야 트리거 · 웹 앱 주소가 이어진다.

---

## 2. 버전 관리 규칙

### 2.1 `build/VERSION` 한 곳. PATCH(수정) · MINOR(새 기능 · 화면) · MAJOR(저장 구조 호환 깨짐, 사용자 승인)

### 2.2 작업이 끝날 때마다 5단계
```
① build/VERSION 올리기
② cd build && python3 assemble.py --demo     # dist/index.html + releases/ECS_MAP_<버전>_demo.html  (run_all.sh가 --gas도 함께 빌드)
③ tests/run_all.sh                           # ALL PASS 아니면 커밋하지 않는다
④ CHANGELOG.md 맨 위에 항목 (요청 · 바꾼 것 · 함께 고친 것 · 검사 · 되돌리기)
⑤ git add -A && git commit -m "vX.Y.Z: <요약>" && git tag vX.Y.Z
⑥ git push origin main --tags                # GitHub이 버전의 원본 (작업자 PC에 산출물을 남기지 않는다)
```
### 2.3 되돌리기 — `git tag backup/before-restore-<시각>` → `git checkout vX.Y.Z -- build/ tests/ tools/` → 새 PATCH 번호 → 빌드 · 검사 → 커밋 · 태그. `reset --hard` · 강제 push · 태그 삭제 금지. 브라우저 데이터는 git에 없으니 되돌리기 전 [운영자 › 보고용 내보내기]를 안내한다.

---

## 3. 작업 범위 규칙
1. 요청을 번호로 나눠 순서대로 처리 · 보고.  2. 요청 밖은 손대지 않는다.  3. 같은 화면 안의 오타 · 정렬 · 명백한 버그와 요청에 꼭 필요한 연결만 허용 → CHANGELOG "함께 고친 것".
4. **먼저 물어볼 것**: 저장 구조(`M.S`) 변경, 정제 규칙(PRD 5장 · R1~R12) 변경, 화면 IA(탭) 변경, 토큰(`tokens.css`) 값, 데이터 지우는 동작, 외부 서비스 연결.
5. 원인부터 찾는다.  6. 최소 편집.  7. 검사 없이 "고쳤다"고 하지 않는다 — `tests/run_all.sh` ALL PASS 후에만. 새로 고친 것은 그것을 재는 검사를 함께 추가한다.

### 확정된 결정 (강현주 차장 · 2026-11-06 · 11-09)
| 항목 | 결정 |
|---|---|
| 원본 시트 양식 | **바꾸지 않는다.** 통일 양식 배포 없음 |
| 작성 계정 | 팀장 각자 회사 Gmail. 원본은 회사 계정 + 링크면 편집 가능(현행 유지). 앱은 원본을 **읽기만** |
| 예비 인력 | 전체리스트 R계열(관리자 제외) − 이번 주 시트에 이름 없는 사람. 영업(A·B) · 관리(F·P) 제외. 이름 없는 양식(R5)은 판정불가 |
| 상태 | 키워드 판정 + 운영자 덮어쓰기 우선 |
| 오래된 시트 | R1(2022) · R31(2025) · R7(날짜 없음)도 그대로 읽어 보여 준다. "미갱신" 배지만 |
| 열람 | 강현주 차장 · 팀장(전체 열람) · 대표. 구글 로그인 허용 목록 |
| 갱신 | 매주 수요일 10:00 마감 → 10:30 자동 |
| 2차 | 탭③ 파견 추천 · 스킬 · P2 충원 카드 · 타임라인 |
| 금액 | ERP 탭 읽지 않음, 본문 금액 표현 `[금액]`으로 가림 |
| 행·열 삽입(R13) | 열 위치는 머리글(구분·금주·이름·성명·직무·부서)로 찾는다. 고정 인덱스 금지 |
| 취합 | 같은 주차에 올린 시트만 교체(팀별 순차 업로드), 시트별 업로드 기록 유지 |
| 전체 리스트 (11-10) | 1단계 — 원본 구글시트에 [전체 리스트] 탭, 인사 담당만 수정(범위 보호). 탭이 없으면 정제를 멈춘다(v0.4.7) |
| 운영 환경 (11-30) | **회사 Google Workspace(회사 도메인)**. 구글 Apps Script 웹 앱으로 전환 — 실행 · 데이터 · 로그인 · 배포는 구글, 코드 · 버전 원본은 GitHub |
| 계정 (11-30) | 소유 = 강현주 차장 회사 계정, **백업 관리자 = 인사팀 과장 1명**(편집자 · [권한] 탭 관리자). 웹 앱 접근 = 회사 도메인 내 사용자 + [권한] 탭 허용 목록. 데이터 시트는 열람자에게 공유하지 않는다 |
| 저장소 (11-30) | 지금은 `peopleinside7/ecsproject`(코치 개인, 비공개). **원격 2차에서 회사 GitHub 조직으로 이전**(이름 확인 중 — `ecs-project`는 이미 다른 조직이 사용). 이전 뒤 코치는 외부 협력자(쓰기), 지원 종료 시 회수 |
| 수정 · 배포 (11-30) | 차장님 **Claude 회사 Team 계정** → `claude.ai/code`(웹) → PR → Actions 검사 → Merge = /dev 반영 → [운영 배포] = /exec. 자동 배포 로그인 정보는 차장님 계정 clasp를 Secret `CLASPRC_JSON`에만 |
| 원본 시트 공유 (12-03 확정) | **링크 공유(ECS 사용자 편집) 유지** + [전체 리스트] · ERP 탭 보호 + 공유 설정 “편집자 재공유” 끄기. 상위 폴더 권한은 건드리지 않는다 |
| 원격 1차 (12-03) | 완료 — 데이터 시트 · 스냅샷 폴더(드라이브) · 스크립트 속성 3개 · setupAll(팀 탭 12 · 전체 리스트 211명) · 트리거 · 웹 앱 첫 배포(접근 = **ECS의 모든 사용자** + [권한] 탭). 볼 사람 = 차장(관리자) · 사장(열람). 화면 이름 “ECS PROJECT” 변경은 범위 결정 대기 |

---

## 4. 프로젝트 구조
```
ecs-map/
├─ CLAUDE.md · CHANGELOG.md · README.md
├─ docs/   PRD v1.1(html) · 기획서 v0.3(md, 사용자 폴더)
├─ build/  VERSION · assemble.py(--demo: 익명화 엑셀 내장 · --gas: Apps Script 파일 → gas/) · tokens.css · app.css · fonts.css · vendor/xlsx.mini.min.js
│   ├─ gas/  Code.js(서버: 세팅 · 권한 · ecsLoad/ecsSave/syncNow · weeklySync · 보고 탭 · doGet) · appsscript.json(서울 · V8 · 웹 앱 도메인 내)
│   └─ src/  parse.js(정제 규칙, 순수 함수 — Apps Script와 공유) → app_core.js(상태 · 저장 · 엑셀 읽기) → app_ui.js(화면) → app_bind.js(이벤트, 마지막)
├─ tests/  run_all.sh · parse_test.js(규칙 수치) · ui_test.js(화면 · 저장소 판정) · adapter_test.js(가짜 Apps Script 화면 모드 · 열람자 잠금 · 서버 동기화) · gas_test.js(가짜 구글로 서버 실행 — 정제 수치 · 권한 · 저장 · 보고 탭 · 크기) · fixtures/weekly_anon.xlsx(익명화 주간회의, 검사 기준)
├─ tools/  parse_weekly.py(파이썬 검증 원형, 참고용)
├─ dist/index.html(빌드, git 제외) · releases/(버전별 사본)
├─ docs/구글세팅/  원격 세팅 가이드 v2(html) · Code_원격세팅용.gs · build_guide.py · mock_test.js(가짜 구글 환경 검사)
├─ gas/  (빌드 산출, git 제외) 00_parse.js · 01_app_core.js · Code.js · appsscript.json · index.html
└─ .github/workflows/  ci.yml(검사 → main이면 /dev 반영) · deploy.yml([운영 배포] 사람이 실행 · 되돌림 버전 번호)
```

| 모듈 | 하는 일 |
|---|---|
| parse.js | 시트 유형 A~E 인식 · 항목 분리 · 프로젝트/담당자/상태/사업영역 추출 · 표준명 사전 적용 · 예비 인력 · 팀 가동률 · KPI. **브라우저 · node · Apps Script에서 같은 파일** |
| app_core.js | `M.S` 상태(weeks · dict · overrides · settings · log) · **저장소 어댑터**(`M.store` = local: localStorage | gas: `google.script.run` → `ecsLoad`/`ecsSave`, v0.5) · `M.commit`(저장 뒤에만 성공 — gas는 `M.afterSave`로 서버 응답 뒤 문구) · 엑셀 → 그리드(ERP 제외, 날짜 셀 → YYYY-MM-DD) · 주차 스냅샷 |
| app_ui.js | 상단 바 · KPI 4 · 차트 2(막대 · 도넛 SVG) · 필터 · 탭(프로젝트 · 예비 · 파견(2차, 비활성) · 운영자) · 모달 |
| app_bind.js | 이벤트 위임 · 파일 올리기/끌어놓기 · 데모 · 사전 등록 · 다시 정제 · 보고용 7탭 엑셀 내보내기 |

---

## 5. 반드시 지킬 것
- **정제 규칙 수치는 검사로 고정** — `parse_test.js`: 유형 12/12 · 항목 235 · 매칭 91 · 미확인 3 · 타팀 12 · 예비 47/20 · R5 판정불가 · 미갱신 R1 R31 R7 · [고객사018] 5개 팀. 규칙을 바꾸면 수치도 같이 바꾸고 CHANGELOG에 이유를 적는다.
- **원문은 고치지 않는다(R7).** 요약만 만든다. 금액은 가린다(R11).
- **`parse.js`는 순수 함수.** DOM · localStorage · XLSX를 쓰지 않는다 — Apps Script에 그대로 올라가야 한다.
- **색은 `tokens.css` 변수만.** 이모지 아이콘 금지(인라인 SVG `ICON`). 한 화면에 `btn-primary`는 하나.
- **실명 · 실제 고객사명을 코드 · 문서 · 검사에 쓰지 않는다.** 검사 데이터는 익명화본(`[인력NN]` · `[고객사NN]`). `assemble.py`가 `tools/pii_names.txt`(있으면)와 대조한다.
- **판정은 화면이 아니라 저장소.** 검사는 버튼을 누른 뒤 `localStorage['ecs_map_v1']`(로컬) 또는 가짜 서버 저장소(`window.__srv.data`, adapter_test)를 본다.
- **서버(Apps Script) 규칙 (v0.6).** 앱 상태의 기준은 드라이브 `state.json`, 데이터 시트 탭은 사람이 보는 사본(권한 탭만 예외 — 접근 기준). 서버 함수는 맨 앞에서 `require_()`로 권한을 확인한다. 함수 이름(`setupAll` · `weeklySync` · `doGet` · `ecsLoad` · `ecsSave` · `syncNow`)과 **구글 권한 범위(스프레드시트 · 드라이브 · 트리거 · 이메일 주소)** 를 바꾸지 않는다 — 새 서비스(메일 · 캘린더 등)를 쓰면 소유자가 다시 승인할 때까지 수요일 자동 실행이 멈추므로 **먼저 사용자 승인**. 참고: 원격 1차 세팅 코드는 드라이브 **보기** 권한만 승인받았다 — v0.6 첫 반영 뒤 스냅샷 저장(드라이브 쓰기) 때문에 소유자가 편집기에서 `setupAll`을 한 번 실행해 **재승인**해야 한다(가이드 v3 「첫 반영」 단계). `parse.js` · `app_core.js`는 서버에서도 돌므로 맨 바깥(로드 시점)에서 DOM · localStorage를 쓰지 않는다.
- **저장은 어댑터로만.** `localStorage`를 직접 부르지 않는다 — `M.save` · `M.commit` · `M.afterSave`만 쓴다. 성공 문구를 저장 전에 띄우지 않는다.
- **"저장됐다"는 저장이 끝난 뒤에만.** 되돌릴 수 없는 동작은 `M.commit` 안에서.

## 6. 자주 쓰는 명령
```bash
cd build && python3 assemble.py --demo   # 데모 빌드(익명화 엑셀 내장) → dist/index.html
cd build && python3 assemble.py          # 데이터 없는 빌드(배포 · 강현주 차장 실제 엑셀용)
tests/run_all.sh                         # 전체 검사 — ALL PASS 여야 완료
node tests/parse_test.js                 # 규칙만
cd build && python3 assemble.py --gas && node ../tests/gas_test.js   # Apps Script 서버만
python3 -I tools/parse_weekly.py <엑셀> out   # 파이썬 원형으로 교차 확인
```

## 7. 회사 GitHub 이전 뒤 작업 방식 (준비 — 이전 전까지는 현행)
- **수정은 PR로만.** `main`에 직접 push하지 않는다(보호 규칙: PR · 검사 통과 필수). 작업 브랜치 → 2.2의 ①~④ → PR.
- **요청한 것만.** 차장님 요청 양식: [바꿀 화면] · [지금 모습] · [바꾸고 싶은 모습] · [건드리지 말 것]. 범위 밖은 PR 설명에 “제안”으로만 적는다.
- **실데이터 금지.** 실명 · 실제 고객사 · 원본 시트 내용을 코드 · PR · 이슈 · 대화에 붙이지 않는다. 검사는 익명화 fixtures만. 실데이터는 구글(데이터 시트 · 드라이브) 안에만 있다.
- **배포는 사람이.** Merge = 테스트 주소(/dev)만. 실제 주소(/exec)는 Actions의 [운영 배포]를 사람이 눌러야 한다. Claude는 [운영 배포]를 실행하지 않는다.
- **비밀값.** `CLASPRC_JSON` 등 Secret 값을 읽거나 출력 · 기록하지 않는다. `.clasprc.json`은 커밋 금지(.gitignore).
- **함수 이름 고정.** Apps Script의 `weeklySync`(수요일 트리거) · `doGet`(웹 앱)은 이름을 바꾸지 않는다.
