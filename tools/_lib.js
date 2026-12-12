// 공용: 정적 서버 + Playwright 찾기 (외부 패키지 설치 없이 동작)
const http = require('http'), fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
function serve(port = 0) {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(p === '/favicon.ico' ? 204 : 404); return r.end(); }
      r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    }).listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}`, close: () => s.close() }));
  });
}
function playwright() {
  try { return require('playwright'); } catch (e) {}
  try { return require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); } catch (e) {}
  console.error('Playwright가 없어요. `npm i -D playwright && npx playwright install chromium` 후 다시 실행하세요.'); process.exit(2);
}
function chromeOpts() {
  for (const p of [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean))
    if (fs.existsSync(p)) return { executablePath: p };
  return {};
}
const ROUTES = ['home', 'mine', 'review', 'upload', 'board', 'profile', 'points', 'alerts', 'start', 'done'];
const VIEWPORTS = { desktop: { width: 1440, height: 1000 }, mobile: { width: 390, height: 844, isMobile: true, hasTouch: true } };
module.exports = { ROOT, serve, playwright, chromeOpts, ROUTES, VIEWPORTS };
