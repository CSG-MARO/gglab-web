// GG랩 녹화기: 화면 쪽
// 최근 장면 보관 방식: 같은 화면을 녹화기 2개로 엇갈려 녹화해요.
// 각 녹화기는 "저장 길이 × 2"마다 처음부터 다시 시작하고, 둘은 "저장 길이"만큼 시차를 둬요.
// 그래서 언제 저장을 눌러도 둘 중 하나는 보통 "저장 길이"~"저장 길이 × 2"초를 들고 있어요.
const $ = id => document.getElementById(id);
const S = { stream: null, slots: [null, null], timer: null, buf: 30, quality: 720, auto: false, saving: false, det: null, startedAt: 0 };
const MIME = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || 'video/webm';

function say(text, err) { const m = $('msg'); m.textContent = text; m.className = 'msg' + (err ? ' err' : ''); }
function setStatus(on) {
  $('status').className = 'status ' + (on ? 'on' : 'off');
  $('status').querySelector('span').textContent = on ? '녹화 중' : '꺼짐';
  $('toggle').textContent = on ? '녹화 끄기' : '녹화 시작';
  $('toggle').classList.toggle('stop', on);
  $('saveNow').disabled = !on;
}

/* 녹화 한 토막: 시작 시각, 받은 조각, 멈추면 Blob 을 돌려주는 finish() */
function session(stream) {
  const chunks = [];
  const mr = new MediaRecorder(stream, { mimeType: MIME, videoBitsPerSecond: S.quality >= 1080 ? 8000000 : 4000000 });
  const stopped = new Promise(ok => { mr.onstop = ok; });
  mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  mr.start(1000);
  const t0 = performance.now();
  return {
    age: () => (performance.now() - t0) / 1000,
    async finish() { if (mr.state !== 'inactive') mr.stop(); await stopped; return new Blob(chunks, { type: 'video/webm' }); },
    drop() { if (mr.state !== 'inactive') mr.stop(); }
  };
}

function tick() {
  const max = S.buf * 2, since = (performance.now() - S.startedAt) / 1000;
  // 두 번째 녹화기는 첫 녹화기보다 "저장 길이"만큼 늦게 시작
  if (!S.slots[1] && since >= S.buf) S.slots[1] = session(S.stream);
  // 오래된 녹화기는 다시 시작하되, 다른 쪽이 이미 "저장 길이"만큼 들고 있을 때만 (그래야 빈틈이 없어요)
  S.slots.forEach((s, i) => {
    const other = S.slots[1 - i];
    if (s && s.age() >= max && other && other.age() >= S.buf) { s.drop(); S.slots[i] = session(S.stream); }
  });
}

async function start() {
  const h = S.quality >= 1080 ? 1080 : 720;
  const video = { frameRate: { ideal: 30, max: 30 }, height: { max: h }, width: { max: Math.round(h * 16 / 9) } };
  let noSound = false;
  try {
    // 윈도우에서는 컴퓨터 소리(게임 소리)도 같이 녹음
    S.stream = await navigator.mediaDevices.getDisplayMedia({ video, audio: window.gg.platform === 'win32' });
  } catch (e) {
    try { S.stream = await navigator.mediaDevices.getDisplayMedia({ video, audio: false }); noSound = true; } // 소리 없이라도 다시 시도
    catch (e2) { say('화면 녹화를 시작하지 못했어요: ' + (e2 && e2.message || e2), true); return; }
  }
  S.stream.getVideoTracks()[0].addEventListener('ended', stop);
  S.startedAt = performance.now();
  S.slots = [session(S.stream), null];
  S.timer = setInterval(tick, 500);
  setStatus(true);
  say(`녹화 중이에요. 단축키를 누르면 최근 약 ${S.buf}초가 저장돼요.` + (noSound ? ' (소리는 녹음이 안 돼서 화면만 녹화해요)' : ''));
  if (S.auto) startDetect();
}

function stop() {
  clearInterval(S.timer); S.timer = null;
  stopDetect();
  S.slots.forEach(s => s && s.drop()); S.slots = [null, null];
  if (S.stream) S.stream.getTracks().forEach(t => t.stop());
  S.stream = null;
  setStatus(false);
  say('녹화를 껐어요.');
}

