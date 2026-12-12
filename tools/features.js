// 실제 기능 검사: 가입/로그인, 영상 새로고침 유지, AI 사망 장면 찾기
// 사용: node tools/features.js [테스트영상.webm]  (영상: 회색 구간 12~16초, 28~31초)
const fs = require('fs');
const { serve, playwright, chromeOpts } = require('./_lib');
const VID = process.argv[2] || '/tmp/vt/gray.webm';
(async () => {
  const srv = await serve(); const { chromium } = playwright();
  const b = await chromium.launch({ ...chromeOpts(), args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(); const errs = []; let ok = 0, bad = 0;
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const t = async (name, fn) => { try { await fn(); ok++; console.log('✓', name); } catch (e) { bad++; console.log('✗', name, '-', e.message); } };
  const go = async r => { await p.goto(`${srv.url}/#${r}`); await p.waitForTimeout(300); };
  const txt = () => p.locator('main').innerText();
  await go('login');
  await t('가입', async () => {
    await p.fill('#lf input[name=name]', '테스트탱커'); await p.fill('#lf input[name=pw]', 'test-pw-123');
    await p.click('#lf button'); await p.waitForFunction(() => !location.hash.includes('login'), null, { timeout: 15000 });
    if (!(await p.locator('#acct').innerText()).includes('테스트탱커')) throw Error('상단에 닉네임 없음');
  });
  await t('비밀번호 저장 안 함 (해시만)', async () => {
    const raw = await p.evaluate(() => localStorage.getItem('gglab.accounts'));
    if (raw.includes('test-pw-123')) throw Error('비밀번호가 그대로 저장됨');
  });
  let vid;
  await t('영상 올리기 → AI 분석', async () => {
    await go('upload'); await p.setInputFiles('#file', VID);
    await p.click('#uf button.btn:not([type=button])'); await p.waitForTimeout(500);
    await p.waitForFunction(() => location.hash === '#review'); vid = '#review';
    await p.waitForSelector('text=AI 분석 끝', { timeout: 120000 });
    const s = await p.evaluate(() => { const st = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('gglab.v1.')))); const v = st.videos.find(v => v.ai && v.ai.state === 'done'); return { n: v.ai.n, ts: st.comments ? null : null, v }; });
    const ts = await p.evaluate(() => { const k = Object.keys(localStorage).find(k => k.startsWith('gglab.v1.')); return JSON.parse(localStorage.getItem(k)).comments.filter(c => c.auto).map(c => c.s); });
    console.log('   후보:', s.n, '곳 · 시점', [...new Set(ts)].join(', '));
    if (s.n !== 2) throw Error('후보 수 ' + s.n + ' (기대 2)');
  });
  await t('새로고침해도 영상 남음', async () => {
    await p.reload(); await p.waitForTimeout(1500);
    const ok = await p.evaluate(() => { const v = document.querySelector('video'); return v && v.src.startsWith('blob:') && v.readyState >= 1; });
    if (!ok) throw Error('영상이 안 불러와짐: ' + (await txt()).slice(0, 120));
  });
  await t('"사망 장면 아니에요" 지우기', async () => {
    const n0 = await p.locator('[data-aidel]').count(); await p.locator('[data-aidel]').first().click(); await p.waitForTimeout(300);
    if (await p.locator('[data-aidel]').count() !== n0 - 1) throw Error('안 지워짐');
  });
  await t('로그아웃 → 다시 로그인하면 데이터 그대로', async () => {
    await go('profile'); await p.click('[data-logout]'); await p.waitForTimeout(400);
    if (!(await p.locator('#acct').innerText()).includes('로그인')) throw Error('로그아웃 안 됨');
    await go('login'); await p.click('[data-ltab=login]'); await p.waitForTimeout(200);
    await p.fill('#lf input[name=name]', '테스트탱커'); await p.fill('#lf input[name=pw]', '틀린비번');
    await p.click('#lf button'); await p.waitForSelector('[role=alert]', { timeout: 15000 });
    await p.fill('#lf input[name=pw]', 'test-pw-123'); await p.click('#lf button');
    await p.waitForFunction(() => !location.hash.includes('login'), null, { timeout: 15000 });
    await p.goto(`${srv.url}/${vid}`); await p.waitForTimeout(1500);
    if (!(await txt()).includes('AI 분석 끝')) throw Error('올린 영상이 안 보임');
  });
  await p.screenshot({ path: 'tools/shots/features-review.png' });
  console.log(errs.length ? '콘솔 오류: ' + errs.join(' | ') : '\n콘솔 오류 없음');
  console.log(`\n${ok}/${ok + bad} 통과`); await b.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0);
})();
