# GG랩 개발 도구

사이트 폴더(`gglab/site`)에서 실행해요. 필요한 것: Node 18+, Playwright(+ Chromium 또는 Chrome).
처음 한 번: `npm i -D playwright && npx playwright install chromium`

| 명령 | 하는 일 |
|---|---|
| `node tools/check.js` | 파일·JS 문법·연결 파일·금지 도구 흔적을 빠르게 점검 |
| `node tools/flow.js` | 데스크톱(1440)과 폰(390)에서 모든 화면을 열고 주요 동작 12가지를 직접 눌러 보고, 콘솔 오류와 가로 넘침을 잡아요. 스크린샷은 `tools/shots/` |
| `node tools/flow.js --only=mobile` | 폰 화면만 |
| `python3 tools/build_icons.py` | `gglab/assets/*.svg`(B 네온 라인)로 `icons.js`를 다시 만들어요. 아이콘을 바꾸면 이것만 돌리면 돼요 |
| `node tools/board.js` | `tools/shots/` 스크린샷을 한 장으로 모아 `board.html`, `board.png` 생성 |

Chrome 위치가 다르면 `CHROME_PATH=/경로/chrome node tools/flow.js`.

## 이 프로젝트에서 쓰는 도구 (무료만)
- Blender (3D, 굽기), Python·NumPy (절차 생성), Poly Haven (CC0 재질·HDRI), 직접 만든 SVG
- 쓰지 않음: ChatGPT 이미지 생성, Tripo. `check.js`가 이 이름들이 사이트 파일에 들어가면 실패로 표시해요.
