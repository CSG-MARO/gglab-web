// 스크린샷 보드: tools/shots/ 의 화면을 한 장에 모아 board.html 과 board.png 로 만들어요.
// 사용: node tools/flow.js && node tools/board.js
const path = require('path'), fs = require('fs');
const { playwright, chromeOpts, ROUTES } = require('./_lib');
const SHOTS = path.join(__dirname, 'shots');
const NAMES = { home: '홈', review: '영상 리뷰', upload: '업로드', board: '리뷰 요청 게시판', profile: '프로필', points: '포인트', alerts: '알림', start: '시작하기', done: '리뷰 완료' };
if (!fs.existsSync(SHOTS)) { console.error('먼저 node tools/flow.js 를 돌려 주세요.'); process.exit(1); }
const img = f => fs.existsSync(path.join(SHOTS, f)) ? `data:image/png;base64,${fs.readFileSync(path.join(SHOTS, f)).toString('base64')}` : '';
const when = new Date().toLocaleString('ko-KR');
const rows = ROUTES.map(r => {
  const d = img(`desktop-${r}.png`), m = img(`mobile-${r}.png`);
  if (!d && !m) return '';
  return `<section><h2>${NAMES[r]} <small>#${r}</small></h2><div class="row">${d ? `<figure class="d"><img src="${d}"><figcaption>데스크톱 1440</figcaption></figure>` : ''}${m ? `<figure class="m"><img src="${m}"><figcaption>폰 390</figcaption></figure>` : ''}</div></section>`;
}).join('');
const html = `<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><title>GG랩 화면 보드</title>
<style>body{margin:0;background:#070B16;color:#EAF0FF;font:15px/1.5 'Noto Sans KR',system-ui,sans-serif;padding:32px}
h1{margin:0 0 4px;font-size:28px}h1 b{color:#FF7A1A}.sub{color:#9AA8C7;margin:0 0 28px}
section{margin-bottom:36px}h2{font-size:18px;margin:0 0 10px}h2 small{color:#7D89A3;font-weight:400}
.row{display:flex;gap:20px;align-items:flex-start}figure{margin:0;background:#0D1426;box-shadow:inset 0 0 0 1px rgba(76,201,255,.3);padding:8px}
.d{flex:0 0 1000px}.m{flex:0 0 300px}img{width:100%;display:block}figcaption{color:#9AA8C7;font-size:13px;padding-top:6px}</style>
<h1><b>GG</b>랩 화면 보드</h1><p class="sub">${when} 기준 · tools/flow.js 결과</p>${rows}</html>`;
fs.writeFileSync(path.join(__dirname, 'board.html'), html);
(async () => {
  const { chromium } = playwright(), b = await chromium.launch(chromeOpts());
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  await p.setContent(html); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(__dirname, 'board.png'), fullPage: true });
  await b.close(); console.log('만들었어요: tools/board.html, tools/board.png');
})();