/* 방금 장면 저장: 더 오래 녹화한 쪽을 꺼내 파일로 만들고, 그 자리는 새로 녹화 시작 */
async function saveNow(reason = 'key') {
  if (!S.stream || S.saving) return;
  S.saving = true;
  try {
    const i = S.slots[1] && S.slots[1].age() > S.slots[0].age() ? 1 : 0;
    const s = S.slots[i], dur = s.age();
    S.slots[i] = session(S.stream);
    if (dur < 3) { say('녹화한 지 너무 얼마 안 돼서 저장할 장면이 없어요.', true); return; }
    let blob = await s.finish();
    blob = await window.ysFixWebmDuration(blob, Math.round(dur * 1000), { logger: false }); // 영상 길이 정보를 채워서 앞뒤로 넘겨 볼 수 있게
    const { name } = await window.gg.saveClip(await blob.arrayBuffer(), 'webm', reason);
    say(`${reason === 'auto' ? '죽은 장면' : '방금 장면'} 저장했어요 (${Math.round(dur)}초) · ${name}`);
    refreshClips();
  } catch (e) {
    say('저장하지 못했어요: ' + (e && e.message || e), true);
  } finally { S.saving = false; }
}

/* 죽음 자동 감지 (실험): GG랩 사이트의 사망 장면 찾기와 같은 방식.
   0.5초마다 화면을 아주 작게 찍어서 채도(색의 진함)를 재고, 평소보다 확 빠지면 죽은 걸로 봐요.
   죽은 직후 장면도 담기도록 5초 기다렸다가 저장해요. */
function startDetect() {
  if (!S.stream || S.det) return;
  const v = $('preview'); v.srcObject = S.stream; v.play().catch(() => {});
  const W = 96, H = 54, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  const hist = []; let run = 0, cool = 0;
  S.det = setInterval(() => {
    if (v.readyState < 2) return;
    g.drawImage(v, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data; let s = 0, l = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); s += mx ? (mx - mn) / mx : 0; l += mx; n++; }
    s /= n; l = l / n / 255;
    const sorted = hist.slice().sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)] || 0;
    const low = hist.length >= 20 && med >= 0.08 && s < med * 0.4 && l > 0.06;
    if (!low) { hist.push(s); if (hist.length > 120) hist.shift(); } // 평소 색 기준은 최근 1분
    run = low ? run + 1 : 0;
    if (cool > 0) cool--;
    if (run === 2 && cool === 0) { cool = 30; say('죽은 것 같아요. 5초 뒤 저장할게요…'); setTimeout(() => saveNow('auto'), 5000); }
  }, 500);
}
function stopDetect() { clearInterval(S.det); S.det = null; const v = $('preview'); v.pause(); v.srcObject = null; }

async function refreshClips() {
  const items = await window.gg.listClips(), ul = $('clips');
  ul.innerHTML = '';
  if (!items.length) { ul.innerHTML = '<li class="empty">아직 없어요</li>'; return; }
  items.forEach(it => {
    const li = document.createElement('li'), sp = document.createElement('span'), a = document.createElement('a');
    sp.textContent = it.name; sp.title = it.name;
    a.textContent = `${(it.size / 1048576).toFixed(1)}MB · 보기`;
    a.onclick = () => window.gg.showClip(it.name);
    li.append(sp, a); ul.append(li);
  });
}

async function init() {
  const st = await window.gg.getSettings();
  S.buf = +st.buf || 30; S.quality = +st.quality || 720; S.auto = !!st.auto;
  $('buf').value = String(S.buf); $('quality').value = String(S.quality); $('auto').checked = S.auto;
  $('hotkey').value = st.hotkey || 'F9'; $('hotkeyLabel').textContent = st.hotkey || 'F9';

  $('toggle').onclick = () => (S.stream ? stop() : start());
  $('saveNow').onclick = () => saveNow('key');
  window.gg.onHotkey(() => saveNow('key'));
  const restartIfOn = () => { if (S.stream) { stop(); start(); } };
  $('buf').onchange = e => { S.buf = +e.target.value; window.gg.setSettings({ buf: S.buf }); restartIfOn(); };
  $('quality').onchange = e => { S.quality = +e.target.value; window.gg.setSettings({ quality: S.quality }); restartIfOn(); };
  $('auto').onchange = e => { S.auto = e.target.checked; window.gg.setSettings({ auto: S.auto }); S.auto ? startDetect() : stopDetect(); };
  $('hotkey').onchange = async e => {
    const r = await window.gg.setHotkey(e.target.value);
    $('hotkeyLabel').textContent = r.hotkey; e.target.value = r.hotkey;
    if (!r.ok) say('그 단축키는 다른 프로그램이 쓰고 있어요. 다른 걸 골라주세요.', true);
  };
  $('openFolder').onclick = () => window.gg.showClip();
  $('openSite').onclick = () => window.gg.openGGLab();
  refreshClips();
}
init();
