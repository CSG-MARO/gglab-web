/* GG랩 데이터 계층
   지금은 서버 없이 이 기기(브라우저)에만 저장해요.
   나중에 서버를 붙일 때는 이 파일의 Auth / Data / Videos 함수 안쪽만 서버 호출로 바꾸면 돼요.
   화면 코드(app.js)는 이 함수들만 불러요. */
(function () {
  const ACC = 'gglab.accounts', SES = 'gglab.session';
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  async function hash(pw, salt) {
    const enc = new TextEncoder();
    const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, k, 256));
  }

  /* 계정: 닉네임 + 비밀번호. 비밀번호는 그대로 저장하지 않고 PBKDF2로 바꿔서 저장해요. */
  const Auth = {
    current() { const id = read(SES, null), a = read(ACC, {}); return id && a[id] ? { id, name: a[id].name } : null; },
    async signup(name, pw) {
      name = String(name || '').trim();
      if (name.length < 2 || name.length > 12) throw '닉네임은 2~12자로 지어 주세요';
      if (String(pw || '').length < 6) throw '비밀번호는 6자 이상이에요';
      if (!crypto.subtle) throw '이 브라우저에서는 가입할 수 없어요 (https 주소에서 열어 주세요)';
      const a = read(ACC, {});
      if (Object.values(a).some(x => x.name === name)) throw '이 기기에 이미 있는 닉네임이에요';
      const id = 'acc' + Date.now().toString(36), salt = hex(crypto.getRandomValues(new Uint8Array(16)));
      a[id] = { name, salt, hash: await hash(pw, salt), at: Date.now() };
      if (!write(ACC, a)) throw '저장 공간이 부족해요';
      write(SES, id); return { id, name };
    },
    async login(name, pw) {
      const a = read(ACC, {}), e = Object.entries(a).find(([, x]) => x.name === String(name || '').trim());
      if (!e || !crypto.subtle || await hash(String(pw || ''), e[1].salt) !== e[1].hash) throw '닉네임이나 비밀번호가 맞지 않아요';
      write(SES, e[0]); return { id: e[0], name: e[1].name };
    },
    logout() { try { localStorage.removeItem(SES); } catch (e) {} }
  };

  /* 내 기록(댓글, 포인트, 영상 정보): 계정마다 따로 저장. 로그인 안 하면 "손님" 칸에 저장. */
  const Data = {
    key: uid => uid ? 'gglab.v1.' + uid : 'gglab.v1',
    load(uid) { return read(this.key(uid), null); },
    save(uid, s) { return write(this.key(uid), s); }
  };

  /* 영상 파일: IndexedDB에 통째로 저장해서 새로고침해도 남아요. */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((ok, no) => {
    if (!window.indexedDB) return no('no-idb');
    const r = indexedDB.open('gglab', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('videos');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }));
  const tx = async (mode, fn) => {
    const d = await db();
    return new Promise((ok, no) => { const t = d.transaction('videos', mode), q = fn(t.objectStore('videos')); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); });
  };
  const Videos = {
    put: (id, blob) => tx('readwrite', s => s.put(blob, id)),
    get: id => tx('readonly', s => s.get(id)),
    del: id => tx('readwrite', s => s.delete(id)),
    async persist() { try { return navigator.storage?.persist ? await navigator.storage.persist() : false; } catch (e) { return false; } }
  };

  /* AI 사망 장면 찾기 (브라우저 안에서 직접 분석)
     오버워치는 죽으면 화면이 회색(채도 낮음)으로 바뀌어요. 1초마다 화면을 작게 찍어서
     색이 평소보다 확 빠지는 구간을 찾아 "사망 장면 후보"로 표시해요. 정답이 아니라 후보예요. */
  async function findDeaths(src, { step = 1, onProgress, signal } = {}) {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = src;
    await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = () => no('영상을 읽을 수 없어요'); setTimeout(() => no('영상을 읽는 데 너무 오래 걸려요'), 15000); });
    const dur = v.duration;
    if (!isFinite(dur) || dur < 4) return { deaths: [], dur: dur || 0, reason: '영상이 너무 짧아요' };
    const W = 96, H = 54, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    const seek = t => new Promise(ok => { let done = false; const h = () => { if (done) return; done = true; v.removeEventListener('seeked', h); ok(); }; v.addEventListener('seeked', h); v.currentTime = t; setTimeout(h, 4000); });
    const S = [];
    for (let t = Math.min(.5, dur / 2); t < dur; t += step) {
      if (signal?.aborted) throw '멈췄어요';
      await seek(t);
      g.drawImage(v, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data; let s = 0, l = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); s += mx ? (mx - mn) / mx : 0; l += mx; n++; }
      S.push({ t, s: s / n, l: l / n / 255 });
      onProgress?.(Math.min(1, t / dur));
    }
    v.removeAttribute('src'); v.load();
    const sorted = S.map(x => x.s).sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)] || 0;
    if (med < .08) return { deaths: [], dur, reason: '영상 전체 색이 너무 옅어서 판단하기 어려워요' };
    const low = x => x.s < med * .4 && x.l > .06;
    const deaths = []; let run = 0;
    S.forEach((x, i) => {
      run = low(x) ? run + 1 : 0;
      if (run === 2) { const t0 = S[i - 1].t; if (!deaths.length || t0 - deaths[deaths.length - 1] > 8) deaths.push(Math.max(0, t0 - 1)); }
    });
    return { deaths, dur, samples: S.length };
  }


  /* 링크 공유: 서버가 없어서 리뷰 요청과 답장을 링크 안에 압축해서 담아요.
     나중에 서버를 붙이면 pack은 "서버에 저장하고 짧은 주소 받기", unpack은 "주소로 내용 받기"로 바꾸면 돼요. */
  const b64 = { enc(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    dec(s) { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; } };
  const pipe = async (u8, S) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
  const PUBLIC = 'https://claude.ai/artifact/342CNCpTvBU1kVWR5oiVvv';
  const FRAMED = (() => { try { return window.top !== window; } catch (e) { return true; } })();
  const Share = {
    async pack(obj) {
      const raw = new TextEncoder().encode(JSON.stringify(obj));
      if (window.CompressionStream) { try { return '1' + b64.enc(await pipe(raw, CompressionStream)); } catch (e) {} }
      return '0' + b64.enc(raw);
    },
    async unpack(str) {
      str = String(str || '').trim(); const m = str.match(/(?:^|[#\s?&])r=([01][A-Za-z0-9_-]+)/); if (m) str = m[1];
      if (!/^[01][A-Za-z0-9_-]+$/.test(str)) throw '링크 모양이 맞지 않아요';
      let u = b64.dec(str.slice(1));
      if (str[0] === '1') { if (!window.DecompressionStream) throw '이 브라우저에서는 링크를 열 수 없어요'; u = await pipe(u, DecompressionStream); }
      const o = JSON.parse(new TextDecoder().decode(u));
      if (!o || (o.k !== 'req' && o.k !== 'rep')) throw '링크 내용이 맞지 않아요';
      return o;
    },
    /* 미리보기(claude.ai 아티팩트) 안에서는 #r= 주소가 전달되지 않아서, 공개 주소 + 코드를 한 줄 글로 만들어요.
       받은 사람은 "리뷰하기" 맨 위 "친구가 보낸 리뷰 부탁 열기"에 이 글 전체를 붙여 넣으면 돼요. */
    url: code => FRAMED ? `GG랩 리뷰 코드예요. ${PUBLIC} 를 열고 "리뷰하기" 맨 위 "친구가 보낸 리뷰 부탁 열기"에 이 글 전체를 붙여 넣어 주세요. r=${code}` : location.href.split('#')[0] + '#r=' + code
  };


  /* 사망 장면만 잘라 붙이기: 브라우저 안에서 해당 구간만 재생하면서 녹화해 새 영상 파일을 만들어요.
     (장면 길이만큼 시간이 걸려요. 서버나 외부 프로그램은 안 써요.) */
  async function clipScenes(src, ranges, { onProgress } = {}) {
    if (!window.MediaRecorder) throw '이 브라우저는 영상 자르기를 지원하지 않아요';
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = src;
    Object.assign(v.style, { position: 'fixed', left: '-9999px', top: '0', width: '4px', height: '4px', opacity: '0' });
    document.body.appendChild(v);
    let timer = null, raf = 0;
    const cleanup = () => { clearInterval(timer); cancelAnimationFrame(raf); v.pause(); v.removeAttribute('src'); v.load(); v.remove(); };
    try {
      await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = () => no('영상을 읽을 수 없어요'); setTimeout(() => no('영상을 읽는 데 너무 오래 걸려요'), 15000); });
      let stream;
      if (v.captureStream) stream = v.captureStream();
      else { // 사파리 등: 캔버스에 그려서 녹화 (소리는 빠져요)
        const c = document.createElement('canvas'), k = Math.min(1, 1280 / (v.videoWidth || 1280));
        c.width = Math.round((v.videoWidth || 1280) * k); c.height = Math.round((v.videoHeight || 720) * k);
        const g = c.getContext('2d'); const loop = () => { g.drawImage(v, 0, 0, c.width, c.height); raf = requestAnimationFrame(loop); }; loop();
        stream = c.captureStream(30);
      }
      const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 2500000 } : {});
      const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      const stopped = new Promise(ok => { rec.onstop = ok; });
      const seek = t => new Promise(ok => { let d = false; const h = () => { if (d) return; d = true; v.removeEventListener('seeked', h); ok(); }; v.addEventListener('seeked', h); v.currentTime = t; setTimeout(h, 4000); });
      const total = ranges.reduce((s, [a, b]) => s + (b - a), 0); let done = 0;
      for (let i = 0; i < ranges.length; i++) {
        const [a, b] = ranges[i];
        await seek(a);
        if (i === 0) rec.start(1000); else rec.resume();
        await v.play();
        await new Promise((ok, no) => {
          const lim = Date.now() + (b - a) * 3000 + 10000;
          timer = setInterval(() => { onProgress?.(Math.min(1, (done + Math.max(0, v.currentTime - a)) / total)); if (v.currentTime >= b || v.ended) { clearInterval(timer); ok(); } else if (Date.now() > lim) { clearInterval(timer); no('영상 재생이 멈춰서 자르지 못했어요'); } }, 50);
        });
        v.pause(); rec.pause(); done += b - a;
      }
      rec.stop(); await stopped;
      onProgress?.(1);
      return new Blob(chunks, { type: (rec.mimeType || mime || 'video/webm').split(';')[0] });
    } finally { cleanup(); }
  }

  window.GG = { Auth, Data, Videos, Share, findDeaths, clipScenes };
})();
