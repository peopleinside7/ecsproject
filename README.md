# ECS 인력 가동 맵 (전사 프로젝트 & 인력 가동 대시보드)

ECS텔레콤 인사팀 — 팀장 12명의 주간회의 구글시트(양식 그대로)를 매주 자동 정제해 프로젝트 투입 현황과 예비(가용) 인력을 한 화면에 보여 주는 대시보드.

- 기획서: `docs/` (PRD v1.1 HTML)
- 작업 규칙: `CLAUDE.md` · 변경 이력: `CHANGELOG.md`
- 현재 단계: **v0.1.x 로컬 프로토타입** (엑셀 올리기 → 브라우저 저장). 다음 단계: Apps Script로 보고용 시트 7탭 + 웹앱 배포.

## 써 보기
1. `releases/ECS_MAP_<버전>_demo.html`을 더블클릭 → [데모 데이터로 보기] (익명화 주간회의 내장)
2. 또는 주간회의 엑셀(.xlsx)을 화면에 끌어다 놓기 → 주차 스냅샷 저장
3. 탭: 프로젝트 · 예비 인력 · 운영자(표준명 사전 · 오류 · 보고용 내보내기)

## 개발
```bash
cd build && python3 assemble.py --demo   # 빌드
tests/run_all.sh                         # 검사 (ALL PASS 필수)
```
실명 · 실제 고객사명은 코드 · 검사 데이터에 넣지 않는다(익명화본만).

## 웹 테스트 배포 (Vercel)
`vercel.json` — `build/VERSION`의 데모 빌드(`releases/ECS_MAP_<버전>_demo.html`) 한 장만 `dist/index.html`로 올린다. 문서 · 엑셀 등 다른 파일은 공개되지 않는다. main에 push하면 자동 배포.

## 구글 운영 전환 (준비 중)
- 원격 세팅 가이드 v2: `docs/구글세팅/ECS_MAP_원격세팅가이드_v2.html` — 1차 구글 세팅(원본 시트 · 데이터 시트 · Apps Script · 웹 앱), 2차 회사 GitHub 이전 · 자동 배포 · Claude(회사 Team) 연결
- v0.6부터 `build/gas/Code.js`(서버)와 `assemble.py --gas`가 Apps Script 프로젝트 파일을 만든다. GitHub Actions: `검사`(PR · main, 변수 `SCRIPT_ID`가 있으면 /dev 반영) · `운영 배포`(사람이 실행). 필요: Secret `CLASPRC_JSON`, 변수 `SCRIPT_ID` · `DEPLOYMENT_ID` (원격 2차 · 가이드 24단계)
- 1차 세팅 코드 `docs/구글세팅/Code_원격세팅용.gs` 검사: `node docs/구글세팅/mock_test.js docs/구글세팅/Code_원격세팅용.gs`
- Vercel 테스트 배포는 운영 전환 때 정리한다.
