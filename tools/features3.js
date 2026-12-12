// 편의 기능 검사: 사망 장면만 자르기 (실제 녹화) + 리뷰 한 줄 요약 · PC와 폰
// 사용: node tools/features3.js [회색 구간 12~16초, 28~31초가 있는 40초 영상]
const { serve, playwright, chromeOpts } = require('./_lib');
const VID = process.argv[2] || '/tmp/vt/gray.webm';
(async () => {
  const srv = await serve(); const { chromium } = playwright();
  const b = await chromium.launch({ ...chromeOpts(), args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = []; let ok = 0, bad = 0;
  const t = async (name, fn) => { try { await fn(); ok++; console.log('✓', name); } catch (e) { bad++; console.log('✗', name, '-', e.message.split('\n')[0]); } };
  const expect = (c, m) => { if (!c) throw Error(m); };
  for (const [tag, vp] of [['pc', { width: 1280, height: 900 }], ['mobile', { width: 390, height: 844, isMobile: true, hasTouch: true }]]) {
    const p = await (await b.newContext({ viewport: vp, isMobile: vp.isMobile, hasTouch: vp.hasTouch })).newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await t(`[${tag}] 리뷰 한 줄 요약`, async () => {
      await p.goto(srv.url + '/#review'); await p.waitForTimeout(400);
      const box = p.locator('.sumbox'); expect(await box.count() === 1, '요약 없음');
      const rows = await box.locator('.sumrow').allInnerTexts();
      console.log('   ', (await box.locator('p').innerText()), '|', rows.map(r => r.replace(/\s+/g, ' ')).join(' / '));
      expect(rows.length === 3 && rows[0].includes('한타 진입'), '1위가 한타 진입 아님');
      await box.locator('.sumrow').first().click(); await p.waitForTimeout(300);
      expect(await p.locator('.cmt.cur').count() === 1, '장면 이동 안 됨');
      await p.screenshot({ path: `tools/shots/f3-summary-${tag}.png`, fullPage: tag === 'mobile' });
    });
    await t(`[${tag}] 사망 장면만 자르기`, async () => {
      await p.goto(srv.url + '/#upload'); await p.waitForTimeout(200);
      await p.setInputFiles('#file', VID); await p.waitForTimeout(500);
      await p.click('#uf button.btn:not([type=button])');
      await p.waitForSelector('[data-clip]', { timeout: 120000 });
      await p.click('[data-clip]');
      await p.waitForSelector('#clipProg', { timeout: 5000 });
      await p.waitForSelector('text=사망 장면 2개만 잘라 만든 영상이에요', { timeout: 120000 });
      const info = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('gglab.v1')); const v = s.videos.find(v => v.kind === 'clip'); return { len: v.len, clips: v.clips, marks: s.comments.filter(c => c.vid === v.id).map(c => c.s), board: !!s.board[v.id] }; });
      console.log('    잘라 낸 구간', JSON.stringify(info.clips), '· 길이', info.len, '초 · 표시', info.marks.join(','));
      expect(info.len >= 24 && info.len <= 28 && info.marks.length === 2 && info.board, '결과 이상');
      await p.waitForTimeout(800);
      const st = await p.evaluate(async () => { const v = document.querySelector('#vid'); if (!v) return null; v.currentTime = 20; await new Promise(r => { v.onseeked = r; setTimeout(r, 3000); }); const c = document.createElement('canvas'); c.width = 32; c.height = 18; const g = c.getContext('2d'); g.drawImage(v, 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return { t: v.currentTime, bright: s / (d.length / 4) / 3, w: v.videoWidth }; });
      console.log('    재생 확인', JSON.stringify(st));
      expect(st && st.w > 0 && st.bright > 10 && Math.abs(st.t - 20) < 1.5, '잘라 낸 영상이 안 보이거나 이동 안 됨');
      await p.screenshot({ path: `tools/shots/f3-clip-${tag}.png`, fullPage: tag === 'mobile' });
      await p.goto(srv.url + '/#board'); await p.waitForTimeout(300);
      expect((await p.locator('main').innerText()).includes('사망 장면만'), '게시판에 없음');
    });
  }
  console.log(errs.length ? '콘솔 오류: ' + errs.join(' | ') : '\n콘솔 오류 없음');
  console.log(`\n${ok}/${ok + bad} 통과`); await b.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0);
})();
