// 빠른 점검: 파일, JS 문법, 금지 도구 흔적, 외부 리소스 주소. 사용: node tools/check.js
const fs = require('fs'), path = require('path'), { ROOT } = require('./_lib');
let bad = 0; const fail = m => { bad++; console.log('✗ ' + m); }, pass = m => console.log('✓ ' + m);
const need = ['index.html', 'app.css', 'app.js', 'icons.js'];
need.forEach(f => fs.existsSync(path.join(ROOT, f)) ? pass('파일 있음 ' + f) : fail('파일 없음 ' + f));
for (const f of ['app.js', 'icons.js', ...fs.readdirSync(__dirname).filter(x => x.endsWith('.js')).map(x => 'tools/' + x)]) {
  try { new Function(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^#!.*/, '')); pass('문법 OK ' + f); }
  catch (e) { if (/require|module|__dirname/.test(e.message)) pass('문법 OK ' + f); else fail(`문법 오류 ${f}: ${e.message}`); }
}
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const ref of [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]))
  fs.existsSync(path.join(ROOT, ref)) ? pass('연결된 파일 ' + ref) : fail('없는 파일을 불러옴 ' + ref);
/<title>[^<]+<\/title>/.test(html) ? pass('title 있음') : fail('title 없음');
/name="viewport"/.test(html) ? pass('viewport 있음') : fail('viewport 없음');
// 이 프로젝트 규칙: 무료 도구만 (Blender, Python/NumPy, Poly Haven CC0, 직접 만든 SVG). ChatGPT 이미지 생성, Tripo 금지.
const BANNED = /\b(tripo(3d)?|openai|chatgpt|dall-?e|gpt-image|midjourney)\b/i;
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'shots' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(ROOT).concat(fs.existsSync(path.join(ROOT, '../assets')) ? walk(path.join(ROOT, '../assets')) : []);
let hit = 0;
for (const f of files) {
  if (f === __filename || /\.(png|jpe?g|webp|glb|blend)$/i.test(f) || /TOOLS\.md$/.test(f)) continue;
  const s = fs.readFileSync(f, 'utf8').replace(/<metadata>[\s\S]*?<\/metadata>/g, '');
  if (BANNED.test(s)) { hit++; fail('금지 도구 흔적: ' + path.relative(ROOT, f)); }
}
if (!hit) pass(`금지 도구 흔적 없음 (${files.length}개 파일)`);
const ext = [...new Set([...fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').matchAll(/https?:\/\/[^'"`\s)]+/g)].map(m => new URL(m[0]).host))];
ext.length ? console.log('· app.js가 부르는 외부 주소: ' + ext.join(', ')) : pass('app.js 외부 호출 없음');
console.log(bad ? `\n문제 ${bad}개` : '\n전부 통과'); process.exit(bad ? 1 : 0);
