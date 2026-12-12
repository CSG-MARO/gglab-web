// 화면 흐름 점검: 데스크톱(1440) + 폰(390)에서 모든 화면과 주요 동작을 돌리고 콘솔 오류를 모아요.
// 사용: node tools/flow.js            (스크린샷은 tools/shots/ 에 저장)
//       node tools/flow.js --only=mobile
const path = require('path'), fs = require('fs');
const { serve, playwright, chromeOpts, ROUTES, VIEWPORTS } = require('./_lib');
const only = (process.argv.find(a => a.startsWith('--only=')) || '').split('=')[1];
const OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const results = [];
const step = async (vp, name, fn) => { try { await fn(); results.push([vp, name, true]); } catch (e) { results.push([vp, name, false, e.message.split('\n')[0]]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };

(async () => {
  const srv = await serve(), { chromium } = playwright(), b = await chromium.launch(chromeOpts());
  const errors = [];
  for (const [vp, opts] of Object.entries(VIEWPORTS)) {
    if (only && only !== vp) continue;
    const ctx = await b.newContext({ viewport: { width: opts.width, height: opts.height }, isMobile: !!opts.isMobile, hasTouch: !!opts.hasTouch });
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(`[${vp}] 페이지 오류: ${e.message}`));
    p.on('console', m => m.type() === 'error' && errors.push(`[${vp}] 콘솔: ${m.text()}`));
    const go = async r => { await p.goto(`${srv.url}/#${r}`); await p.waitForTimeout(250); };
    await go('home'); await p.evaluate(() => localStorage.clear());

    for (const r of ROUTES) await step(vp, `화면 열기 #${r}`, async () => {
      await go(r);
      expect(await p.locator('#app').innerText() !== '', '빈 화면');
      const w = await p.evaluate(() => document.documentElement.scrollWidth);
      expect(w <= opts.width + 1, `가로로 넘침 ${w}px`);
      await p.screenshot({ path: path.join(OUT, `${vp}-${r}.png`), fullPage: vp === 'desktop' });
    });

    await step(vp, '홈: 이해했어요 누르기', async () => {
      await go('home'); const n = await p.locator('[data-ack]').count(); expect(n > 0, '버튼 없음');
      await p.locator('[data-ack]').first().click(); expect(await p.locator('[data-ack]').count() === n - 1, '눌러도 그대로');
    });
    await step(vp, '리뷰: 마커 누르면 그 시점으로', async () => {
      await go('review'); await p.locator('.mk').nth(1).click();
      expect((await p.locator('#tNow').innerText()) !== '00:00', '시간이 안 바뀜');
    });
    await step(vp, '리뷰: 재생 버튼', async () => {
      const t0 = await p.locator('#tNow').innerText(); await p.click('#playBtn'); await p.waitForTimeout(1300); await p.click('#playBtn');
      expect((await p.locator('#tNow').innerText()) !== t0, '재생해도 시간이 그대로');
    });
    await step(vp, '리뷰: 드로잉 + 댓글 저장', async () => {
      await p.locator('#cv').scrollIntoViewIfNeeded(); const cv = await p.locator('#cv').boundingBox();
      await p.mouse.move(cv.x + 40, cv.y + 40); await p.mouse.down(); await p.mouse.move(cv.x + 120, cv.y + 90, { steps: 4 }); await p.mouse.up();
      await p.fill('#cmt', '점검용 댓글'); await p.locator('#cf button:not([type=button])').click();
      expect(await p.locator('.cmt', { hasText: '점검용 댓글' }).count() === 1, '댓글이 안 보임');
      expect(await p.locator('.cmt', { hasText: '점검용 댓글' }).locator('.tag', { hasText: '드로잉' }).count() === 1, '드로잉이 같이 저장 안 됨');
    });
    await step(vp, '게시판: 역할 거르기', async () => {
      await go('board'); const all = await p.locator('.req').count();
      await p.click('[data-role="지원"]'); const sup = await p.locator('.req').count();
      expect(sup > 0 && sup < all, `전체 ${all}, 지원 ${sup}`);
    });
    await step(vp, '게시판 → 리뷰 보내기 → 포인트 적립', async () => {
      await go('board'); await p.click('[data-role="전체"]'); const before = parseInt(await p.locator('#ptsTop').innerText());
      await p.locator('a[data-go="b3"]').click(); await p.waitForTimeout(200);
      expect(await p.locator('#submitRv').isDisabled(), '댓글 없이도 보낼 수 있음');
      for (const c of ['고칠 점', '잘한 점', '다음 목표']) { await p.click(`[data-cat="${c}"]`); await p.fill('#cmt', c + ' 점검'); await p.locator('#cf button:not([type=button])').click(); }
      await p.click('#submitRv'); await p.waitForURL(/#done/); await p.locator('h1', { hasText: '리뷰를 보냈어요' }).waitFor();
      const after = parseInt(await p.locator('#ptsTop').innerText());
      expect(after === before + 15, `${before}P → ${after}P (15P 기대)`);
      await p.screenshot({ path: path.join(OUT, `${vp}-done.png`), fullPage: vp === 'desktop' });
    });
    await step(vp, '포인트: 사용하기', async () => {
      await go('points'); const before = parseInt(await p.locator('#ptsTop').innerText());
      await p.locator('[data-buy="0"]').click(); expect(parseInt(await p.locator('#ptsTop').innerText()) === before - 30, '차감 안 됨');
    });
    await step(vp, '업로드: 파일 고르면 올리기 → 리뷰 화면', async () => {
      await go('upload'); expect(await p.locator('#uf button.btn:not([type=button])').isDisabled(), '파일 없이 켜져 있음');
      await p.setInputFiles('#file', { name: 'test.webm', mimeType: 'video/webm', buffer: Buffer.from([0x1a, 0x45, 0xdf, 0xa3]) });
      await p.waitForTimeout(300); await p.locator('#uf button.btn:not([type=button])').click(); await p.waitForURL(/#review/);
      await p.waitForTimeout(200); expect(await p.locator('video#vid').count() === 1, '영상 플레이어 없음 (주소 ' + p.url().split('#')[1] + ', 영상 수 ' + await p.evaluate(() => JSON.parse(localStorage.getItem('gglab.v1')).videos.length) + ')');
    });
    await step(vp, '알림: 모두 읽음', async () => {
      await go('alerts'); await p.click('[data-readall]'); expect((await p.locator('#bellDot, .bell .dot').first().innerText()).trim() === '', '배지가 남음');
    });
    await step(vp, '시작하기: 3단계 끝까지', async () => {
      await go('start'); await p.locator('[data-ostep="1"]').first().click();
      await p.click('[data-orole="탱커"]'); await p.click('[data-ostep="1"]:not([disabled])');
      await p.click('[data-ohero="라인하르트"]'); await p.click('[data-ostep="1"]:not([disabled])');
      await p.click('[data-ofinish]'); await p.waitForURL(/#home/);
    });
    await ctx.close();
  }
  await b.close(); srv.close();
  const failed = results.filter(r => !r[2]);
  for (const [vp, n, ok, m] of results) console.log(`${ok ? '✓' : '✗'} [${vp}] ${n}${m ? ' — ' + m : ''}`);
  // 브라우저가 자동으로 부르는 favicon 404 같은 잡음은 빼요.
  const real = errors.filter(e => !/favicon|ERR_|status of 404/.test(e) || /\.js|\.css/.test(e));
  console.log(real.length ? '\n콘솔 오류:\n' + real.join('\n') : '\n콘솔 오류 없음');
  console.log(`\n${results.length - failed.length}/${results.length} 통과 · 스크린샷: ${path.relative(process.cwd(), OUT)}/`);
  process.exit(failed.length || real.length ? 1 : 0);
})();
