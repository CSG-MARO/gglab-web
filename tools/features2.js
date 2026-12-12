// 새 기능 검사: 리플레이 코드 올리기 → 링크로 리뷰 부탁 → (다른 기기) 가입 없이 리뷰 + 빠른 태그 → 답장 링크
//              → 댓글 가져오기 → 별점 → 상위 리뷰어 → 고칠 점 추적 → 판 체크 5번 → 해결 + 그래프
const { serve, playwright, chromeOpts } = require('./_lib');
(async () => {
  const srv = await serve(); const { chromium } = playwright();
  const b = await chromium.launch({ ...chromeOpts() });
  const errs = []; let ok = 0, bad = 0;
  const mk = async (vp) => { const c = await b.newContext({ viewport: vp }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); return p; };
  const A = await mk({ width: 1280, height: 900 }), B = await mk({ width: 390, height: 844 });
  const t = async (name, fn) => { try { await fn(); ok++; console.log('✓', name); } catch (e) { bad++; console.log('✗', name, '-', e.message.split('\n')[0]); } };
  const expect = (c, m) => { if (!c) throw Error(m); };
  let share, reply;
  await A.goto(srv.url + '/#home'); await A.waitForTimeout(300);
  await t('리플레이 코드만으로 올리기 + 친구에게 링크', async () => {
    await A.goto(srv.url + '/#upload'); await A.waitForTimeout(200);
    await A.click('[data-umode=code]');
    const btn = A.locator('#uf button.btn:not([type=button])');
    expect(await btn.isDisabled(), '코드 없이 켜짐');
    await A.fill('#codeIn', 'ab12c'); expect(await btn.isDisabled(), '5자리인데 켜짐');
    await A.fill('#codeIn', 'ab12cd'); expect(!(await btn.isDisabled()), '6자리인데 꺼짐');
    await A.click('[data-scope=friends]'); await A.click('#uf button.btn:not([type=button])');
    await A.waitForSelector('#shUrl', { timeout: 10000 });
    share = await A.inputValue('#shUrl'); expect(share.includes('#r='), '링크 모양');
    expect((await A.locator('main').innerText()).includes('AB12CD'), '코드 표시 안 됨');
  });
  await t('다른 기기: 가입 없이 링크 열고 태그로 댓글', async () => {
    await B.goto(share); await B.waitForSelector('#gName', { timeout: 10000 });
    const txt = await B.locator('main').innerText();
    expect(txt.includes('링크로 부탁한 리뷰') && txt.includes('AB12CD'), '리뷰 부탁 화면 아님');
    await B.fill('#gName', '친구힐러');
    await B.click('[data-qtag="포지션"]'); await B.click('[data-qtag="한타 진입"]');
    await B.click('#cf button.btn:not([type=button])'); await B.waitForTimeout(200);
    await B.click('#playBtn'); await B.waitForTimeout(1300); await B.click('#playBtn');
    await B.click('[data-cat="잘한 점"]'); await B.fill('#cmt', '첫 진입 좋았어요'); await B.click('#cf button.btn:not([type=button])'); await B.waitForTimeout(200);
    expect(await B.locator('.cmt').count() === 2, '댓글 수 ' + await B.locator('.cmt').count());
    expect((await B.locator('#cmts').innerText()).includes('#포지션'), '태그 안 보임');
    expect(await B.locator('[href="#board"]:has-text("게시판으로")').count() === 0, '게시판 링크가 보임');
  });
  await t('다른 기기: 답장 링크 만들기', async () => {
    await B.click('#replyBtn'); await B.waitForSelector('#rpUrl', { timeout: 10000 }); reply = await B.inputValue('#rpUrl');
    expect(reply.includes('#r=') && reply.length < 2000, '답장 링크 ' + reply.length);
  });
  await t('게시판에 링크 영상 안 섞임', async () => { await B.goto(srv.url + '/#board'); await B.waitForTimeout(300); expect(!(await B.locator('main').innerText()).includes('AB12CD'), '섞임'); });
  await t('답장 링크 붙여넣기 → 댓글 들어옴', async () => {
    await A.fill('#pf input', reply); await A.click('#pf button'); await A.waitForTimeout(800);
    const txt = await A.locator('#cmts').innerText();
    expect(txt.includes('친구힐러') && txt.includes('첫 진입 좋았어요') && txt.includes('#한타 진입'), '안 들어옴: ' + txt.slice(0, 100));
    await A.fill('#pf input', reply); await A.click('#pf button'); await A.waitForTimeout(800);
    expect(await A.locator('.cmt').count() === 2, '두 번 넣으면 중복 ' + await A.locator('.cmt').count());
  });
  await t('별점 → 상위 리뷰어', async () => {
    await A.click('[data-rate="친구힐러"][data-n="5"]'); await A.waitForTimeout(200);
    expect(await A.locator('[data-rate="친구힐러"][aria-pressed=true]').count() === 5, '별 5개 안 켜짐');
    await A.goto(srv.url + '/#board'); await A.waitForTimeout(300);
    const lead = await A.locator('.lead').allInnerTexts();
    expect(lead.some(x => x.includes('친구힐러')), '순위에 없음: ' + lead.join('|'));
  });
  await t('추적하기 → 홈에서 5판 체크 → 해결 + 그래프', async () => {
    await A.goto(srv.url + '/#review'); await A.waitForTimeout(300);
    await A.click('[data-track]'); await A.waitForTimeout(200);
    expect((await A.locator('#cmts').innerText()).includes('추적 중'), '추적 표시 없음');
    await A.goto(srv.url + '/#home'); await A.waitForTimeout(300);
    const n0 = await A.evaluate(() => JSON.parse(localStorage.getItem('gglab.v1')).games.length);
    for (let i = 0; i < 5; i++) {
      const id = await A.evaluate(() => { const s = JSON.parse(localStorage.getItem('gglab.v1')); return s.fixes.find(f => f.title.includes('포지션')).id; });
      if (i < 4) { await A.click(`#gf label:has(input[name="${id}"][value="1"])`); await A.click('#gf button'); await A.waitForTimeout(200); }
      else { await A.click(`#gf label:has(input[name="${id}"][value="1"])`); await A.click(`#gf label:has(input[name="f1"][value="0"])`); await A.click('#gf button'); await A.waitForTimeout(200); }
    }
    const s = await A.evaluate(() => JSON.parse(localStorage.getItem('gglab.v1')));
    const f = s.fixes.find(f => f.title.includes('포지션'));
    expect(f.done, '해결 안 됨 ' + JSON.stringify(f.log)); expect(s.games.length === n0 + 5, '판 기록 수');
    expect(s.fixes.find(x => x.id === 'f1').log.slice(-1)[0] === 0, 'f1 기록');
    await A.goto(srv.url + '/#profile'); await A.waitForTimeout(300);
    expect(await A.locator('.gchart path').count() >= 9, '그래프 막대 ' + await A.locator('.gchart path').count());
    expect((await A.locator('main').innerText()).includes('해결'), '해결 표시');
  });
  await t('깨진 링크는 안전하게 거절', async () => { await B.goto(srv.url + '/#r=1AAAA'); await B.waitForTimeout(600); expect(!B.url().includes('#r='), '그대로 멈춤'); });
  await A.goto(srv.url + '/#home'); await A.waitForTimeout(300); await A.screenshot({ path: 'tools/shots/f2-home.png', fullPage: true });
  await A.goto(srv.url + '/#profile'); await A.waitForTimeout(300); await A.screenshot({ path: 'tools/shots/f2-profile.png', fullPage: true });
  await B.goto(share); await B.waitForTimeout(600); await B.screenshot({ path: 'tools/shots/f2-friend-mobile.png', fullPage: true });
  console.log(errs.length ? '콘솔 오류: ' + errs.join(' | ') : '\n콘솔 오류 없음');
  console.log(`\n${ok}/${ok + bad} 통과`); await b.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0);
})();
