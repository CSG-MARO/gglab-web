{
const I = window.GGI;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const CAT = { '고칠 점': ['#FF7A1A', '#3A2A12', '#FF9A4D'], '잘한 점': ['#4CC9FF', '#132A40', '#4CC9FF'], '다음 목표': ['#3DF0A8', '#13302A', '#3DF0A8'], 'AI 사망 장면': ['#FF4D7D', '#3A1524', '#FF7FA0'] };
const QT = ['포지션', '스킬 낭비', '궁 타이밍', '한타 진입', '쿨다운', '시야·각', '소통']; // 빠른 태그
const chip = c => `<span class="chip" style="background:${CAT[c][1]};color:${CAT[c][2]}">${esc(c)}</span>`;
const TIERS = ['브론즈', '실버', '골드', '플래티넘', '다이아', '마스터', '그랜드마스터'];
const TC = { '브론즈': '#C98A55', '실버': '#C7D0DE', '골드': '#FFC94A', '플래티넘': '#5FE0D0', '다이아': '#7AB8FF', '마스터': '#C08BFF', '그랜드마스터': '#FF6BB0' };
const TK = { '브론즈': 'bronze', '실버': 'silver', '골드': 'gold', '플래티넘': 'platinum', '다이아': 'diamond', '마스터': 'master', '그랜드마스터': 'grandmaster' };
const tierIc = t => `<span class="ti">${I['tier-' + TK[String(t).split(' ')[0]]] || ''}</span>`;
const tierVal = t => { const [n, d] = String(t).split(' '); return TIERS.indexOf(n) * 10 + (6 - (+d || 3)); };
const ROLE_IC = { '탱커': I.tank, '공격': I.damage, '지원': I.support };
const MAPS = ['킹스 로우', '일리오스', '눔바니', '서킷 로얄', '하바나', '리장 타워', '아이헨발데', '부산', '쓰레기촌', '66번 국도'];
const HEROES = { '탱커': ['라인하르트', '자리야', '윈스턴', '디바', '오리사', '시그마'], '공격': ['겐지', '트레이서', '캐서디', '애쉬', '솔저: 76', '위도우메이커'], '지원': ['아나', '메르시', '루시우', '키리코', '모이라', '젠야타'] };
const roleOf = h => Object.keys(HEROES).find(r => HEROES[r].includes(h)) || '탱커';

/* ---------- 예시 데이터 ---------- */
const SEED = () => ({
  v: 1, points: 120, me: '픽셀탱커', tier: '플래티넘 2',
  log: [
    { d: '12.10', t: '"도움이 됐어요" · 눔바니 아나 리뷰', a: 15 }, { d: '12.10', t: '리뷰 남김 · 눔바니 아나', a: 10 },
    { d: '12.09', t: '우선 노출 24시간 · 킹스 로우 요청', a: -30 }, { d: '12.08', t: '리뷰 남김 · 하바나 루시우 (오래 기다린 요청)', a: 15 },
    { d: '12.06', t: '리뷰 남김 · 서킷 로얄 자리야', a: 10 }, { d: '12.03', t: '"도움이 됐어요" · 일리오스 겐지 리뷰', a: 15 }, { d: '12.01', t: '가입 보너스', a: 20 }],
  videos: [
    { id: 'v1', owner: 'me', map: '킹스 로우', hero: '라인하르트', tier: '플래티넘 2', date: '12월 9일', result: '패배', len: 860, thumb: '#2B3550,#4A3B2A', status: '피드백 6개' },
    { id: 'v2', owner: 'me', map: '일리오스', hero: '라인하르트', tier: '플래티넘 2', date: '12월 8일', result: '승리', len: 665, thumb: '#1F3A4A,#2B4A3A', status: '피드백 3개' },
    { id: 'v3', owner: 'me', map: '눔바니', hero: '자리야', tier: '플래티넘 3', date: '12월 7일', result: '패배', len: 942, thumb: '#3A2B4A,#2B3550', status: '리뷰 대기 중' },
    { id: 'v4', owner: 'me', map: '서킷 로얄', hero: '라인하르트', tier: '플래티넘 3', date: '12월 5일', result: '승리', len: 750, thumb: '#2B4A4A,#3A3A2B', status: '피드백 2개' },
    { id: 'b2', owner: '수면총장인', map: '눔바니', hero: '아나', tier: '골드 1', len: 768, thumb: '#1F3A4A,#2B4A3A', code: true, hours: 9, reviews: 0, q: '힐량은 높은데 팀이 계속 죽어요. 위치가 문제인지 봐주세요.' },
    { id: 'b3', owner: '용검', map: '일리오스', hero: '겐지', tier: '다이아 4', len: 602, thumb: '#3A2B4A,#2B3550', code: false, hours: 26, reviews: 0, q: '궁 타이밍을 언제 잡아야 할지 모르겠어요.' },
    { id: 'b4', owner: '방벽장인', map: '서킷 로얄', hero: '자리야', tier: '실버 2', len: 795, thumb: '#2B4A4A,#3A3A2B', code: true, hours: 30, reviews: 1, q: '방벽 쓰는 타이밍이 맞는지 궁금해요.' },
    { id: 'b5', owner: '벽타는개구리', map: '하바나', hero: '루시우', tier: '플래티넘 4', len: 700, thumb: '#2B3A2B,#3A2B2B', code: false, hours: 50, reviews: 2, q: '벽타기 하다가 자꾸 잘려요. 동선 봐주세요.' }],
  board: { v1: { hours: 2, reviews: 1, boosted: true, q: '2라운드 한타를 왜 계속 지는지 모르겠어요. 제가 너무 일찍 들어가는 건가요?', code: true } },
  comments: [
    { id: 'c1', vid: 'v1', s: 75, cat: '잘한 점', who: '다이아힐러', text: '시작하자마자 방벽으로 저격 각 막아준 거 좋아요.', ago: '1시간 전' },
    { id: 'c2', vid: 'v1', s: 222, cat: '고칠 점', who: '탱커하는친구', text: '궁 쓰고 바로 앞으로 나가서 잘렸어. 아나 수면총 빠지고 들어가자.', tags: ['궁 타이밍', '한타 진입'], ago: '10분 전', draw: [{ t: 'arrow', a: [.42, .62], b: [.62, .38] }, { t: 'circle', a: [.66, .30], b: [.76, .44] }] },
    { id: 'c3', vid: 'v1', s: 310, cat: '잘한 점', who: '다이아힐러', text: '고지대 먼저 잡은 판단 좋아요. 여기서 2킬 나온 거 맞아요.', ago: '1시간 전' },
    { id: 'c4', vid: 'v1', s: 418, cat: 'AI 사망 장면', who: 'AI 자동 표시', text: '사망 · 방벽 내구도 0, 아군 힐러와 거리가 멀었어요.', ai: true },
    { id: 'c5', vid: 'v1', s: 511, cat: '다음 목표', who: '팀장 민', text: '한타 전에 생존기 하나는 남겨두기. 다음 스크림에서 같이 봐요.', ago: '어제' },
    { id: 'c6', vid: 'v1', s: 595, cat: '고칠 점', who: '다이아힐러', text: '엄폐 없이 화물 옆에 서 있어서 위도우 각이 열려 있었어요.', tags: ['포지션', '시야·각'], ago: '어제', draw: [{ t: 'circle', a: [.30, .45], b: [.46, .72] }, { t: 'text', a: [.48, .5], txt: '여기 노출' }] },
    { id: 'c7', vid: 'v1', s: 760, cat: '고칠 점', who: '탱커하는친구', text: '마지막 한타도 03:42랑 같은 실수. 이게 이번 주 1번.', tags: ['한타 진입'], ago: '어제' },
    { id: 'c8', vid: 'v1', s: 140, cat: 'AI 사망 장면', who: 'AI 자동 표시', text: '사망 · 돌진 직후 혼자 적 진영 안쪽.', ai: true },
    { id: 'c9', vid: 'v2', s: 120, cat: '잘한 점', who: '마스터윈스턴', text: '첫 진입 타이밍 아주 좋았어요.', ago: '2일 전' },
    { id: 'c10', vid: 'v2', s: 388, cat: '고칠 점', who: '마스터윈스턴', text: '방벽 다 깨질 때까지 들고 있지 말고 일찍 내려요.', tags: ['스킬 낭비'], ago: '2일 전' },
    { id: 'c11', vid: 'v2', s: 300, cat: 'AI 사망 장면', who: 'AI 자동 표시', text: '사망 · 측면에서 들어온 리퍼.', ai: true },
    { id: 'c12', vid: 'v3', s: 418, cat: 'AI 사망 장면', who: 'AI 자동 표시', text: '사망 · 방벽 쿨 중에 앞으로 나감.', ai: true },
    { id: 'c13', vid: 'v3', s: 552, cat: 'AI 사망 장면', who: 'AI 자동 표시', text: '사망 · 고지대 아래에서 집중 공격.', ai: true },
    { id: 'c14', vid: 'b2', s: 210, cat: 'AI 사망 장면', who: 'AI 자동 표시', text: '사망 · 아군과 떨어진 위치.', ai: true }],
  acked: { c3: true }, helped: {}, read: {}, prefs: { '새 피드백': true, '이해했어요': true, '포인트·등급': true, '리뷰 요청 마감': true, '새 리뷰 요청': false },
  helpfulCount: 7, myReviews: [
    { t: '눔바니 · 아나 · 골드 1', m: '댓글 5개 · 도움이 됐어요 받음', p: '+25P' }, { t: '서킷 로얄 · 자리야 · 실버 2', m: '댓글 4개, 드로잉 2개', p: '+10P' }, { t: '하바나 · 루시우 · 플래티넘 4', m: '댓글 6개 · 오래 기다린 요청', p: '+15P' }],
  onb: null, last: null,
  ...TRACK_SEED()
});
/* 고칠 점 추적: log는 판마다 1(지켰어요) / 0(또 했어요). 5판 연속 지키면 해결 */
function TRACK_SEED() {
  return {
    fixes: [
      { id: 'f1', title: '궁극기 쓰고 바로 앞으로 나감', vid: 'v1', at: 222, tags: ['궁 타이밍', '한타 진입'], since: '11월 28일', log: [1, 0, 1] },
      { id: 'f2', title: '엄폐 없이 열린 각에 서 있음', vid: 'v1', at: 595, tags: ['포지션', '시야·각'], since: '12월 2일', log: [0, 1, 1] },
      { id: 'f3', title: '한타 전에 생존기를 먼저 씀', vid: 'v1', at: 418, tags: ['쿨다운'], since: '12월 8일', log: [0] },
      { id: 'f4', title: '방벽을 너무 일찍 깨뜨림', vid: 'v2', at: 388, tags: ['스킬 낭비'], since: '11월 27일', log: [0, 1, 1, 1, 1, 1], done: '12.06' },
      { id: 'f5', title: '돌진 쓰고 팀과 떨어짐', tags: ['한타 진입'], since: '11월 17일', log: [0, 0, 1, 1, 1, 1, 1], done: '12.01' }],
    games: [{ d: '11.29', k: 1, n: 3 }, { d: '12.01', k: 1, n: 3 }, { d: '12.02', k: 2, n: 4 }, { d: '12.04', k: 2, n: 4 }, { d: '12.06', k: 3, n: 4 }, { d: '12.08', k: 1, n: 3 }, { d: '12.09', k: 2, n: 3 }, { d: '12.10', k: 2, n: 3 }],
    ratings: {}
  };
}
const streak = f => { let n = 0; for (let i = f.log.length - 1; i >= 0 && f.log[i]; i--) n++; return n; };
const pipStr = f => f.log.slice(-5).map(x => x ? 'o' : 'x').join('').padEnd(5, '-');
/* 저장은 store.js(GG)가 맡아요. 로그인하면 계정별로, 아니면 손님 칸에 저장돼요. */
let ME = GG.Auth.current();
// 분석 도중 새로고침했다면 '분석 중' 표시를 풀어 다시 누를 수 있게
const tidy = s => { (s.videos || []).forEach(v => { if (v.ai && v.ai.state === 'run') delete v.ai; }); const t = TRACK_SEED(); for (const k in t) if (!s[k]) s[k] = t[k]; return s; };
let S = tidy(GG.Data.load(ME?.id) || SEED());
if (ME) S.me = ME.name;
const save = () => GG.Data.save(ME?.id, S);
const blobs = {}; // 영상 id → 재생 주소 (IndexedDB에서 꺼낸 파일)
const loadingVid = {};
const vidOf = id => S.videos.find(v => v.id === id);
const cmtsOf = id => S.comments.filter(c => c.vid === id).sort((a, b) => a.s - b.s);
const vTitle = v => `${v.map} · ${v.hero}`;
const today = () => { const d = new Date(); return String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); };
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200); };
const addPts = (a, t) => { S.points += a; S.log.unshift({ d: today(), t, a }); save(); };

/* ---------- 알림 ---------- */
const prefsBox = () => `<div class="panel" style="max-width:640px"><h2 style="margin-bottom:6px">알림 설정</h2>
    ${[['새 피드백', '내 영상에 댓글이 달리면'], ['이해했어요', '내가 남긴 피드백을 상대가 확인하면'], ['포인트·등급', '적립, 도움이 됐어요, 등급 상승'], ['리뷰 요청 마감', '내 요청이 리뷰 없이 끝나기 전'], ['새 리뷰 요청', '내 영웅의 요청이 올라오면']]
      .map(([n, d]) => `<label class="sw"><span><b>${n}</b><br><span class="mute">${d}</span></span><input type="checkbox" data-pref="${n}" ${S.prefs[n] ? 'checked' : ''}></label>`).join('')}
    <p class="mute" style="margin:10px 0 0">받는 곳: 앱 푸시 · Discord DM · 이메일. 새벽 1시~오전 9시 알림은 모아 두었다가 아침에 한 번에 보내요.</p></div>`;
const ALERTS = [
  { g: '오늘', k: '피드백', ic: 'chat', c: '#FF8A3D', t: '탱커하는친구님이 킹스 로우 영상 03:42에 "고칠 점"을 남겼어요', s: '궁 쓰고 바로 앞으로 나가서 잘렸어…', ago: '10분 전', go: 'review' },
  { g: '오늘', k: '피드백', ic: 'chat', c: '#4CC9FF', t: '다이아힐러님이 리뷰를 마쳤어요 · 댓글 4개, 드로잉 1개', s: '킹스 로우 · 라인하르트', ago: '1시간 전', go: 'review' },
  { g: '오늘', k: '포인트', ic: 'points', c: '#FFD447', t: '수면총장인님이 내 리뷰에 "도움이 됐어요"를 눌렀어요 +15P', s: '눔바니 · 아나 영상 리뷰', ago: '2시간 전', go: 'points' },
  { g: '오늘', k: '피드백', ic: 'ack', c: '#3DF0A8', t: '방벽장인님이 내 피드백 3개에 "이해했어요"를 눌렀어요', s: '서킷 로얄 · 자리야', ago: '4시간 전', go: 'review' },
  { g: '이번 주', k: '시스템', ic: 'death', c: '#FF4D7D', t: 'AI가 눔바니 영상에서 사망 장면을 찾았어요', s: '여기부터 보면 좋아요: 06:58, 09:12', ago: '어제', go: 'review' },
  { g: '이번 주', k: '포인트', ic: 'rankUp', c: '#4CC9FF', t: '리뷰어 등급이 "분석가"로 올랐어요', s: '다음 등급 전술가까지 도움이 됐어요 33회', ago: '2일 전', go: 'profile' },
  { g: '이번 주', k: '시스템', ic: 'clock', c: '#9AA8C7', t: '일리오스 리뷰 요청이 내일 마감돼요. 30P로 다시 위쪽에 올릴 수 있어요', s: '아직 리뷰 0개', ago: '3일 전', go: 'board' }];
const unread = () => ALERTS.filter((a, i) => i < 3 && !S.read[i] && !S.read.all).length;

/* ---------- 머리글 ---------- */
const NAV = [['home', '홈', 'home'], ['mine', '내 영상', 'video'], ['board', '리뷰하기', 'board'], ['profile', '내 정보', 'user']];
/* 메뉴에 없는 화면은 어느 메뉴 안에 있는지 */
const navOf = r => r === 'review' ? (vidOf(R.vid)?.owner === 'me' ? 'mine' : 'board') : r === 'done' ? 'board' : r === 'points' ? 'profile' : r;
function chrome(route) {
  route = navOf(route);
  $('#logo').innerHTML = I.logo;
  $('#nav').innerHTML = NAV.map(([h, n, ic]) => `<a href="#${h}" ${route === h ? 'aria-current="page"' : ''}>${I[ic]}<span>${n}</span></a>`).join('');
  $('#tabbar').innerHTML = [NAV[0], NAV[1], ['upload', '올리기', 'upload'], NAV[2], NAV[3]]
    .map(([h, n, ic]) => `<a href="#${h}" class="${h === 'upload' ? 'up' : ''}" ${route === h ? 'aria-current="page"' : ''}>${I[ic]}${n}</a>`).join('');
  $('#ptsTop').textContent = S.points + 'P';
  $('#bell').innerHTML = I.bell + `<span class="dot">${unread() || ''}</span>`;
  $('#upTop').innerHTML = I.upload + '영상 올리기';
  const ac = $('#acct'); if (ac) { ac.textContent = ME ? ME.name : '로그인'; ac.setAttribute('aria-current', route === 'login' ? 'page' : 'false'); ac.href = ME ? '#profile' : '#login'; }
}

/* ---------- AI 코치 (비서): 받은 리뷰와 고칠 점 기록을 이 기기에서 읽고 규칙으로 답해요. 나중에 진짜 AI로 바꿀 때는 coachAnswer만 바꾸면 돼요 ---------- */
const TIPS = {
  '궁 타이밍': '궁 쓰기 전에 적 생존기(수면총·무적기)가 빠졌는지 한 번만 보고 눌러요.',
  '한타 진입': '들어가기 전에 뒤를 한 번 보고, 힐러가 따라올 수 있을 때만 들어가요.',
  '포지션': '서 있을 때마다 "바로 옆에 숨을 벽이 있나?"를 확인해요.',
  '시야·각': '저격수가 보이는 긴 직선 통로에는 오래 서 있지 않아요.',
  '스킬 낭비': '스킬은 다 닳기 전에 내리고, 꼭 필요한 순간까지 아껴 둬요.',
  '쿨다운': '한타 시작 전에는 생존기 하나는 꼭 남겨 둬요.',
  '소통': '스킬 쓰기 전에 짧게 콜 한마디 ("궁 있어요", "들어가요")를 해요.'
};
const COACH_Q = [['today', '다음 판에 뭘 할까?'], ['repeat', '내가 자주 하는 실수는?'], ['progress', '요즘 나아졌어?'], ['good', '내가 잘하는 건?'], ['video', '최근 영상 요약해 줘']];
let COACH = (() => { try { return JSON.parse(sessionStorage.getItem('gglab.coach')) || []; } catch (e) { return []; } })();
const coachSave = () => { try { sessionStorage.setItem('gglab.coach', JSON.stringify(COACH.slice(-6))); } catch (e) {} };
const gotFb = () => S.comments.filter(c => !c.ai && !c.mine && vidOf(c.vid)?.owner === 'me');
function topicCount(list) {
  const m = {};
  list.forEach(c => topicsOf(c).forEach(t => { const x = m[t] || (m[t] = { n: 0, vids: new Set(), who: new Set(), first: c }); x.n++; x.vids.add(c.vid); x.who.add(c.who); }));
  return Object.entries(m).sort((a, b) => b[1].n - a[1].n || b[1].vids.size - a[1].vids.size);
}
const tipOf = tags => TIPS[(tags || []).find(t => TIPS[t])] || '';
function coachGreet() {
  const name = esc(S.me || '플레이어'), newFb = gotFb().filter(c => !S.acked[c.id]).length;
  const act = S.fixes.filter(f => !f.done), top = topicCount(gotFb().filter(c => c.cat === '고칠 점'))[0];
  const a = newFb ? `${name}님, 새 피드백 <b>${newFb}개</b>가 와 있어요.` : `${name}님, 새 피드백은 다 확인했어요.`;
  const b = top ? ` 리뷰어들이 제일 많이 짚은 건 <b>#${esc(top[0])}</b>이에요. 오늘은 이것 하나만 신경 써 봐요.` : act.length ? ` 오늘은 "${esc(act[0].title)}" 하나만 신경 써 봐요.` : ' 영상을 올리고 리뷰를 받으면 제가 정리해 드릴게요.';
  return a + b;
}
function coachAnswer(k) {
  const fb = gotFb(), bad = fb.filter(c => c.cat === '고칠 점'), act = S.fixes.filter(f => !f.done);
  if (k === 'today') {
    if (!act.length) { const t = topicCount(bad)[0]; return t ? `추적 중인 고칠 점이 없어요. 리뷰에서 자주 나온 <b>#${esc(t[0])}</b> 댓글의 "추적하기"를 눌러 두면 판마다 챙겨 드릴게요.<br>팁: ${esc(TIPS[t[0]] || '')}` : '추적 중인 고칠 점이 없어요. 내 영상 리뷰에서 "고칠 점" 댓글의 "추적하기"를 눌러 주세요.'; }
    const pick = [...act].sort((a, b) => (a.log.at(-1) ?? 0) - (b.log.at(-1) ?? 0) || streak(a) - streak(b)).slice(0, 3);
    return `다음 판에는 이 ${pick.length}가지만 기억해요.<ol class="cl">${pick.map(f => `<li><b>${esc(f.title)}</b>${f.log.at(-1) === 0 ? ' <span class="mute">(지난 판에 또 했어요)</span>' : ''}${tipOf(f.tags) ? `<br><span class="sub">${esc(tipOf(f.tags))}</span>` : ''}</li>`).join('')}</ol>끝나면 홈 아래에서 지켰는지 눌러 주세요.`;
  }
  if (k === 'repeat') {
    const top = topicCount(bad).slice(0, 3); if (!top.length) return '아직 고칠 점 피드백이 없어서 반복되는 실수를 찾지 못했어요.';
    const deaths = S.comments.filter(c => c.ai && vidOf(c.vid)?.owner === 'me').length;
    return `받은 고칠 점 ${bad.length}개를 묶어 봤어요.<ol class="cl">${top.map(([t, x]) => `<li><b>#${esc(t)}</b> ${x.n}번 · 영상 ${x.vids.size}개 · 리뷰어 ${x.who.size}명 <button type="button" class="linkb" data-go="${x.first.vid}" data-at="${x.first.s}" data-href="#review">${fmt(x.first.s)} 장면</button></li>`).join('')}</ol>${top[0][1].vids.size > 1 ? `<b>#${esc(top[0][0])}</b>은 영상 여러 개에서 나왔어요. 버릇일 가능성이 커요.` : `<b>#${esc(top[0][0])}</b>부터 고치면 가장 효과가 클 거예요.`}${deaths ? ` <span class="mute">AI가 표시한 사망 장면도 ${deaths}곳 있어요.</span>` : ''}`;
  }
  if (k === 'progress') {
    const g = S.games.slice(-3), p = S.games.slice(-6, -3), rate = a => a.length ? a.reduce((s, x) => s + x.k, 0) / Math.max(1, a.reduce((s, x) => s + x.n, 0)) : 0;
    const now = Math.round(rate(g) * 100), before = Math.round(rate(p) * 100), solved = S.fixes.filter(f => f.done);
    const best = [...act].sort((a, b) => streak(b) - streak(a))[0];
    const trend = !g.length ? '아직 기록한 판이 없어요.' : !p.length ? `최근 판에서 고칠 점을 ${now}% 지켰어요.` : now > before ? `최근 3판에서 고칠 점을 <b>${now}%</b> 지켰어요. 그전(${before}%)보다 <b style="color:var(--mint)">좋아졌어요</b>.` : now < before ? `최근 3판은 <b>${now}%</b>로 그전(${before}%)보다 조금 떨어졌어요. 하나만 골라서 집중해 봐요.` : `최근 3판도 그전과 같은 <b>${now}%</b>예요.`;
    return `${trend}${solved.length ? `<br>지금까지 고칠 점 <b>${solved.length}개</b>를 해결했어요 (${solved.slice(0, 2).map(f => `"${esc(f.title)}"`).join(', ')}).` : ''}${best && streak(best) ? `<br>"${esc(best.title)}"는 ${streak(best)}판 연속 지키는 중이에요. 해결까지 ${5 - Math.min(5, streak(best))}판 남았어요.` : ''}`;
  }
  if (k === 'good') {
    const good = fb.filter(c => c.cat === '잘한 점'); if (!good.length) return '아직 "잘한 점" 피드백이 없어요. 리뷰가 더 쌓이면 알려 드릴게요.';
    return `리뷰어들이 칭찬한 장면 ${good.length}개예요. 이건 계속 해요.<ul class="cl">${good.slice(0, 3).map(c => `<li>${esc(c.text)} <span class="mute">· ${esc(c.who)}</span></li>`).join('')}</ul>`;
  }
  if (k === 'video') {
    const v = S.videos.filter(v => v.owner === 'me' && fb.some(c => c.vid === v.id))[0]; if (!v) return '아직 피드백을 받은 영상이 없어요.';
    const cs = fb.filter(c => c.vid === v.id), n = cat => cs.filter(c => c.cat === cat).length, top = topicCount(cs.filter(c => c.cat === '고칠 점'))[0], goal = cs.find(c => c.cat === '다음 목표');
    return `<b>${esc(vTitle(v))}</b> (${esc([v.date, v.result].filter(Boolean).join(', '))}) 영상이에요.<br>피드백 ${cs.length}개: 고칠 점 ${n('고칠 점')} · 잘한 점 ${n('잘한 점')} · 다음 목표 ${n('다음 목표')}.${top ? `<br>가장 많이 나온 고칠 점은 <b>#${esc(top[0])}</b> (${top[1].n}번)이에요.` : ''}${goal ? `<br>다음 목표: "${esc(goal.text)}"` : ''} <button type="button" class="linkb" data-go="${v.id}" data-href="#review">영상 보기</button>`;
  }
  return '아직 그 질문은 잘 몰라요. 아래 버튼 중에서 골라 주세요.';
}
const coachIntent = s => /오늘|다음|연습|뭐 ?하|할 ?일/.test(s) ? 'today' : /반복|자주|실수|버릇|문제/.test(s) ? 'repeat' : /나아|늘었|성장|기록|발전|좋아졌/.test(s) ? 'progress' : /잘한|장점|칭찬|잘하/.test(s) ? 'good' : /요약|영상|최근/.test(s) ? 'video' : '';
function coachAsk(k, q) { COACH.push({ q, k }); COACH = COACH.slice(-6); coachSave(); const r = $('#coach'); if (r) { r.outerHTML = coachBox(); const l = $('#coach .clog'); if (l) l.scrollTop = l.scrollHeight; } }
function coachBox() {
  return `<section class="panel coach" id="coach" aria-label="AI 코치">
    <div class="chead"><span class="cav" aria-hidden="true">GG</span><span><b>AI 코치</b> <span class="mute">받은 리뷰와 내 기록을 읽고 답해요</span></span>${COACH.length ? '<button type="button" class="btn ghost sm" data-coachclear style="margin-left:auto">대화 지우기</button>' : ''}</div>
    <div class="clog" aria-live="polite">
      <div class="cb">${coachGreet()}</div>
      ${COACH.map(m => `<div class="cb me">${esc(m.q)}</div><div class="cb">${coachAnswer(m.k)}</div>`).join('')}
    </div>
    <div class="seg cq">${COACH_Q.map(([k, q]) => `<button type="button" class="pillb" data-coach="${k}">${q}</button>`).join('')}</div>
    <form class="cin" id="coachF"><input name="q" maxlength="80" placeholder="코치에게 물어보기 (예: 오늘 뭐 연습해?)" aria-label="코치에게 물어보기" autocomplete="off"><button class="btn sm">보내기</button></form>
    <span class="mute" style="font-size:12px">지금은 정해진 규칙으로 답하는 베타예요. 기록은 이 기기 밖으로 나가지 않아요.</span>
  </section>`;
}


/* ---------- 홈 꾸미기 (시안 A 선수 카드 · B 그림 타일 · C 계단 배너) ---------- */
const HV = () => window.GG_HOME || 'A';
const ring = (p, mid, c = 'var(--mint)', size = 64) => { const r = 26, L = 2 * Math.PI * r; return `<svg class="ring" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#1E2C4A" stroke-width="7"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${L * Math.max(0, Math.min(1, p))} ${L}" transform="rotate(-90 32 32)"/><text x="32" y="38" text-anchor="middle" class="num" fill="#EAF0FF" font-size="17">${mid}</text></svg>`; };
const keepRate = () => { const g = S.games.slice(-5); return g.length ? g.reduce((s, x) => s + x.k, 0) / Math.max(1, g.reduce((s, x) => s + x.n, 0)) : 0; };
function homeTop() {
  const v = HV(), t = String(S.tier).split(' ')[0], role = ((S.onb && S.onb.roles) || ['탱커'])[0] || '탱커';
  const solved = S.fixes.filter(f => f.done).length, kr = keepRate(), act = S.fixes.filter(f => !f.done);
  if (v === 'A') return `<section class="hcard" style="--tc:${TC[t] || '#5FE0D0'}">
    <div class="hc-tier" aria-hidden="true">${I['tier-' + TK[t]] || ''}</div>
    <div class="hc-who"><span class="sub">오늘도 한 판 더, 반가워요</span><h1>${esc(S.me)}</h1>
      <div class="hc-tags"><span style="color:var(--tc)">${esc(S.tier)}</span><span>${ROLE_IC[role] || ''}${esc(role)}</span><span>${I['rank-analyst']}분석가 리뷰어</span></div></div>
    <div class="hc-stats">
      <div>${ring(kr, Math.round(kr * 100) + '%')}<span>최근 5판<br>고칠 점 지킴</span></div>
      <div><b class="num" style="color:var(--mint)">${solved}</b><span>해결한<br>고칠 점</span></div>
      <div><b class="num" style="color:var(--gold)">${S.points}P</b><span>모은<br>포인트</span></div>
    </div></section>`;
  if (v === 'C') { const mine = S.videos.filter(x => x.owner === 'me').length, got = gotFb().length, near = act.length ? 5 - Math.max(...act.map(f => Math.min(5, streak(f)))) : 0;
    return `<section class="hstairs">
    <div class="hs-txt"><span class="hs-kick">${esc(S.tier)} · ${esc(role)}</span><h1>${esc(S.me)}님,<br>오늘도 <em>한 계단</em> 올라가요</h1>
      <div class="hs-steps">
        <span class="done"><i>1</i><b>영상 올리기</b><small>${mine}개 올림</small></span>
        <span class="done"><i>2</i><b>피드백 받기</b><small>${got}개 받음</small></span>
        <span class="now"><i>3</i><b>고칠 점 ${Math.min(3, act.length)}개</b><small>${act.length ? `제일 가까운 것 해결까지 ${near}판` : '추적할 것 고르기'}</small></span>
      </div></div>
    <img class="hs-art" src="bg/stairs.png" alt="" width="1600" height="1300"></section>`; }
  return '';
}

/* ---------- 홈 ---------- */
const pip = s => s.split('').map(c => `<i style="background:${c === 'o' ? '#3DF0A8' : c === 'x' ? '#FF8A3D' : '#24345A'}"></i>`).join('');
function home() {
  const act = S.fixes.filter(f => !f.done);
  const feed = S.comments.filter(c => !c.ai && !c.mine && vidOf(c.vid)?.owner === 'me').slice(0, 4);
  const newFb = feed.filter(c => !S.acked[c.id]).length;
  const waiting = S.videos.filter(v => v.owner !== 'me' && !v.link).length;
  const todo = [
    [I.chat, newFb ? `새 피드백 ${newFb}개 확인하기` : '새 피드백 다 확인했어요', '이해했어요를 누르면 리뷰어에게 알려 줘요', '#fbList', newFb],
    [I.goal, act.length ? '방금 한 판 기록하기' : '고칠 점 고르기', act.length ? '고칠 점을 지켰는지 한 번 눌러요' : '내 영상 피드백에서 "추적하기"를 눌러요', act.length ? '#gf' : '#mine', act.length],
    [I.board, `리뷰 기다리는 영상 ${waiting}개`, '리뷰하면 포인트가 쌓여요', '#board', waiting]];
  const B2 = HV() === 'B', CTN = [newFb, act.length, waiting], CC = ['var(--cy)', 'var(--gg2)', 'var(--mint)'];
  return `${homeTop()}<div class="${B2 ? 'hv-b' : ''}">
  <div class="head"><h1>${B2 ? `${I.goal}` : ''}오늘 할 일</h1><a href="#upload">+ 새 영상 올리기</a></div>
  <section class="todo">${todo.map(([ic, t, d, h, on], i) => `<a class="panel" href="${h}" ${h.startsWith('#') && h.length > 1 && !['#board', '#mine'].includes(h) ? `data-jump="${h.slice(1)}"` : ''} style="--tc:${CC[i]};${on ? '' : 'opacity:.6'}"><span class="ic">${ic}${B2 && CTN[i] ? `<em class="num">${CTN[i]}</em>` : ''}</span><span><b>${t}</b><br><span class="mute">${d}</span></span></a>`).join('')}</section>
  ${coachBox()}
  <section class="cols">
    <div class="stackv">
      <div class="head"><h2>이번 주 고칠 점 ${act.length > 3 ? 3 : act.length}개</h2><span class="mute">리뷰 댓글에서 "추적하기"를 누른 고칠 점이에요 · 5판 연속 지키면 해결</span></div>
      ${act.slice(0, 3).map((f, i) => `<div class="panel fix">
        ${B2 ? `<div class="fring">${ring(streak(f) / 5, streak(f) + '/5', 'var(--mint)', 62)}</div>` : `<div class="rank num">${i + 1}</div>`}
        <div style="flex:1"><div class="t">${esc(f.title)}</div><div class="mute" style="font-size:14px">처음 지적 ${esc(f.since)} · 지금 ${streak(f)}판 연속 지킴</div>
          <div class="seg" style="margin-top:6px;align-items:center">${(f.tags || []).map(t => `<span class="tag">#${esc(t)}</span>`).join('')}<span class="pips" style="margin-left:4px" aria-label="최근 판 기록">${pip(pipStr(f))}</span></div></div>
        <div class="r"><span class="mute">해결까지 <b style="color:var(--mint)">${5 - Math.min(5, streak(f))}판</b></span>${f.vid && vidOf(f.vid) ? `<a class="btn ghost sm" href="#review" data-go="${f.vid}" data-at="${f.at}">장면 보기</a>` : ''}</div>
      </div>`).join('') || '<div class="panel"><b>추적 중인 고칠 점이 없어요.</b> <span class="sub">내 영상 리뷰에서 "고칠 점" 댓글의 "추적하기"를 눌러 보세요.</span></div>'}
      ${act.length ? `<form class="panel stackv" id="gf" style="gap:10px">
        <div class="head"><b style="font-size:17px">방금 한 판, 고칠 점 지켰나요?</b><a href="#profile">지난 기록 보기</a></div>
        ${act.map(f => `<div class="gchk"><span style="flex:1 1 200px">${esc(f.title)}</span><div class="seg">${[['1', '지켰어요'], ['0', '또 했어요']].map(([v, n]) => `<label class="pill ${v === '1' ? 'ok' : 'no'}"><input type="radio" name="${f.id}" value="${v}"><span>${n}</span></label>`).join('')}</div></div>`).join('')}
        <button class="btn" style="align-self:flex-end">이번 판 기록하기</button></form>` : ''}
      <div class="goal">${I.goal}<div style="flex:1"><b style="color:var(--mint)">다음 목표</b> · 한타 전에 생존기 남겨두기 <span class="mute">(다음 5판에서 확인)</span><div class="meter"><i style="width:40%"></i></div></div><span class="num" style="font-size:18px">2 / 5판</span></div>
    </div>
    <aside class="stackv" id="fbList">
      <div class="head"><h2>새 피드백</h2><span class="mute">확인 안 함 ${feed.filter(c => !S.acked[c.id]).length}개</span></div>
      ${feed.map(c => `<div class="panel fb">
        <div class="row">${B2 ? `<span class="ava" style="--ac:${CAT[c.cat][0]}">${esc(c.who.slice(0, 1))}</span>` : ''}<b>${esc(c.who)}</b><span class="mute">${esc(c.ago || '')}</span><span style="margin-left:auto">${chip(c.cat)}</span></div>
        <p>${esc(c.text)}</p>
        <div class="row"><a class="btn ghost sm" href="#review" data-go="${c.vid}" data-at="${c.s}">${fmt(c.s)} 장면으로</a>
          <span style="margin-left:auto">${S.acked[c.id] ? '<span class="ok">이해했어요 ✓</span>' : `<button class="btn ghost sm" data-ack="${c.id}">이해했어요</button>`}</span></div>
      </div>`).join('')}
    </aside>
  </section></div>`;
}
function mine() {
  const list = S.videos.filter(v => v.owner === 'me');
  const where = v => S.board[v.id] ? '게시판에 올림' : v.share ? '친구에게 링크 보냄' : '나만 보기';
  return `<div class="head"><div><h1>내 영상</h1><span class="sub">영상을 누르면 받은 피드백을 장면마다 볼 수 있어요</span></div><a class="btn" href="#upload">${I.upload}새 영상 올리기</a></div>
  ${list.length ? `<div class="vids">${list.map(v => vidCard(v, where(v))).join('')}</div>` : `<div class="panel hero-s"><h2>아직 올린 영상이 없어요</h2><a class="btn" href="#upload">첫 영상 올리기</a></div>`}`;
}
const vidCard = (v, where) => {
  const n = cmtsOf(v.id), fb = n.filter(c => !c.ai).length, ai = n.filter(c => c.ai).length;
  return `<a class="vid" href="#review" data-go="${v.id}">
    <div class="thumb" style="background:linear-gradient(135deg,${v.thumb})">${I.play}
      <span class="chip" style="left:10px;top:10px">${esc(v.result)}</span><span class="chip num" style="right:10px;bottom:10px">${fmt(v.len)}</span></div>
    <div class="b"><b>${esc(vTitle(v))}</b><span class="mute">${esc(v.tier)} · ${esc(v.date || '')}${where ? ' · ' + esc(where) : ''}</span>
      <span style="font-size:14px"><span style="color:var(--gg2)">${fb ? '피드백 ' + fb + '개' : '리뷰 대기 중'}</span> <span class="mute">· AI 사망 장면 ${ai}개</span></span></div></a>`;
};

/* ---------- 영상 리뷰 ---------- */
let R = { vid: (() => { try { return sessionStorage.getItem('gglab.vid'); } catch (e) { return null; } })() || 'v1', t: 0, playing: false, cur: null, filter: '전체', cat: '고칠 점', tool: 'arrow', draft: [], tags: [] };
function review() {
  const v = vidOf(R.vid) || S.videos[0]; R.vid = v.id; try { sessionStorage.setItem('gglab.vid', v.id); } catch (e) {}
  const own = v.owner === 'me';
  const all = cmtsOf(v.id);
  const list = R.filter === '전체' ? all : all.filter(c => c.cat === R.filter);
  const mineN = all.filter(c => c.mine), canSubmit = !own && mineN.length >= 3 && mineN.some(c => c.cat === '고칠 점');
  const revs = own ? [...new Set(all.filter(c => !c.ai && !c.mine).map(c => c.who))] : [];
  const others = S.videos.filter(x => x.owner === 'me');
  return `<a class="mute" href="#${own ? 'mine' : 'board'}" style="display:inline-block;margin-bottom:6px">← ${own ? '내 영상 목록' : '리뷰하기'}</a>
  <div class="head"><div><h1>${esc(vTitle(v))}</h1><span class="sub">${[own ? '내 영상' : v.owner + (v.link ? '님이 링크로 부탁한 리뷰' : '님의 리뷰 요청'), v.tier, v.result, fmt(v.len), v.code ? '리플레이 코드 ' + v.code : ''].filter(Boolean).map(esc).join(' · ')}</span></div>
    ${own ? `<label class="f" style="flex-direction:row;align-items:center;gap:8px">다른 영상<select id="pickVid" style="width:auto">${others.map(x => `<option value="${x.id}" ${x.id === v.id ? 'selected' : ''}>${esc(vTitle(x))} · ${esc(x.date || '')}</option>`).join('')}</select></label>` : ''}</div>
  ${v.link ? `<div class="panel" style="display:flex;gap:12px;align-items:end;flex-wrap:wrap"><span style="flex:1 1 260px"><b>가입 없이 리뷰해요.</b> <span class="sub">댓글은 이 기기에 저장되고, 다 달면 답장 링크로 ${esc(v.owner)}님에게 보내요.${v.code ? ' 리플레이 코드는 게임 → 경력 → 리플레이에서 넣어요.' : ''}</span></span>${ME ? `<span class="mute">${esc(ME.name)} 이름으로 남겨요</span>` : `<label class="f" style="width:200px">내 닉네임<input id="gName" maxlength="12" value="${esc(S.guest || '')}" placeholder="예: 탱커하는친구"></label>`}</div>` : ''}
  ${!own && v.q ? `<div class="panel"><span class="mute">요청한 사람이 가장 궁금한 점</span><div style="font-size:17px;font-weight:500">"${esc(v.q)}"</div></div>` : ''}
  <section class="cols">
    <div class="stackv">
      <div class="stage" id="stage">
        ${blobs[v.id] ? `<video id="vid" src="${blobs[v.id]}" playsinline preload="metadata"></video>` : v.stored ? `<div class="fake" style="background:linear-gradient(135deg,${v.thumb})"><div><b>영상 불러오는 중…</b><div>이 기기에 저장해 둔 파일을 여는 중이에요.</div></div></div>` : v.lost ? `<div class="fake" style="background:linear-gradient(135deg,${v.thumb})"><div><b>영상 파일이 이 기기에 없어요</b><div>저장 공간이 부족했거나 브라우저 데이터가 지워졌어요. 댓글은 그대로 남아 있어요.</div></div></div>` : v.code ? `<div class="fake" style="background:linear-gradient(135deg,${v.thumb})"><div><span class="mute">리플레이 코드</span><div class="num" style="font-size:clamp(34px,6vw,60px);letter-spacing:6px;color:var(--gold)">${esc(v.code)}</div><div class="num" id="fakeT" style="font-size:28px;color:var(--ink)">${fmt(R.t)}</div><div class="hide-sm">게임에서 경력 → 리플레이에 이 코드를 넣고, 재생 버튼으로 타이머를 맞춰 같이 돌려요.</div></div></div>` : `<div class="fake" style="background:linear-gradient(135deg,${v.thumb})"><div><div class="num" id="fakeT" style="font-size:clamp(40px,7vw,72px);color:var(--ink);text-shadow:0 0 20px rgba(76,201,255,.6)">${fmt(R.t)}</div><div>예시 영상 화면이에요. 직접 녹화한 파일을 올리면 여기서 재생돼요.</div></div></div>`}
        <canvas id="cv" aria-label="드로잉 영역"></canvas>
        <div class="drawbar" role="toolbar" aria-label="드로잉 도구">
          ${[['pen', '펜'], ['arrow', '화살표'], ['circle', '원'], ['text', '글자'], ['eraser', '지우기']].map(([k, n]) => `<button data-tool="${k}" aria-pressed="${R.tool === k}" title="${n}" aria-label="${n}">${I[k]}</button>`).join('')}
        </div>
      </div>
      <div class="ctrl">
        <button class="play" id="playBtn" aria-label="재생/일시정지">${R.playing ? I.pause : I.play}</button>
        <span class="num" id="tNow" style="font-size:18px;width:52px">${fmt(R.t)}</span>
        <div class="track" id="track" role="slider" aria-label="영상 위치" aria-valuemin="0" aria-valuemax="${v.len}" aria-valuenow="${Math.floor(R.t)}" tabindex="0">
          <div class="bar"></div><div class="fill" id="fill" style="width:${R.t / v.len * 100}%"></div>
          ${all.map(c => `<button class="mk ${c.ai ? 'ai' : ''}" style="left:${c.s / v.len * 100}%;background:${CAT[c.cat][0]}" data-seek="${c.id}" title="${fmt(c.s)} ${esc(c.cat)}" aria-label="${fmt(c.s)} ${esc(c.cat)}"></button>`).join('')}
        </div>
        <span class="num mute" style="font-size:16px">${fmt(v.len)}</span>
      </div>
      ${own && v.owner === 'me' && (blobs[v.id] || v.stored || v.ai) ? aiLine(v) : ''}
      ${v.link && !blobs[v.id] && !v.stored ? `<div class="panel" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px"><span style="flex:1 1 240px">${v.code ? '영상 파일도 받았다면 열어서 같이 볼 수 있어요.' : `${esc(v.owner)}님에게 받은 영상 파일을 열어 주세요. 이 기기 안에서만 재생돼요.`}</span><label class="btn ghost sm" for="linkFile">받은 영상 파일 열기</label><input type="file" id="linkFile" accept="video/*" class="sr"></div>` : ''}
      ${own ? shareBox(v) : ''}
      <div class="legend">${Object.keys(CAT).map(k => `<span><i style="background:${CAT[k][0]}${k.startsWith('AI') ? ';border-radius:2px' : ''}"></i>${k} ${all.filter(c => c.cat === k).length}</span>`).join('')}</div>
      <form class="panel stackv" id="cf" style="gap:12px">
        <div class="head"><b style="font-size:17px"><span class="num" id="tAt">${fmt(R.t)}</span>에 댓글 달기</b><span class="mute">영상 위에 그린 드로잉도 함께 저장돼요${R.draft.length ? ` · 지금 ${R.draft.length}개` : ''}</span></div>
        <div class="seg" role="radiogroup" aria-label="댓글 종류">${['고칠 점', '잘한 점', '다음 목표'].map(k => `<button type="button" data-cat="${k}" aria-pressed="${R.cat === k}" style="${R.cat === k ? `background:${CAT[k][0]};color:#0A0E1A;border-color:${CAT[k][0]}` : `color:${CAT[k][0]};border-color:${CAT[k][0]}66`}">${k}</button>`).join('')}</div>
        <div class="seg qtags" aria-label="빠른 태그"><span class="mute" style="align-self:center">빠른 태그</span>${QT.map(q => `<button type="button" data-qtag="${q}" aria-pressed="${R.tags.includes(q)}">#${q}</button>`).join('')}</div>
        <label class="sr" for="cmt">댓글 내용</label>
        <textarea id="cmt" rows="2" placeholder="태그만 눌러도 남길 수 있어요. 예: 궁 쓰고 바로 들어가지 말고, 아나 수면총 빠진 걸 보고 들어가요"></textarea>
        <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="btn ghost" data-clear>드로잉 지우기</button><button class="btn">댓글 남기기</button></div>
        ${own ? '' : v.link ? `<div class="stackv" style="gap:10px;border-top:1px solid #1A2440;padding-top:12px"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span class="sub" style="flex:1 1 240px;font-size:14px">댓글을 다 달았으면 답장 링크를 만들어 ${esc(v.owner)}님에게 보내 주세요 (지금 ${mineN.length}개)</span><button type="button" class="btn" id="replyBtn" ${mineN.length ? '' : 'disabled'}>${v.reply ? '답장 링크 다시 만들기' : '답장 링크 만들기'}</button></div>
          ${v.reply ? `<div class="copyrow"><input readonly id="rpUrl" value="${esc(v.reply)}" aria-label="답장 링크"><button type="button" class="btn sm" data-copy="rpUrl">복사</button></div><span class="mute" style="font-size:13px">이 글을 카톡이나 디스코드로 보내면, ${esc(v.owner)}님이 자기 GG랩에 붙여 넣어 댓글을 받아요.</span>` : ''}</div>` : `<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;border-top:1px solid #1A2440;padding-top:12px"><span class="sub" style="flex:1 1 240px;font-size:14px">댓글 3개 이상, 그중 "고칠 점"이 1개 있으면 리뷰를 보낼 수 있어요 (지금 ${mineN.length}개)</span><button type="button" class="btn" id="submitRv" ${canSubmit ? '' : 'disabled'}>리뷰 보내기 +${10 + ((v.hours || 0) >= 24 ? 5 : 0)}P</button></div>`}
      </form>
    </div>
    <aside class="stackv">
      ${own ? reviewSummary(v) : ''}
      ${revs.length ? `<div class="panel stackv" style="gap:4px;padding:12px 14px"><b>리뷰가 도움이 됐나요?</b><span class="mute" style="font-size:13px">별점이 높은 리뷰어가 게시판 상위 리뷰어로 올라가요</span>${revs.map(w => { const cur = S.ratings[v.id + '|' + w] || 0; return `<div class="rate"><span style="flex:1">${esc(w)}</span>${[1, 2, 3, 4, 5].map(n => `<button class="star" data-rate="${esc(w)}" data-n="${n}" aria-label="${esc(w)}에게 ${n}점" aria-pressed="${cur >= n}">★</button>`).join('')}</div>`; }).join('')}</div>` : ''}
      <div class="seg" aria-label="댓글 거르기">${['전체', '고칠 점', '잘한 점', '다음 목표', 'AI 사망 장면'].map(n => `<button data-filter="${n}" aria-pressed="${R.filter === n}">${n.replace(' 장면', '')}</button>`).join('')}</div>
      <div class="cmts" id="cmts">${list.length ? list.map(c => `<div class="cmt ${R.cur === c.id ? 'cur' : ''}" style="--c:${CAT[c.cat][0]}" id="cm-${c.id}">
        <div class="row"><button class="time num" data-seek="${c.id}">${fmt(c.s)}</button>${chip(c.cat)}<span class="mute" style="margin-left:auto">${esc(c.who)}</span></div>
        ${c.text ? `<p>${esc(c.text)}</p>` : ''}
        ${c.tags?.length ? `<div class="seg" style="gap:6px">${c.tags.map(t => `<span class="tag">#${esc(t)}</span>`).join('')}</div>` : ''}
        ${c.ai ? `<div class="hint">스스로 확인해 보세요: 죽기 5초 전에 아군 힐러가 보였나요?</div>` : ''}
        ${c.ai && own && c.auto ? `<div class="row"><span class="mute">AI가 화면 색으로 찾은 후보예요</span><button class="btn ghost sm" style="margin-left:auto" data-aidel="${c.id}">사망 장면 아니에요</button></div>` : ''}
        <div class="row">${c.draw?.length ? `<span class="tag">드로잉 ${c.draw.length}개</span>` : ''}
          ${c.ai || c.mine ? (c.mine ? '<span class="mute">내가 남김</span>' : '') : own
            ? (S.acked[c.id] ? '<span class="ok" style="margin-left:auto">이해했어요 ✓</span>' : `<button class="btn ghost sm" style="margin-left:auto" data-ack="${c.id}">이해했어요</button>`)
            : ''}
          ${own && !c.ai && c.cat === '고칠 점' ? (S.fixes.some(f => f.from === c.id) ? '<span class="ok">추적 중 ✓</span>' : `<button class="btn ghost sm" data-track="${c.id}" title="판마다 지켰는지 체크해요">추적하기</button>`) : ''}</div>
      </div>`).join('') : '<p class="sub">이 종류의 댓글은 아직 없어요.</p>'}</div>
    </aside>
  </section>`;
}

/* 재생기: 업로드한 파일이면 <video>, 아니면 예시 타이머 */
let tick = null;
const player = () => $('#vid');
function setT(t, keepCur) {
  const v = vidOf(R.vid); R.t = Math.max(0, Math.min(v.len, t));
  const p = player(); if (p && Math.abs(p.currentTime - R.t) > .3) p.currentTime = R.t;
  if (!keepCur && R.cur) { const c = S.comments.find(x => x.id === R.cur); if (c && Math.abs(c.s - R.t) > 2) { R.cur = null; document.querySelectorAll('.cmt.cur').forEach(e => e.classList.remove('cur')); } }
  const set = (s, x) => { const e = $(s); if (e) e.textContent = x; };
  set('#tNow', fmt(R.t)); set('#tAt', fmt(R.t)); set('#fakeT', fmt(R.t));
  const f = $('#fill'); if (f) f.style.width = (R.t / v.len * 100) + '%';
  const tr = $('#track'); if (tr) tr.setAttribute('aria-valuenow', Math.floor(R.t));
  draw();
}
function playToggle(force) {
  R.playing = force ?? !R.playing;
  const p = player();
  if (p) { R.playing ? p.play().catch(() => { R.playing = false; }) : p.pause(); }
  else { clearInterval(tick); if (R.playing) tick = setInterval(() => { if (!$('#stage')) return clearInterval(tick); setT(R.t + .25); if (R.t >= vidOf(R.vid).len) playToggle(false); }, 250); }
  const b = $('#playBtn'); if (b) b.innerHTML = R.playing ? I.pause : I.play;
}
function seekTo(id) {
  const c = S.comments.find(x => x.id === id); if (!c) return;
  playToggle(false); R.cur = id; setT(c.s, true);
  document.querySelectorAll('.cmt').forEach(e => e.classList.toggle('cur', e.id === 'cm-' + id));
  const el = $('#cm-' + id); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/* 드로잉 */
function draw() {
  const cv = $('#cv'); if (!cv) return;
  const W = cv.clientWidth, H = cv.clientHeight, dpr = devicePixelRatio || 1;
  if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  const cur = R.cur && S.comments.find(c => c.id === R.cur);
  const shapes = [...(cur?.draw || []), ...R.draft, ...(R.live ? [R.live] : [])];
  x.lineWidth = 4; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#FF7A1A'; x.shadowColor = 'rgba(255,122,26,.7)'; x.shadowBlur = 8;
  x.font = `700 ${Math.max(16, W / 34)}px 'Noto Sans KR'`;
  for (const s of shapes) try {
    const P = p => [p[0] * W, p[1] * H];
    x.beginPath();
    if (s.t === 'pen') { s.pts.forEach((p, i) => { const [a, b] = P(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); }
    if (s.t === 'arrow') { const [a1, b1] = P(s.a), [a2, b2] = P(s.b), an = Math.atan2(b2 - b1, a2 - a1), L = 18;
      x.moveTo(a1, b1); x.lineTo(a2, b2); x.moveTo(a2, b2); x.lineTo(a2 - L * Math.cos(an - .5), b2 - L * Math.sin(an - .5)); x.moveTo(a2, b2); x.lineTo(a2 - L * Math.cos(an + .5), b2 - L * Math.sin(an + .5)); x.stroke(); }
    if (s.t === 'circle') { const [a1, b1] = P(s.a), [a2, b2] = P(s.b); x.ellipse((a1 + a2) / 2, (b1 + b2) / 2, Math.abs(a2 - a1) / 2 || 1, Math.abs(b2 - b1) / 2 || 1, 0, 0, Math.PI * 2); x.stroke(); }
    if (s.t === 'text') { const [a, b] = P(s.a); x.fillText(String(s.txt).slice(0, 30), a, b); }
  } catch (e) { /* 모양이 깨진 드로잉은 건너뛰어요 */ }
}
function bindCanvas() {
  const cv = $('#cv'); if (!cv) return;
  cv.classList.add('on');
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.onpointerdown = e => {
    if (R.tool === 'eraser') { R.draft = []; draw(); return; }
    playToggle(false);
    const p = pos(e);
    if (R.tool === 'text') { textAt(p, e); return; }
    cv.setPointerCapture(e.pointerId);
    R.live = R.tool === 'pen' ? { t: 'pen', pts: [p] } : { t: R.tool, a: p, b: p };
  };
  cv.onpointermove = e => { if (!R.live) return; const p = pos(e); R.live.t === 'pen' ? R.live.pts.push(p) : (R.live.b = p); draw(); };
  cv.onpointerup = () => { if (!R.live) return; R.draft.push(R.live); R.live = null; draw(); };
}
function textAt(p, e) {
  const st = $('#stage'), r = st.getBoundingClientRect();
  const inp = document.createElement('input'); inp.type = 'text'; inp.placeholder = '글자 입력 후 Enter';
  Object.assign(inp.style, { position: 'absolute', left: (e.clientX - r.left) + 'px', top: (e.clientY - r.top - 22) + 'px', width: '200px', zIndex: 3 });
  st.appendChild(inp); inp.focus();
  const done = ok => { if (ok && inp.value.trim()) { R.draft.push({ t: 'text', a: p, txt: inp.value.trim().slice(0, 30) }); draw(); } inp.remove(); };
  inp.onkeydown = k => { if (k.key === 'Enter') { k.preventDefault(); done(true); } if (k.key === 'Escape') done(false); };
  inp.onblur = () => done(true);
}

/* ---------- 업로드 ---------- */
let U = { scope: 'community', boost: true, file: null, len: 0, mode: 'file', code: '' };
const codeOk = () => U.mode === 'code' && /^[A-Z0-9]{6}$/.test(U.code || '');
const canUp = () => U.mode === 'code' ? codeOk() : !!U.file;
function upload() {
  const hero = U.hero || '라인하르트';
  return `<div class="head"><h1>영상 올리기</h1><span class="mute">영상 보기와 댓글은 언제나 무료예요</span></div>
  <form class="cols" id="uf">
    <div class="stackv">
      <div class="seg" role="radiogroup" aria-label="무엇으로 올릴까요">${[['file', '영상 파일'], ['code', '리플레이 코드만']].map(([k, n]) => `<button type="button" data-umode="${k}" aria-pressed="${U.mode === k}">${n}</button>`).join('')}</div>
      ${U.mode === 'code' ? `<div class="panel stackv" style="gap:10px"><b style="font-size:18px">리플레이 코드만으로 리뷰 받기</b><span class="sub">녹화 파일이 없어도 돼요. 리뷰어가 게임 안에서 코드로 경기를 보면서 시간대별로 댓글을 달아요.</span>
        <div class="grid4"><label class="f">리플레이 코드 <span class="mute">6자리</span><input id="codeIn" name="rcode" maxlength="6" placeholder="예: 7Q2K9M" autocapitalize="characters" autocomplete="off" value="${esc(U.code)}"></label><label class="f">경기 길이 (분)<input name="mins" type="number" min="1" max="40" value="10"></label></div>
        <span class="mute" style="font-size:13px">오버워치 리플레이는 게임 업데이트가 나오면 볼 수 없게 돼요. 업데이트 전에 리뷰를 받아 두세요. AI 사망 장면 찾기는 영상 파일이 있어야 돼요.</span></div>` : `<label class="drop panel" id="drop" for="file">${I.upload}
        <b style="font-size:18px">${U.file ? esc(U.file.name) : '녹화한 영상 파일을 끌어 놓거나 눌러서 고르세요'}</b>
        <span class="sub">${U.file ? `${(U.file.size / 1048576).toFixed(1)}MB · ${U.len ? fmt(U.len) : '길이 읽는 중'} · 올리면 AI가 사망 장면을 표시해요` : 'MP4, WebM · OBS나 지포스 익스피리언스로 직접 녹화한 파일'}</span>
        <input type="file" id="file" accept="video/*" class="sr"></label>`}
      <fieldset class="panel stackv" style="border:0;margin:0">
        <legend class="sr">경기 정보</legend><h2>경기 정보</h2>
        <div class="grid4">
          <label class="f">맵<select name="map">${MAPS.map(m => `<option>${m}</option>`).join('')}</select></label>
          <label class="f">영웅<select name="hero" id="heroSel">${Object.entries(HEROES).map(([r, hs]) => `<optgroup label="${r}">${hs.map(h => `<option ${h === hero ? 'selected' : ''}>${h}</option>`).join('')}</optgroup>`).join('')}</select></label>
          <label class="f">티어<select name="tier">${TIERS.flatMap(t => [1, 2, 3, 4, 5].map(d => `${t} ${d}`)).map(t => `<option ${t === S.tier ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="f">결과<select name="result"><option>패배</option><option>승리</option></select></label>
        </div>
        ${U.mode === 'code' ? '' : `<label class="f">리플레이 코드 <span class="mute">선택 · 리뷰어가 게임 안에서 다른 시점으로 볼 수 있어요</span><input type="text" name="code" maxlength="6" placeholder="예: 7Q2K9M" autocapitalize="characters"></label>`}
        <label class="f">가장 궁금한 점<textarea name="q" rows="3" id="qBox" placeholder="예: 2라운드 한타를 왜 계속 지는지 모르겠어요. 제가 너무 일찍 들어가는 건가요?"></textarea></label>
        <div class="seg"><span class="mute" style="align-self:center">자주 묻는 것:</span>${['포지션', '궁극기 타이밍', '한타 진입', '쿨다운 관리'].map(c => `<button type="button" data-q="${c}">${c}</button>`).join('')}</div>
      </fieldset>
    </div>
    <aside class="stackv">
      <h2>누구에게 피드백 받을까요?</h2>
      ${[['friends', '친구·팀원에게만', '링크를 받은 사람만 볼 수 있어요. 팀 스크림 복기에 좋아요.'], ['community', '커뮤니티에 리뷰 요청', '리뷰 요청 게시판에 올라가요. 같은 영웅을 하는 높은 티어 플레이어가 봐줘요.'], ['me', '나만 보기', 'AI 사망 장면 표시만 받고 혼자 복기해요.']]
        .map(([k, t, d]) => `<button type="button" class="scope" data-scope="${k}" aria-pressed="${U.scope === k}"><b>${t}</b><span class="sub" style="font-size:14px">${d}</span></button>`).join('')}
      ${U.scope === 'community' ? `<label class="check"><input type="checkbox" id="boost" ${U.boost ? 'checked' : ''} ${S.points < 30 ? 'disabled' : ''}><span><b>30P 써서 게시판 위쪽에 노출</b><br><span class="mute">보유 ${S.points}P · 리뷰를 해주면 포인트가 쌓여요</span></span></label>` : ''}
      <button class="btn" style="min-height:52px;font-size:17px" ${canUp() ? '' : 'disabled'}>${U.scope === 'community' ? '게시판에 리뷰 요청 올리기' : U.scope === 'friends' ? '올리고 공유 링크 받기' : '올리기'}</button>
      ${canUp() ? '' : `<span class="mute" id="upHint">${U.mode === 'code' ? '리플레이 코드 6자리를 넣으면 버튼이 켜져요.' : '영상 파일을 고르면 버튼이 켜져요.'}</span>`}
    </aside>
  </form>`;
}
function takeFile(f) {
  if (!f || !f.type.startsWith('video/')) { toast('영상 파일만 올릴 수 있어요'); return; }
  U.file = f; U.len = 0; U.url = URL.createObjectURL(f);
  const v = document.createElement('video'); v.preload = 'metadata'; v.src = U.url;
  v.onloadedmetadata = () => { U.len = isFinite(v.duration) ? Math.round(v.duration) || 0 : 0; if (route() === 'upload') render(); };
  render();
}
function submitUpload(fd) {
  if (!canUp()) return;
  const id = 'u' + Date.now(), byCode = U.mode === 'code', len = byCode ? Math.max(1, Math.min(40, +fd.get('mins') || 10)) * 60 : U.len || 600;
  const d = new Date(), code = byCode ? U.code : String(fd.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const v = { id, owner: 'me', map: fd.get('map'), hero: fd.get('hero'), tier: fd.get('tier'), result: fd.get('result'), date: `${d.getMonth() + 1}월 ${d.getDate()}일`, len, thumb: byCode ? '#2B2B4A,#3A2E22' : '#2B3550,#3A2E22' };
  if (code) v.code = code;
  if (byCode) v.kind = 'code';
  S.videos.unshift(v);
  if (!byCode) {
    blobs[id] = U.url;
    GG.Videos.put(id, U.file).then(() => { v.stored = true; save(); GG.Videos.persist(); })
      .catch(() => toast('이 기기 저장 공간이 부족해서, 영상은 이번 방문 동안만 볼 수 있어요'));
    aiScan(id);
  }
  if (U.scope === 'friends') makeShare(id);
  if (U.scope === 'community') {
    S.board[id] = { hours: 0, reviews: 0, boosted: U.boost && S.points >= 30, q: fd.get('q') || '전체적으로 봐주세요.', code: !!code };
    if (S.board[id].boosted) addPts(-30, `우선 노출 24시간 · ${v.map} 요청`);
  }
  save(); U = { scope: 'community', boost: true, file: null, len: 0, mode: 'file', code: '' };
  R = { ...R, vid: id, t: 0, cur: null, draft: [], filter: '전체' };
  toast(byCode ? '리플레이 코드로 올렸어요' : '올렸어요. 이제 장면마다 피드백을 받을 수 있어요');
  location.hash = 'review';
}

/* ---------- 게시판 ---------- */
/* 예시 리뷰어 기록 [이름, 리뷰 수, 별점 합, 평가 수] + 내가 준 별점을 더해서 순위를 매겨요 */
const REV = [['다이아힐러', 23, 85, 18], ['탱커하는친구', 17, 53, 12], ['마스터윈스턴', 12, 48, 10], ['루시우빌런', 9, 27, 7], ['용검', 6, 17, 4]];
function leaders() {
  const m = {}; REV.forEach(([name, reviews, sum, cnt]) => m[name] = { name, reviews, sum, cnt, vids: new Set() });
  for (const [k, n] of Object.entries(S.ratings || {})) { const [vid, who] = [k.slice(0, k.indexOf('|')), k.slice(k.indexOf('|') + 1)]; const r = m[who] || (m[who] = { name: who, reviews: 0, sum: 0, cnt: 0, vids: new Set() }); r.sum += n; r.cnt++; if (!REV.some(x => x[0] === who)) r.vids.add(vid); }
  return Object.values(m).map(r => ({ ...r, reviews: r.reviews || r.vids.size, avg: r.cnt ? r.sum / r.cnt : 0, score: (r.sum + 3.5 * 3) / (r.cnt + 3) })).sort((a, b) => b.score - a.score);
}
let B = { role: '전체', tier: '전체', sort: 'old', tab: 'req' };
const boardHead = () => `<div class="head"><div><h1>리뷰하기</h1><span class="sub">다른 사람 영상에 피드백을 남기면 포인트가 쌓여요</span></div></div>
  <div class="seg" role="tablist">${[['req', '리뷰 요청'], ['mine', `내가 한 리뷰 ${S.myReviews.length}`]].map(([k, n]) => `<button role="tab" data-btab="${k}" aria-pressed="${B.tab === k}" aria-selected="${B.tab === k}">${n}</button>`).join('')}</div>`;
function myReviews() {
  return `<section class="stackv">${S.myReviews.length ? S.myReviews.map(r => `<div class="panel kv"><span><b>${esc(r.t)}</b><br><span class="mute">${esc(r.m)}</span></span><b class="num" style="color:var(--gold)">${esc(r.p)}</b></div>`).join('')
    : '<div class="panel"><b>아직 남긴 리뷰가 없어요.</b> <span class="sub">리뷰 요청 탭에서 영상을 골라 보세요.</span></div>'}</section>`;
}
function board() {
  if (B.tab === 'mine') return boardHead() + myReviews();
  const reqs = S.videos.filter(v => !v.link && v.owner !== 'me').map(v => ({ ...v, ...(S.board[v.id] || {}), mine: v.owner === 'me', role: roleOf(v.hero) }))
    .filter(q => B.role === '전체' || q.role === B.role)
    .filter(q => B.tier === '전체' || tierVal(q.tier) <= tierVal(S.tier))
    .sort((a, b) => (!!b.boosted - !!a.boosted) || (B.sort === 'old' ? b.hours - a.hours : a.hours - b.hours));
  const ago = h => h < 1 ? '방금' : h < 24 ? h + '시간 전' : Math.floor(h / 24) + '일 전';
  const rk = S.helpfulCount >= 40 ? 'rank-tactician' : 'rank-analyst';
  return `${boardHead()}
  <form id="pf" class="panel copyrow" style="flex-wrap:wrap"><label class="f" style="flex:1 1 260px">친구가 보낸 리뷰 부탁 열기 <span class="mute">카톡이나 디스코드로 받은 코드를 통째로 붙여 넣어요</span><input name="r" placeholder="GG랩 리뷰 코드예요… r=1abc" autocomplete="off"></label><button class="btn ghost sm" style="align-self:end">열기</button></form>
  <section class="cols">
    <div class="stackv">
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end">
        <div class="seg">${['전체', '탱커', '공격', '지원'].map(n => `<button data-role="${n}" aria-pressed="${B.role === n}">${ROLE_IC[n] || ''} ${n}</button>`).join('')}</div>
        <span style="flex:1"></span>
        <label class="f" style="width:150px">티어<select id="bTier"><option value="전체">전체</option><option value="me" ${B.tier !== '전체' ? 'selected' : ''}>내 티어 이하</option></select></label>
        <label class="f" style="width:150px">정렬<select id="bSort"><option value="old">오래 기다린 순</option><option value="new" ${B.sort === 'new' ? 'selected' : ''}>최신순</option></select></label>
      </div>
      ${reqs.map(q => `<div class="panel req" style="${q.boosted ? 'box-shadow:inset 0 0 0 1px #8A5A20' : ''}">
        <div class="th" style="background:linear-gradient(135deg,${q.thumb})"><span class="chip num">${fmt(q.len)}</span></div>
        <div style="flex:1">
          <div class="seg" style="gap:6px;align-items:center">${q.boosted ? '<span class="chip" style="background:#3A2A12;color:var(--gg2)">우선 노출</span>' : ''}
            <span class="chip" style="background:#111A30;color:${TC[q.tier.split(' ')[0]]}">${tierIc(q.tier)}${esc(q.tier)}</span>
            <span class="tag">${ROLE_IC[q.role]} ${esc(q.hero)}</span><span class="tag">${esc(q.map)}</span>${q.kind === 'clip' ? '<span class="tag">사망 장면만</span>' : ''}${q.kind === 'code' ? '<span class="tag">리플레이 코드만</span>' : q.code ? '<span class="tag">리플레이 코드 있음</span>' : ''}</div>
          <q>${esc(q.q)}</q>
          <span class="mute">${esc(q.owner)} · ${ago(q.hours)} · 리뷰 ${q.reviews}개</span>
        </div>
        <div class="r"><span class="plus num">+${10 + (q.hours >= 24 ? 5 : 0)}P</span><a class="btn sm" href="#review" data-go="${q.id}">리뷰하기</a></div>
      </div>`).join('') || '<p class="sub">조건에 맞는 요청이 없어요.</p>'}
    </div>
    <aside class="stackv">
      <a class="panel" href="#points" style="display:flex;align-items:center;gap:10px;color:var(--ink)"><span style="flex:1">내 리뷰 포인트 <span class="mute">· 쌓는 법과 쓰는 곳</span></span><b class="num" style="font-size:22px;color:var(--gold)">${S.points}P</b></a>
      <div class="panel">
        <h2 style="margin-bottom:2px">별점 높은 리뷰어</h2><span class="mute" style="font-size:13px">받은 사람이 준 별점 평균 · 평가가 적으면 조금 낮게 쳐요</span>
        ${leaders().slice(0, 5).map((r, i) => `<div class="lead"><span class="num">${i + 1}</span><b style="flex:1;display:flex;align-items:center;gap:6px">${esc(r.name)}${i === 0 ? `<span style="width:22px;display:inline-flex">${I.mvp}</span>` : ''}</b><span class="mute"><b style="color:var(--gold)">★${r.avg.toFixed(1)}</b> · 평가 ${r.cnt} · 리뷰 ${r.reviews}</span></div>`).join('')}
        <div class="lead" style="border-top:1px solid #1A2440;margin-top:6px"><span style="width:32px;display:inline-flex">${I[rk]}</span><span style="flex:1">나 · 분석가</span><span class="mute">도움 ${S.helpfulCount}</span></div>
      </div>
    </aside>
  </section>`;
}
function submitReview() {
  const v = vidOf(R.vid), mine = cmtsOf(v.id).filter(c => c.mine);
  const bonus = (v.hours || 0) >= 24 ? 5 : 0, before = S.points;
  addPts(10, `리뷰 남김 · ${v.map} ${v.hero}`);
  if (bonus) addPts(bonus, `오래 기다린 요청 보너스 · ${v.map}`);
  v.reviews = (v.reviews || 0) + 1;
  S.myReviews.unshift({ t: `${v.map} · ${v.hero} · ${v.tier}`, m: `댓글 ${mine.length}개` + (mine.some(c => c.draw?.length) ? ', 드로잉 있음' : ''), p: `+${10 + bonus}P` });
  S.last = { vid: v.id, owner: v.owner, title: `${v.map} · ${v.hero} · ${v.tier}`, bonus, before, after: S.points,
    n: { '잘한 점': mine.filter(c => c.cat === '잘한 점').length, '고칠 점': mine.filter(c => c.cat === '고칠 점').length, '다음 목표': mine.filter(c => c.cat === '다음 목표').length, '드로잉': mine.filter(c => c.draw?.length).length } };
  save(); location.hash = 'done';
}
function done() {
  const L = S.last;
  if (!L) return `<div class="panel hero-s"><h1>아직 보낸 리뷰가 없어요</h1><a class="btn" href="#board">게시판에서 리뷰할 영상 고르기</a></div>`;
  const next = S.videos.filter(v => v.owner !== 'me' && !v.link && v.id !== L.vid).slice(0, 3);
  return `<section class="panel hero-s">
    <span class="num" style="color:var(--cy);letter-spacing:3px">REVIEW COMPLETE</span>
    <h1>리뷰를 보냈어요. GG!</h1>
    <p class="sub" style="margin:0">${esc(L.owner)}님에게 알림이 갔어요. "도움이 됐어요"를 받으면 +15P가 더 들어와요.</p>
    <div class="seg" style="justify-content:center"><span class="chip num" style="background:#3A3212;color:var(--gold);font-size:18px">+10P 리뷰</span>${L.bonus ? '<span class="chip num" style="background:#3A3212;color:var(--gold);font-size:18px">+5P 오래 기다린 요청</span>' : ''}</div>
    <span class="num" style="font-size:24px">${L.before}P → <span style="color:var(--gold)">${L.after}P</span></span>
  </section>
  <section class="cols">
    <div class="panel stackv"><h2>내가 남긴 리뷰</h2><span class="sub">${esc(L.title)}</span>
      <div class="stats">${Object.entries(L.n).map(([k, n]) => `<div class="stat"><span class="num" style="color:${CAT[k]?.[0] || 'var(--ink)'}">${n}</span><span class="mute">${k}</span></div>`).join('')}</div>
      <a class="btn ghost" href="#review" data-go="${L.vid}">리뷰 다시 보기</a></div>
    <aside class="stackv"><div class="head"><h2>이어서 리뷰할 영상</h2><a href="#board">전체 보기</a></div>
      ${next.map(v => `<a class="panel" href="#review" data-go="${v.id}" style="color:var(--ink);display:block"><b>${esc(v.hero)} · ${esc(v.tier)}</b> <span class="mute">· ${v.hours}시간 기다림</span><div class="sub" style="margin-top:4px">"${esc(v.q)}"</div><span class="plus num">+${10 + (v.hours >= 24 ? 5 : 0)}P</span></a>`).join('')}</aside>
  </section>`;
}

/* ---------- 포인트 ---------- */
const SHOP = [['우선 노출 24시간', 30, '내 리뷰 요청을 게시판 위쪽에 올려요. 먼저 눈에 띄어서 리뷰가 빨리 달려요.'], ['상위 리뷰어에게 요청', 80, '전술가 이상 리뷰어 중 같은 영웅을 하는 사람에게 직접 요청을 보내요.'], ['유료 기능 7일 체험', 100, 'AI "왜 죽었나" 초안, 긴 영상 보관, 성장 리포트를 7일 동안 써 봐요.'], ['닉네임 색 바꾸기', 150, '게시판과 댓글에서 닉네임을 등급 색으로 표시해요.']];
function points() {
  const plus = S.log.filter(l => l.a > 0).reduce((a, l) => a + l.a, 0), minus = S.log.filter(l => l.a < 0).reduce((a, l) => a - l.a, 0);
  return `<div class="head"><h1>내 정보</h1></div>${pTabs('points')}
  <section class="panel" style="display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between">
    <div><h2>내 리뷰 포인트</h2><div class="big num">${S.points}P</div><span class="sub">지금까지 +${plus}P 적립 · −${minus}P 사용 · 현금으로 바꿀 수 없어요</span></div>
    <a class="btn" href="#board">리뷰하고 포인트 받기</a></section>
  <section class="stackv"><h2>포인트 쓰기</h2><div class="shop">${SHOP.map(([n, c, d], i) => `<div class="panel"><div class="head"><b style="font-size:17px">${n}</b><span class="num" style="color:var(--gold);font-size:20px">${c}P</span></div><span class="sub" style="font-size:14px;flex:1">${d}</span>
      ${S.points >= c ? `<button class="btn sm" data-buy="${i}">사용하기</button>` : `<button class="btn ghost sm" disabled>${c - S.points}P 더 모으면 쓸 수 있어요</button>`}</div>`).join('')}</div></section>
  <section class="cols">
    <div class="panel"><h2 style="margin-bottom:8px">내역</h2>${S.log.map(l => `<div class="kv"><span><span class="mute num" style="margin-right:10px">${esc(l.d)}</span>${esc(l.t)}</span><b class="num" style="color:${l.a > 0 ? 'var(--gold)' : '#FF8A3D'};white-space:nowrap">${l.a > 0 ? '+' : '−'}${Math.abs(l.a)}P</b></div>`).join('')}</div>
    <aside class="panel"><h2 style="margin-bottom:8px">쌓는 법</h2><div class="kv"><span>리뷰 1개 남기기</span><b class="num">+10P</b></div><div class="kv"><span>하루 넘게 기다린 요청 리뷰</span><b class="num">+5P</b></div><div class="kv"><span>"도움이 됐어요" 받기</span><b class="num">+15P</b></div><div class="kv"><span>이달의 MVP 리뷰어</span><b class="num">+200P</b></div>
      <p class="mute" style="margin:10px 0 0">댓글 하나만 남긴 리뷰는 적립되지 않아요. 최소 댓글 3개, 그중 "고칠 점" 1개가 필요해요.</p></aside>
  </section>`;
}

/* ---------- 성장 그래프: 판마다 지킨 고칠 점 비율 ---------- */
function gameChart() {
  const g = S.games.slice(-10); if (!g.length) return '';
  const W = 640, H = 210, L = 58, B = 30, T = 24, bw = Math.min(40, (W - L - 10) / g.length - 10), step = (W - L - 10) / g.length;
  const y = p => T + (H - T - B) * (1 - p), last = g[g.length - 1];
  const bars = g.map((x, i) => {
    const p = x.n ? x.k / x.n : 0, cx = L + step * i + step / 2, top = y(p), h = Math.max(0, y(0) - top), r = Math.min(4, h);
    const path = h ? `M${cx - bw / 2},${y(0)}V${top + r}Q${cx - bw / 2},${top} ${cx - bw / 2 + r},${top}H${cx + bw / 2 - r}Q${cx + bw / 2},${top} ${cx + bw / 2},${top + r}V${y(0)}Z` : '';
    return `<g class="gbar"><title>${x.d} · 고칠 점 ${x.n}개 중 ${x.k}개 지킴 (${Math.round(p * 100)}%)</title><rect x="${cx - step / 2}" y="${T}" width="${step}" height="${H - T - B}" fill="transparent"/>${path ? `<path d="${path}" fill="#3DF0A8"/>` : ''}<text x="${cx}" y="${H - 10}" text-anchor="middle" class="ax${(g.length - 1 - i) % 2 ? ' odd' : ''}">${x.d}</text></g>`;
  }).join('');
  const grid = [0, .5, 1].map(p => `<line x1="${L}" x2="${W - 6}" y1="${y(p)}" y2="${y(p)}" stroke="#24345A" stroke-width="1"/><text x="${L - 8}" y="${y(p) + 4}" text-anchor="end" class="ax">${p * 100}%</text>`).join('');
  const lp = last.n ? last.k / last.n : 0, lx = L + step * (g.length - 1) + step / 2;
  const avg = a => a.length ? a.reduce((s, x) => s + (x.n ? x.k / x.n : 0), 0) / a.length : 0, h1 = g.slice(0, Math.floor(g.length / 2)), h2 = g.slice(Math.floor(g.length / 2));
  const diff = Math.round((avg(h2) - avg(h1)) * 100);
  return `<section class="panel stackv" style="gap:8px"><div class="head"><h2>판마다 지킨 고칠 점</h2><span class="mute">최근 ${g.length}판 · ${h1.length && diff ? `앞쪽 판보다 <b style="color:var(--ink)">${diff > 0 ? '+' : ''}${diff}%p</b>` : '판을 더 기록하면 변화가 보여요'}</span></div>
    <svg class="gchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="최근 ${g.length}판 동안 고칠 점을 지킨 비율 막대 그래프">${grid}${bars}<text x="${lx}" y="${y(lp) - 8}" text-anchor="middle" class="val">${Math.round(lp * 100)}%</text></svg>
    <details><summary class="mute">표로 보기</summary><table class="gtable"><thead><tr><th>날짜</th><th>지킨 것</th><th>비율</th></tr></thead><tbody>${g.map(x => `<tr><td>${x.d}</td><td>${x.k} / ${x.n}</td><td>${x.n ? Math.round(x.k / x.n * 100) : 0}%</td></tr>`).join('')}</tbody></table></details>
  </section>`;
}

/* ---------- 프로필 ---------- */
let P = { tab: 'growth' };
const pTabs = (cur = P.tab) => `<div class="seg" role="tablist">${[['growth', '성장 기록'], ['reviewer', '리뷰어 활동'], ['points', '포인트'], ['prefs', '알림 설정']].map(([k, n]) => `<button role="tab" data-ptab="${k}" aria-pressed="${cur === k}" aria-selected="${cur === k}">${n}</button>`).join('')}</div>`;
function profile() {
  const o = S.onb || { roles: ['탱커'], heroes: ['라인하르트', '자리야'], goal: '다이아' };
  const st = { '해결': ['#0F3026', '#3DF0A8'], '진행 중': ['#33200F', '#FF8A3D'], '새로 생김': ['#3A1524', '#FF7FA0'] };
  const fx = [...S.fixes].sort((a, b) => !!a.done - !!b.done).map(f => [f.done ? '해결' : f.log.length <= 1 ? '새로 생김' : '진행 중', f.title, f.done ? `${f.done.replace('.', '월 ')}일 해결 · ${f.log.length}판 만에` : `처음 지적 ${f.since} · 지금 ${streak(f)}판 연속 지킴`, pipStr(f)]);
  const mineV = new Set(S.videos.filter(v => v.owner === 'me').map(v => v.id));
  const got = S.comments.filter(c => mineV.has(c.vid) && !c.ai && !c.mine);
  const tagN = {}; got.filter(c => c.cat === '고칠 점').forEach(c => (c.tags || []).forEach(t => tagN[t] = (tagN[t] || 0) + 1));
  return `<section class="panel" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">
    <div style="width:72px;height:72px;display:grid;place-items:center;background:#2B2013;color:var(--gg);font-family:'Black Han Sans';font-size:34px;clip-path:var(--cut)">픽</div>
    <div style="flex:1 1 240px"><h1>${esc(S.me)}</h1><span class="sub">${esc(o.roles.join(', '))} · ${esc(o.heroes.join(', '))} · ${esc(S.tier)} · 이번 시즌 목표 ${esc(o.goal)}</span></div>
    <span style="width:56px;display:inline-flex">${I['rank-analyst']}</span><span><b>분석가</b><br><span class="mute">리뷰어 등급</span></span></section>
  <section class="panel" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="flex:1 1 260px">${ME ? `<b>${esc(ME.name)}</b> 계정으로 로그인돼 있어요. <span class="mute">이 기기에만 저장돼요.</span>` : `<b>손님으로 쓰는 중이에요.</b> <span class="mute">가입하면 지금 기록이 내 계정으로 옮겨져요.</span>`}</span>${ME ? '<button class="btn ghost sm" data-logout>로그아웃</button>' : '<a class="btn sm" href="#login">가입 · 로그인</a>'}</section>
  <div class="stats">${[[String(got.length), '받은 피드백', 'var(--ink)'], [String(S.fixes.filter(f => f.done).length), '해결한 고칠 점', 'var(--mint)'], [String(S.myReviews.length + 8), '리뷰해 준 영상', 'var(--cy)'], [S.points + 'P', '리뷰 포인트', 'var(--gold)']].map(([v, l, c]) => `<div class="panel stat"><span class="num" style="color:${c}">${v}</span><span class="mute">${l}</span></div>`).join('')}</div>
  ${pTabs()}
  ${P.tab === 'prefs' ? prefsBox() : P.tab === 'growth' ? `${gameChart()}<section class="cols"><div class="panel stackv"><h2>고칠 점 지난 기록</h2><span class="sub" style="font-size:14px">같은 고칠 점이 5판 연속 다시 지적되지 않으면 "해결"로 바뀌어요.</span>
      ${fx.map(([s, t, m, p]) => `<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:10px 0;border-bottom:1px solid #1A2440"><span class="chip" style="background:${st[s][0]};color:${st[s][1]}">${s}</span><div style="flex:1 1 200px"><b>${t}</b><div class="mute">${m}</div></div><div class="pips" aria-label="최근 5판 중 지적 없이 지나간 판 ${p.split('o').length - 1}개">${pip(p)}</div></div>`).join('')}
      <div class="legend"><span><i style="background:#3DF0A8"></i>지적 없이 지나간 판</span><span><i style="background:#FF8A3D"></i>다시 지적된 판</span><span><i style="background:#24345A"></i>아직 안 한 판</span></div></div>
    <aside class="panel"><h2 style="margin-bottom:8px">칭찬 많이 받은 플레이</h2>${[['고지대 먼저 잡기', 6], ['방벽으로 저격 각 막기', 4], ['궁 연계 콜', 3]].map(([n, c]) => `<div class="kv"><span>${n}</span><b class="num" style="color:var(--cy)">×${c}</b></div>`).join('')}
      <h2 style="margin:18px 0 8px">자주 지적받은 부분</h2>${Object.entries(tagN).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, c]) => `<div class="kv"><span>#${esc(n)}</span><b class="num" style="color:var(--gg2)">×${c}</b></div>`).join('') || '<p class="mute" style="margin:0">리뷰어가 빠른 태그를 달면 여기 모여요.</p>'}</aside></section>`
  : `<section class="cols"><div class="stackv"><div class="panel"><h2>리뷰어 등급</h2><p style="margin:8px 0 4px">분석가 → 다음 등급 <b>전술가</b>까지 "도움이 됐어요" ${S.helpfulCount} / 40</p><div class="meter"><i style="width:${S.helpfulCount / 40 * 100}%;background:var(--gg)"></i></div></div>
      <div class="panel"><h2 style="margin-bottom:10px">배지</h2><div class="badges">${[['rank-rookie', '루키', 1], ['rank-analyst', '분석가', 1], ['rank-tactician', '전술가', 0], ['rank-master', '마스터', 0], ['mvp', '이달의 MVP', 0]].map(([k, n, on]) => `<div class="${on ? '' : 'off'}">${I[k]}<span>${n}</span></div>`).join('')}</div><p class="mute" style="margin:10px 0 0">흐린 배지는 아직 못 받은 배지예요.</p></div></div>
    <aside class="panel"><h2 style="margin-bottom:8px">최근 남긴 리뷰</h2>${S.myReviews.slice(0, 6).map(r => `<div class="kv"><span><b>${esc(r.t)}</b><br><span class="mute">${esc(r.m)}</span></span><b class="num" style="color:var(--gold)">${esc(r.p)}</b></div>`).join('')}</aside></section>`}`;
}

/* ---------- 알림 ---------- */
let A = { tab: '전체' };
function alerts() {
  const items = ALERTS.map((a, i) => ({ ...a, i, un: i < 3 && !S.read[i] && !S.read.all })).filter(a => A.tab === '전체' || a.k === A.tab);
  return `<div class="head"><div><h1>알림</h1><span class="sub">안 읽은 알림 ${unread()}개</span></div><button class="btn ghost sm" data-readall>모두 읽음</button></div>
  <section class="cols"><div class="stackv">
    <div class="seg">${['전체', '피드백', '포인트', '시스템'].map(n => `<button data-atab="${n}" aria-pressed="${A.tab === n}">${n}</button>`).join('')}</div>
    ${['오늘', '이번 주'].map(g => { const l = items.filter(a => a.g === g); return l.length ? `<h3 class="sub">${g}</h3>` + l.map(a => `<a class="noti ${a.un ? 'un' : ''}" href="#${a.go}" data-read="${a.i}" ${a.go === 'review' ? 'data-go="v1"' : ''}><span class="ic" style="color:${a.c}">${I[a.ic]}</span><span style="flex:1"><b style="font-weight:${a.un ? 700 : 500}">${a.t}</b><br><span class="mute">${a.s}</span></span><span class="mute" style="white-space:nowrap">${a.ago}</span></a>`).join('') : ''; }).join('')}
  </div>
  <aside class="panel"><h2 style="margin-bottom:6px">알림 설정</h2><p class="sub" style="margin:0 0 10px">어떤 알림을 받을지는 내 정보에서 바꿔요.</p><a class="btn ghost sm" href="#profile" data-ptab-go="prefs">알림 설정 열기</a></aside></section>`;
}

/* ---------- 시작하기 ---------- */
let O = { step: 0, roles: [], heroes: [], tier: '플래티넘', goal: '다이아', goals: [] };
function start() {
  const tg = (arr, n, max) => `aria-pressed="${arr.includes(n)}"`;
  const steps = `<div class="steps">${[1, 2, 3].map(i => `<i class="${i <= O.step ? 'on' : ''}"></i>`).join('')}</div>`;
  const nav = `<div style="display:flex;gap:10px;justify-content:space-between;margin-top:18px"><button class="btn ghost" data-ostep="-1">이전</button>${O.step < 3 ? `<button class="btn" data-ostep="1" ${O.step === 1 && !O.roles.length || O.step === 2 && !O.heroes.length ? 'disabled' : ''}>다음</button>` : '<button class="btn" data-ofinish>GG랩 시작하기</button>'}</div>`;
  if (O.step === 0) return landing();
  const body = O.step === 1 ? `<h2>주로 어떤 역할을 하나요?</h2><p class="sub">여러 개 골라도 돼요. 게시판에서 같은 역할의 요청을 먼저 보여 드려요.</p><div class="pick">${['탱커', '공격', '지원'].map(n => `<button data-orole="${n}" ${tg(O.roles, n)}>${ROLE_IC[n]} ${n}</button>`).join('')}</div>`
    : O.step === 2 ? `<h2>주로 하는 영웅을 골라 주세요</h2><p class="sub">최대 3명. 같은 영웅을 하는 리뷰어를 연결할 때 써요. (${O.heroes.length} / 3)</p>${(O.roles.length ? O.roles : Object.keys(HEROES)).map(r => `<h3 class="sub" style="margin:12px 0 6px">${r}</h3><div class="pick">${HEROES[r].map(h => `<button data-ohero="${h}" ${tg(O.heroes, h)}>${h}</button>`).join('')}</div>`).join('')}`
    : `<h2>지금 티어와 목표</h2><p class="sub">지금 티어</p><div class="pick">${TIERS.map(t => `<button data-otier="${t}" aria-pressed="${O.tier === t}" style="color:${TC[t]}">${tierIc(t)}${t}</button>`).join('')}</div>
       <p class="sub">이번 시즌 목표</p><div class="pick">${TIERS.map(t => `<button data-ogoalt="${t}" aria-pressed="${O.goal === t}" style="color:${TC[t]}">${tierIc(t)}${t}</button>`).join('')}</div>
       <p class="sub">가장 늘리고 싶은 것</p><div class="pick">${['포지션', '궁극기 타이밍', '한타 진입', '쿨다운 관리', '에임', '소통·콜'].map(g => `<button data-ogoal="${g}" ${tg(O.goals, g)}>${g}</button>`).join('')}</div>`;
  return `<section class="panel onb">${steps}${body}${nav}</section>`;
}


/* ---------- 첫 시작화면 (화려한 히어로) ---------- */
window.GG_LAND = window.GG_LAND || 'stairs';
function sil(seed, n, base, amp, fill, jag) { // 실루엣 능선
  let r = seed, x = 0, d = `M0 400 L0 ${base}`; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i <= n; i++) { x = i * 1600 / n; const y = base - rnd() * amp; d += jag ? ` L${x - 1600 / n / 2} ${y - rnd() * 30} L${x} ${y}` : ` L${x} ${y}`; }
  return `<path d="${d} L1600 400Z" fill="${fill}"/>`;
}
function particles(kind, n) {
  let r = 7; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const cols = kind === 'confetti' ? ['#FF7A1A', '#4CC9FF', '#FFD447', '#3DF0A8', '#FF4D7D', '#EAF0FF'] : ['#FFB347', '#FF7A1A', '#FFD447'];
  return Array.from({ length: n }, () => `<i class="${kind}" style="left:${(rnd() * 100).toFixed(1)}%;--d:${(rnd() * -12).toFixed(2)}s;--t:${(6 + rnd() * 8).toFixed(1)}s;--s:${(kind === 'confetti' ? 6 + rnd() * 6 : 2 + rnd() * 4).toFixed(1)}px;--x:${(rnd() * 120 - 60).toFixed(0)}px;background:${cols[Math.floor(rnd() * cols.length)]}"></i>`).join('');
}
const TROPHY = `<svg viewBox="0 0 120 140" class="trophy" aria-hidden="true"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#FFB347"/><stop offset=".5" stop-color="#FFF1B8"/><stop offset="1" stop-color="#FF9A1A"/></linearGradient></defs><path d="M30 10h60v30c0 22-13 38-30 40-17-2-30-18-30-40z" fill="url(#tg)"/><path d="M30 18H12c0 18 8 28 20 30M90 18h18c0 18-8 28-20 30" fill="none" stroke="#FFC94A" stroke-width="6"/><rect x="52" y="80" width="16" height="22" fill="#FFB347"/><rect x="34" y="102" width="52" height="12" fill="#FFC94A"/><rect x="26" y="114" width="68" height="16" rx="2" fill="#B8641A"/><path d="M48 32h24l-6 10h-12z" fill="#FFF8DC" opacity=".6"/></svg>`;
function landLayers(v) {
  if (v === 'art') return `<div class="lx sky"></div><div class="lx rays"></div><div class="lx sun"></div>
    <svg class="lx ridge" viewBox="0 0 1600 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${sil(3, 9, 210, 120, '#3A1E3A', 1)}${sil(5, 14, 280, 90, '#1D1230', 1)}${sil(9, 22, 340, 60, '#0B0815', 0)}</svg>
    <div class="lx embers">${particles('ember', 46)}</div><div class="lx vign"></div>`;
  if (v === 'stage') return `<div class="lx arena"></div><div class="lx screen"><span>GG</span></div>
    <div class="lx spots"><i class="sp a"></i><i class="sp b"></i><i class="sp c"></i><i class="sp d"></i></div>
    <div class="lx floorg"></div><div class="lx trophyw">${TROPHY}</div>
    <svg class="lx crowd" viewBox="0 0 1600 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${Array.from({ length: 70 }, (_, i) => { const x = i * 23 + (i % 3) * 5, h = 40 + ((i * 37) % 30); return `<circle cx="${x}" cy="${200 - h}" r="11" fill="#06070F"/><rect x="${x - 14}" y="${200 - h + 8}" width="28" height="${h}" rx="10" fill="#06070F"/>${i % 9 === 0 ? `<rect x="${x - 2}" y="${200 - h - 40}" width="4" height="34" fill="#06070F" transform="rotate(${i % 2 ? 12 : -12} ${x} ${200 - h})"/><circle cx="${x}" cy="${200 - h - 42}" r="4" fill="#FFF3C4" class="phone"/>` : ''}`; }).join('')}</svg>
    <div class="lx conf">${particles('confetti', 60)}</div>`;
  return `<div class="lx burst"></div><div class="lx burst2"></div><div class="lx bigtype">GG</div>
    <div class="lx float f1"><div class="panel"><b>이번 주 고칠 점 3개</b><div class="fl"><span class="num">1</span>궁 쓰고 바로 앞으로 나감</div><div class="fl"><span class="num">2</span>엄폐 없이 열린 각</div><div class="fl"><span class="num">3</span>한타 전 생존기 먼저 씀</div></div></div>
    <div class="lx float f2"><div class="panel"><div class="seg" style="gap:6px"><span class="chip" style="background:#3A2A12;color:#FF9A4D">고칠 점</span><b class="num">03:42</b></div><p style="margin:6px 0 0">궁 쓰고 바로 들어가지 말고, 수면총 빠진 걸 보고 들어가요.</p></div></div>
    <div class="lx float f3"><div class="panel"><div class="mtl">${[8, 22, 31, 45, 52, 66, 78, 90].map((p, i) => `<i style="left:${p}%;background:${['#4CC9FF', '#FF7A1A', '#4CC9FF', '#FF4D7D', '#3DF0A8', '#FF7A1A', '#FF4D7D', '#FF7A1A'][i]}"></i>`).join('')}</div><span class="mute">AI가 찾은 사망 장면 7개</span></div></div>
    <div class="lx sparks">${particles('ember', 30)}</div>`;
}
function landStairs() {
  const st = [['1', '영상 올리기', '클립 하나면 충분해요', '#FF8A3D', 20.9, 77.3], ['2', '고수가 짚어 줘요', '초 단위 댓글과 그림', '#8E62FF', 50.2, 64.2], ['3', '고칠 점 3개', '이번 주 숙제 완성', '#2FD1BD', 79.5, 51]];
  const lab = (c) => st.map(([n, t, d, col, x, y]) => `<div class="${c}" ${c === 'slab' ? `style="left:${x - 2}%;top:${y + 1}%"` : ''}><i style="background:${col}">${n}</i><div><b>${t}</b><small>${d}</small></div></div>`).join('');
  return `<section class="land land-stairs">
    <div class="sl-in">
      <div class="sl-text">
        <span class="sl-pill">오버워치 플레이 리뷰</span>
        <h1 class="sl-title">고칠 점만<br>쏙쏙 골라<br><em>쌓아 드려요</em></h1>
        <p class="sl-sub">영상 올리고, 고수 댓글 받고, 이번 주 고칠 점 3개까지. 세 계단이면 실력이 올라가요.</p>
        <div class="sl-cta"><button class="btn xl" data-ostep="1">내 영상 올리기 ▶</button><a class="btn ghost xl" href="#board">리뷰 구경하기</a></div>
        ${ME ? '' : '<a class="sl-login" href="#login">이미 계정이 있어요 · 로그인</a>'}
        <div class="sl-facts"><div><b class="num">무료</b><span>영상 보기·댓글</span></div><div><b class="num">3단계</b><span>올리기 → 댓글 → 고칠 점</span></div><div><b class="num">1분</b><span>가입 없이 둘러보기</span></div></div>
      </div>
      <div class="sl-art"><img src="bg/stairs.png" alt="영상 올리기, 고수 댓글, 고칠 점 3개로 이어지는 3D 계단 그림" width="1600" height="1300">${lab('slab')}</div>
      <div class="sl-list">${lab('sli')}</div>
    </div></section>`;
}
function landing() {
  const v = window.GG_LAND;
  if (v === 'stairs') return landStairs();
  return `<section class="land land-${v}">
    <div class="lbg" aria-hidden="true">${landLayers(v)}</div>
    <div class="lin">
      <span class="kick num">GG · LAB &nbsp;/&nbsp; 오버워치 경기 복기</span>
      <h1 class="ltitle">진 판도 이긴 판도,<br><em>같이 복기하면</em> 늘어요</h1>
      <p class="lsub">녹화한 경기를 올리면 친구·팀원·커뮤니티 리뷰어가 장면마다 피드백을 남겨요. 쌓인 피드백은 매주 "고칠 점 3개"로 정리돼요.</p>
      <div class="lcta"><button class="btn xl" data-ostep="1">Discord로 시작하기</button><button class="btn ghost xl" data-ostep="1">카카오로 시작하기</button><button class="btn ghost xl" data-ostep="1">Google로 시작하기</button></div>
      <a class="lpeek" href="#home">가입 없이 둘러보기 →</a>
      <div class="lfeat">${[['chat', '장면마다 댓글·드로잉', '03:42처럼 시점에 바로 남겨요'], ['death', 'AI 사망 장면 표시', '어디서 죽었는지 먼저 찾아 줘요'], ['fix', '매주 고칠 점 3개', '같은 지적을 모아 순위로 정리해요']].map(([ic, t, d]) => `<div class="lf">${I[ic]}<b>${t}</b><span>${d}</span></div>`).join('')}</div>
      <span class="mute">영상 보기와 댓글은 항상 무료예요. 로그인 연결은 아직 준비 중이라 버튼을 누르면 바로 다음 단계로 넘어가요.</span>
    </div></section>`;
}

/* ---------- AI 사망 장면 찾기 ---------- */
const scans = {};
function aiLine(v) {
  const a = v.ai || {};
  const msg = a.state === 'run' ? `<b>AI가 영상을 살펴보는 중</b> <span class="num" id="aiProg">${Math.round((a.p || 0) * 100)}%</span> <span class="mute">끝나면 사망 장면 후보가 타임라인에 빨간 점으로 생겨요</span>`
    : a.state === 'done' ? `<b>AI 분석 끝</b> <span class="mute">${a.n ? `사망 장면 후보 ${a.n}곳을 찾았어요. 화면이 회색으로 바뀐 순간이라 틀릴 수 있어요.` : (a.reason || '화면이 회색으로 바뀌는 장면을 찾지 못했어요.')}</span>`
    : a.state === 'fail' ? `<b>AI 분석을 못 했어요</b> <span class="mute">${esc(a.reason || '이 파일은 브라우저에서 화면을 읽을 수 없어요.')}</span>`
    : `<b>아직 AI로 살펴보지 않은 영상이에요</b>`;
  if (v.kind === 'clip') { const src = vidOf(v.from);
    return `<div class="panel ailine" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px">${I.death || ''}<span style="flex:1 1 240px"><b>사망 장면 ${(v.clips || []).length}개만 잘라 만든 영상이에요</b> <span class="mute">장면마다 죽기 전 10초부터 담았어요 · 리뷰어는 ${fmt(v.len)}만 보면 돼요</span></span>${src ? `<a class="btn ghost sm" href="#review" data-go="${src.id}">원본 보기</a>` : ''}</div>`; }
  const cp = clipping[v.id], hasFile = blobs[v.id] || v.stored, deaths = cmtsOf(v.id).filter(c => c.ai).length;
  const again = a.state !== 'run' && !cp && hasFile ? `<button class="btn ghost sm" data-aiscan="${v.id}">${a.state ? '다시 살펴보기' : 'AI로 살펴보기'}</button>` : '';
  const cut = cp ? `<span style="flex:1 1 100%"><b>사망 장면만 자르는 중</b> <span class="num" id="clipProg">${Math.round(cp.p * 100)}%</span> <span class="mute">장면 길이만큼 재생하면서 새 영상을 만들어요. 이 화면을 열어 두세요.</span></span>`
    : a.state === 'done' && deaths && hasFile ? `<button class="btn sm" data-clip="${v.id}">사망 장면만 잘라서 리뷰 받기</button>` : '';
  return `<div class="panel ailine" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px">${I.death || ''}<span style="flex:1 1 240px">${msg}</span>${again}${cut}</div>`;
}
async function aiScan(id) {
  const v = vidOf(id); if (!v || scans[id]) return;
  let src = blobs[id];
  if (!src) { try { const b = await GG.Videos.get(id); if (b) src = blobs[id] = URL.createObjectURL(b); } catch (e) {} }
  if (!src) { v.ai = { state: 'fail', reason: '영상 파일이 이 기기에 없어요' }; save(); return; }
  scans[id] = true; v.ai = { state: 'run', p: 0 }; save();
  if (route() === 'review' && R.vid === id) rerender();
  let last = 0;
  try {
    const r = await GG.findDeaths(src, { onProgress: p => { v.ai.p = p; const e = $('#aiProg'); if (e && R.vid === id) e.textContent = Math.round(p * 100) + '%'; if (Date.now() - last > 3000) { last = Date.now(); save(); } } });
    S.comments = S.comments.filter(c => !(c.vid === id && c.auto));
    r.deaths.forEach((t, i) => S.comments.push({ id: id + 'd' + i, vid: id, s: Math.round(t), cat: 'AI 사망 장면', who: 'AI 자동 표시', text: '화면이 회색으로 바뀌었어요. 이 근처에서 죽었을 가능성이 높아요. 앞뒤 5초를 같이 보세요.', ai: true, auto: true }));
    if (r.dur && Math.abs(v.len - r.dur) > 1) v.len = Math.round(r.dur);
    v.ai = { state: 'done', n: r.deaths.length, reason: r.reason };
    toast(r.deaths.length ? `AI가 사망 장면 후보 ${r.deaths.length}곳을 찾았어요` : 'AI 분석이 끝났어요');
  } catch (e) { v.ai = { state: 'fail', reason: typeof e === 'string' ? e : '' }; }
  delete scans[id]; save();
  if (route() === 'review' && R.vid === id) rerender();
}
/* ---------- 리뷰 한 줄 요약: 고칠 점 댓글의 태그(없으면 낱말)로 주제를 묶어 많이 나온 3가지 ---------- */
const TOPIC = [['궁 타이밍', /궁/], ['한타 진입', /진입|한타|들어가|돌진/], ['포지션', /위치|엄폐|포지션|서 있|노출|고지대|각이 열/], ['시야·각', /시야|저격|위도우/], ['스킬 낭비', /낭비|깨질|깨뜨|일찍 (내|써|쓰)/], ['쿨다운', /쿨|생존기/], ['소통', /콜|소통|핑|말해/]];
const topicsOf = c => { if (c.tags?.length) return c.tags; const t = TOPIC.filter(([, re]) => re.test(c.text || '')).map(([n]) => n); return t; };
function reviewSummary(v) {
  const cs = cmtsOf(v.id).filter(c => !c.ai && !c.mine && c.cat === '고칠 점'); if (!cs.length) return '';
  const m = {};
  cs.forEach(c => topicsOf(c).forEach(t => { const x = m[t] || (m[t] = { n: 0, who: new Set(), first: c }); x.n++; x.who.add(c.who); }));
  const top = Object.entries(m).sort((a, b) => b[1].n - a[1].n || b[1].who.size - a[1].who.size).slice(0, 3);
  const people = new Set(cs.map(c => c.who)).size;
  const line = top.length ? `리뷰어 ${people}명이 가장 많이 짚은 건 <b>#${esc(top[0][0])}</b> (${top[0][1].n}번)이에요.` : `고칠 점 댓글 ${cs.length}개가 있지만 주제로 묶지 못했어요. 리뷰어가 빠른 태그를 달면 더 정확해져요.`;
  return `<div class="panel stackv sumbox" style="gap:6px;padding:12px 14px"><b>리뷰 한 줄 요약</b><p style="margin:0">${line}</p>
    ${top.map(([k, x], i) => `<button class="sumrow" data-seek="${x.first.id}" title="처음 나온 장면으로"><span class="num">${i + 1}</span><span style="flex:1">#${esc(k)}</span><span class="mute">${x.n}번 · ${x.who.size}명</span><span class="num mute">${fmt(x.first.s)}</span></button>`).join('')}
    <span class="mute" style="font-size:12px">고칠 점 댓글 ${cs.length}개를 태그와 낱말로 이 기기에서 모아 셌어요</span></div>`;
}

/* ---------- 사망 장면만 자르기 ---------- */
const clipping = {};
function clipPlan(v) { // 죽기 10초 전 ~ 3초 후, 겹치면 합쳐요
  const ds = [...new Set(cmtsOf(v.id).filter(c => c.ai).map(c => c.s))].sort((a, b) => a - b), r = [];
  ds.forEach(d => { const a = Math.max(0, d - 10), b = Math.min(v.len, d + 3); if (b - a < 1) return; const l = r[r.length - 1]; if (l && a <= l[1]) { l[1] = Math.max(l[1], b); l[2].push(d); } else r.push([a, b, [d]]); });
  return r;
}
async function makeClips(id) {
  const v = vidOf(id); if (!v || clipping[id]) return;
  let src = blobs[id];
  if (!src) { try { const b = await GG.Videos.get(id); if (b) src = blobs[id] = URL.createObjectURL(b); } catch (e) {} }
  const plan = clipPlan(v);
  if (!src || !plan.length) { toast(src ? '자를 사망 장면이 없어요' : '영상 파일이 이 기기에 없어요'); return; }
  clipping[id] = { p: 0 }; rerender();
  try {
    const blob = await GG.clipScenes(src, plan.map(([a, b]) => [a, b]), { onProgress: p => { clipping[id].p = p; const e = $('#clipProg'); if (e) e.textContent = Math.round(p * 100) + '%'; } });
    if (!blob.size) throw '영상을 만들지 못했어요';
    const nid = 'u' + Date.now(), len = Math.round(plan.reduce((s, [a, b]) => s + b - a, 0));
    const nv = { id: nid, owner: 'me', map: v.map, hero: v.hero, tier: v.tier, result: v.result, date: v.date, len, thumb: '#3A1524,#2B3550', kind: 'clip', from: id, clips: plan.map(([a, b]) => [a, b]) };
    if (v.code) nv.code = v.code;
    S.videos.unshift(nv); blobs[nid] = URL.createObjectURL(blob);
    GG.Videos.put(nid, blob).then(() => { nv.stored = true; save(); }).catch(() => toast('저장 공간이 부족해서, 잘라 낸 영상은 이번 방문 동안만 볼 수 있어요'));
    let off = 0, n = 0;
    plan.forEach(([a, b, ds], i) => { ds.forEach(d => S.comments.push({ id: nid + 'd' + n++, vid: nid, s: Math.round(off + d - a), cat: 'AI 사망 장면', who: 'AI 자동 표시', text: `장면 ${i + 1} · 원본 ${fmt(d)}에서 화면이 회색으로 바뀌었어요. 바로 앞 10초를 봐 주세요.`, ai: true })); off += b - a; });
    nv.ai = { state: 'done', n };
    S.board[nid] = { hours: 0, reviews: 0, boosted: false, q: `사망 장면 ${n}개만 모았어요 (${fmt(len)}). 왜 죽었는지 봐 주세요.`, code: !!v.code };
    save();
    R = { ...R, vid: nid, t: 0, cur: null, draft: [], tags: [], filter: '전체' };
    toast(`사망 장면 ${n}개만 담은 ${fmt(len)}짜리 영상을 만들고 리뷰 요청을 올렸어요`);
  } catch (e) { toast(typeof e === 'string' ? e : '이 브라우저에서는 영상을 자르지 못했어요'); }
  finally { delete clipping[id]; if (route() === 'review') rerender(); }
}

function rerender() { const tx = $('#cmt')?.value; render(); if (tx && $('#cmt')) $('#cmt').value = tx; }
function ensureBlob(v) {
  if (!v || blobs[v.id] || !v.stored || loadingVid[v.id]) return;
  loadingVid[v.id] = true;
  GG.Videos.get(v.id).then(b => { if (b) blobs[v.id] = URL.createObjectURL(b); else { v.stored = false; v.lost = true; save(); } })
    .catch(() => { v.stored = false; v.lost = true; save(); })
    .finally(() => { delete loadingVid[v.id]; if (route() === 'review' && R.vid === v.id) rerender(); });
}

/* ---------- 링크로 리뷰 부탁하기 ----------
   서버가 없어서 링크 안에 내용을 담아요. 영상 파일은 링크에 못 담아서 따로 보내야 해요(리플레이 코드는 그대로 담겨요). */
function shareBox(v) {
  if (!v.share) return `<div class="panel" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px"><span style="flex:1 1 240px">친구·팀원에게도 부탁하고 싶나요? <span class="mute">가입 없이 링크만 열면 돼요</span></span><button type="button" class="btn ghost sm" data-share="${v.id}">리뷰 부탁 링크 만들기</button></div>`;
  return `<div class="panel stackv" style="gap:10px"><div class="head"><b style="font-size:17px">친구·팀원에게 리뷰 부탁하기</b><span class="mute">가입 없이 링크만 열면 돼요</span></div>
    <div class="copyrow"><input readonly id="shUrl" value="${esc(v.share)}" aria-label="리뷰 부탁 링크"><button type="button" class="btn sm" data-copy="shUrl">복사</button></div>
      <span class="mute" style="font-size:13px">${v.kind === 'code' ? '리플레이 코드가 링크에 들어 있어요. ' : '영상 파일은 링크에 안 담겨요. 디스코드 같은 곳으로 파일도 같이 보내 주세요. '}복사해서 카톡이나 디스코드로 보내면, 친구는 GG랩 "리뷰하기" 맨 위 "친구가 보낸 리뷰 부탁 열기"에 넣어서 열어요. 친구가 답장을 보내면 아래에 붙여 넣어 주세요.</span>
    <form id="pf" class="copyrow"><input name="r" placeholder="친구가 보낸 답장 링크 붙여넣기" aria-label="친구가 보낸 답장 링크" autocomplete="off"><button class="btn ghost sm">가져오기</button></form></div>`;
}
async function makeShare(id) {
  const v = vidOf(id); if (!v) return;
  try {
    v.share = GG.Share.url(await GG.Share.pack({ k: 'req', v: 1, id: v.id, from: ME ? ME.name : S.me, map: v.map, hero: v.hero, tier: v.tier, result: v.result, len: v.len, q: S.board[id]?.q || v.q || '', code: v.code || '' }));
    save();
  } catch (e) { toast('링크를 만들지 못했어요'); }
  if (route() === 'review' && R.vid === id) rerender();
}
async function makeReply() {
  const v = vidOf(R.vid); if (!v) return;
  const c = cmtsOf(v.id).filter(c => c.mine).map(c => ({ s: c.s, cat: c.cat, text: c.text, tags: c.tags, draw: c.draw }));
  try { v.reply = GG.Share.url(await GG.Share.pack({ k: 'rep', v: 1, id: v.id, who: ME ? ME.name : (S.guest || '친구'), at: Date.now(), c })); save(); toast('답장 링크를 만들었어요. 복사해서 보내 주세요'); }
  catch (e) { toast('링크를 만들지 못했어요'); }
  rerender();
}
const SHAPES = ['pen', 'arrow', 'circle', 'text'];
async function openShared(str) {
  let o; try { o = await GG.Share.unpack(str); } catch (e) { toast(typeof e === 'string' ? e : '링크를 열 수 없어요'); return false; }
  const id = String(o.id || '').replace(/[^\w]/g, '').slice(0, 40); if (!id) { toast('링크 내용이 맞지 않아요'); return false; }
  if (o.k === 'req') {
    const v = vidOf(id);
    if (v && v.owner === 'me') toast('내가 만든 리뷰 부탁 링크예요');
    else {
      const nv = { id, owner: String(o.from || '친구').slice(0, 12), map: String(o.map || '').slice(0, 20), hero: String(o.hero || '').slice(0, 20), tier: String(o.tier || '').slice(0, 12), result: String(o.result || '').slice(0, 4), len: Math.max(10, Math.min(7200, Math.round(+o.len) || 600)), q: String(o.q || '').slice(0, 300), link: true, thumb: '#2B3550,#3A2E22', hours: 0, reviews: 0 };
      const code = String(o.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (code) nv.code = code;
      if (v) Object.assign(v, nv); else S.videos.push(nv);
      save(); toast(`${nv.owner}님의 리뷰 부탁을 열었어요`);
    }
  } else {
    const v = vidOf(id);
    if (!v || v.owner !== 'me') { toast('이 답장 링크는 영상을 올린 사람의 기기에서 열어야 해요'); return false; }
    const who = String(o.who || '친구').slice(0, 12), list = Array.isArray(o.c) ? o.c.slice(0, 200) : [];
    S.comments = S.comments.filter(c => !(c.vid === id && c.link && c.who === who));
    let n = 0;
    list.forEach((c, i) => {
      if (!c || !['고칠 점', '잘한 점', '다음 목표'].includes(c.cat)) return;
      const draw = Array.isArray(c.draw) ? c.draw.filter(x => x && SHAPES.includes(x.t)).slice(0, 20) : [];
      S.comments.push({ id: 'l' + (+o.at || 0) + '_' + i, vid: id, s: Math.max(0, Math.min(v.len, Math.floor(+c.s) || 0)), cat: c.cat, who, text: String(c.text || '').slice(0, 500), tags: Array.isArray(c.tags) ? c.tags.filter(t => QT.includes(t)) : [], draw: draw.length ? draw : undefined, ago: '방금 · 링크로 받음', link: true });
      n++;
    });
    save(); toast(`${who}님 리뷰 댓글 ${n}개를 가져왔어요`);
  }
  R = { ...R, vid: id, t: 0, cur: null, draft: [], tags: [], filter: '전체' };
  return true;
}
async function takeHashLink() {
  const ok = await openShared(location.hash.slice(3));
  location.replace(ok ? '#review' : '#home'); render();
}

/* ---------- 로그인 (이 기기 계정) ---------- */
let L = { tab: 'signup', err: '', busy: false };
function login() {
  if (ME) return `<section class="panel stackv" style="max-width:520px;margin:0 auto"><h1>${esc(ME.name)}님으로 로그인돼 있어요</h1><p class="sub">내 댓글, 포인트, 올린 영상이 이 계정에 저장돼요.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="#home">홈으로</a><button class="btn ghost" data-logout>로그아웃</button></div></section>`;
  const su = L.tab === 'signup';
  return `<section class="panel stackv" style="max-width:520px;margin:0 auto">
    <div class="seg" role="tablist">${[['signup', '처음이에요 (가입)'], ['login', '계정이 있어요 (로그인)']].map(([k, n]) => `<button role="tab" data-ltab="${k}" aria-pressed="${L.tab === k}" aria-selected="${L.tab === k}">${n}</button>`).join('')}</div>
    <h1>${su ? '닉네임 하나로 가입' : '로그인'}</h1>
    <form id="lf" class="stackv" style="gap:12px">
      <label class="f">닉네임<input name="name" autocomplete="username" maxlength="12" required placeholder="예: 픽셀탱커" value="${esc(L.name || '')}"></label>
      <label class="f">비밀번호 <span class="mute">${su ? '6자 이상' : ''}</span><input name="pw" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" required minlength="${su ? 6 : 1}"></label>
      ${L.err ? `<p role="alert" style="margin:0;color:var(--pink);font-weight:700">${esc(L.err)}</p>` : ''}
      <button class="btn" ${L.busy ? 'disabled' : ''}>${L.busy ? '잠시만요…' : su ? '가입하고 시작하기' : '로그인'}</button>
    </form>
    <p class="mute" style="margin:0">${su ? '지금 쓰던 댓글, 포인트, 영상은 새 계정으로 그대로 옮겨져요. ' : ''}계정은 지금 이 기기(브라우저)에만 만들어져요. 다른 기기에서 같은 계정으로 들어오려면 서버를 연결해야 해요.</p>
  </section>`;
}
async function submitLogin(fd) {
  if (L.busy) return; L.busy = true; L.err = ''; L.name = fd.get('name'); render();
  try {
    if (L.tab === 'signup') {
      const u = await GG.Auth.signup(fd.get('name'), fd.get('pw'));
      ME = u; S.me = u.name; save();
      toast(`${u.name}님, 가입했어요`);
    } else {
      const u = await GG.Auth.login(fd.get('name'), fd.get('pw'));
      ME = u; S = tidy(GG.Data.load(u.id) || { ...SEED(), onb: S.onb }); S.me = u.name; save();
      toast(`${u.name}님, 다시 왔네요`);
    }
    L = { tab: 'signup', err: '', busy: false };
    location.hash = S.onb ? 'home' : 'start';
  } catch (e) { L.busy = false; L.err = typeof e === 'string' ? e : '잠시 후 다시 해 주세요'; render(); }
}
function logout() {
  GG.Auth.logout(); ME = null; S = tidy(GG.Data.load(null) || SEED());
  Object.keys(blobs).forEach(k => delete blobs[k]);
  toast('로그아웃했어요'); location.hash = 'home'; render();
}

/* ---------- 라우터 ---------- */
const VIEWS = { home, mine, review, upload, board, profile, points, alerts, start, done, login };
const route = () => { const h = location.hash.slice(1); return VIEWS[h] ? h : 'home'; };
function render() {
  const r = route(); clearInterval(tick); R.playing = false;
  document.body.classList.toggle('is-land', r === 'start' && O.step === 0);
  chrome(r);
  $('#app').innerHTML = VIEWS[r]();
  if (r === 'review') {
    ensureBlob(vidOf(R.vid));
    bindCanvas(); setT(R.t, true);
    const p = player();
    if (p) { p.ontimeupdate = () => { if (R.playing) setT(p.currentTime); }; p.onended = () => playToggle(false); p.onloadedmetadata = () => { const v = vidOf(R.vid); if (p.duration && isFinite(p.duration) && v.kind !== 'clip' && Math.abs(v.len - p.duration) > 1) { v.len = Math.round(p.duration); save(); } setT(R.t, true); }; }
  }
}
let lastRoute = null;
addEventListener('hashchange', () => { if (location.hash.startsWith('#r=')) { takeHashLink(); return; } const r = route(); render(); if (r !== lastRoute) { scrollTo(0, 0); $('#app').focus({ preventScroll: true }); } lastRoute = r; });
addEventListener('resize', () => draw());

/* 클릭 처리 (위임) */
document.addEventListener('click', e => {
  const t = e.target.closest('button,a,[data-seek]'); if (!t) return;
  const d = t.dataset;
  if (d.go) { if (d.go !== R.vid) R = { ...R, vid: d.go, t: 0, cur: null, draft: [], tags: [], filter: '전체' }; if (d.at) { R.t = +d.at; R.cur = S.comments.find(c => c.vid === d.go && c.s === +d.at)?.id || null; } if (location.hash === '#review') { e.preventDefault(); render(); } }
  if (d.aiscan) aiScan(d.aiscan);
  if (d.clip) makeClips(d.clip);
  if (d.aidel) { S.comments = S.comments.filter(c => c.id !== d.aidel); const v = vidOf(R.vid); if (v.ai?.n) v.ai.n--; save(); rerender(); toast('지웠어요. 알려 줘서 고마워요'); }
  if (d.ltab) { L.tab = d.ltab; L.err = ''; render(); }
  if (t.hasAttribute('data-logout')) logout();
  if (d.ack) { S.acked[d.ack] = true; save(); render(); toast('확인했다고 리뷰어에게 알려 줄게요'); }
  if (d.share) makeShare(d.share);
  if (t.id === 'replyBtn') makeReply();
  if (d.copy) { const inp = $('#' + d.copy); if (inp) { inp.select(); const ok = () => toast('복사했어요'), fb = () => { try { document.execCommand('copy') ? ok() : toast('링크를 길게 눌러 복사해 주세요'); } catch (er) { toast('링크를 길게 눌러 복사해 주세요'); } }; navigator.clipboard?.writeText ? navigator.clipboard.writeText(inp.value).then(ok, fb) : fb(); } }
  if (d.qtag) { R.tags = R.tags.includes(d.qtag) ? R.tags.filter(x => x !== d.qtag) : [...R.tags, d.qtag]; t.setAttribute('aria-pressed', R.tags.includes(d.qtag)); }
  if (d.rate) { const k = R.vid + '|' + d.rate, n = +d.n; S.ratings[k] = S.ratings[k] === n ? 0 : n; if (!S.ratings[k]) delete S.ratings[k]; save(); rerender(); toast(S.ratings[k] ? `${d.rate}님에게 별점 ${n}점을 줬어요` : '별점을 지웠어요'); }
  if (d.coach) { coachAsk(d.coach, COACH_Q.find(([k]) => k === d.coach)[1]); return; }
  if (t.hasAttribute('data-coachclear')) { COACH = []; coachSave(); const r = $('#coach'); if (r) r.outerHTML = coachBox(); return; }
  if (d.href && d.go) { R = { ...R, vid: d.go, t: +d.at || 0, cur: null, draft: [], tags: [], filter: '전체' }; location.hash = 'review'; return; }
  if (d.track) { const c = S.comments.find(x => x.id === d.track); if (c && !S.fixes.some(f => f.from === c.id)) { const dt = new Date(); S.fixes.push({ id: 'f' + Date.now(), from: c.id, title: (c.text || (c.tags || []).join(', ') || '고칠 점').slice(0, 40), vid: c.vid, at: c.s, tags: c.tags || [], since: `${dt.getMonth() + 1}월 ${dt.getDate()}일`, log: [] }); save(); rerender(); toast('홈에서 판마다 지켰는지 체크할 수 있어요'); } }
  if (d.umode) { U.mode = d.umode; render(); }
  if (d.seek) { e.preventDefault(); seekTo(d.seek); }
  if (d.tool) { R.tool = d.tool; if (d.tool === 'eraser') { R.draft = []; draw(); } document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === R.tool)); }
  if (d.cat) { R.cat = d.cat; const tx = $('#cmt').value; render(); $('#cmt').value = tx; }
  if (d.filter) { R.filter = d.filter; render(); }
  if (t.hasAttribute('data-clear')) { R.draft = []; draw(); }
  if (t.id === 'playBtn') playToggle();
  if (t.id === 'submitRv') submitReview();
  if (d.scope) { U.scope = d.scope; render(); }
  if (d.q) { const q = $('#qBox'); q.value = (q.value ? q.value + ' ' : '') + `${d.q} 쪽을 봐주세요.`; }
  if (d.role) { B.role = d.role; render(); }
  if (d.buy) { const [n, c] = SHOP[d.buy]; if (S.points >= c) { addPts(-c, n); render(); toast(`${n} 사용 완료 · −${c}P`); } }
  if (d.ptab) { if (d.ptab === 'points') { location.hash = 'points'; return; } P.tab = d.ptab; if (route() !== 'profile') location.hash = 'profile'; else render(); }
  if (d.ptabGo) P.tab = d.ptabGo;
  if (d.btab) { B.tab = d.btab; render(); }
  if (d.jump) { e.preventDefault(); const el = document.getElementById(d.jump); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
  if (d.atab) { A.tab = d.atab; render(); }
  if (t.hasAttribute('data-readall')) { S.read.all = true; save(); render(); }
  if (d.read) { S.read[d.read] = true; save(); }
  if (d.ostep) { O.step = Math.max(0, Math.min(3, O.step + +d.ostep)); render(); }
  if (d.orole) { O.roles = O.roles.includes(d.orole) ? O.roles.filter(x => x !== d.orole) : [...O.roles, d.orole]; render(); }
  if (d.ohero) { O.heroes = O.heroes.includes(d.ohero) ? O.heroes.filter(x => x !== d.ohero) : O.heroes.length < 3 ? [...O.heroes, d.ohero] : O.heroes; render(); }
  if (d.otier) { O.tier = d.otier; render(); }
  if (d.ogoalt) { O.goal = d.ogoalt; render(); }
  if (d.ogoal) { O.goals = O.goals.includes(d.ogoal) ? O.goals.filter(x => x !== d.ogoal) : [...O.goals, d.ogoal]; render(); }
  if (t.hasAttribute('data-ofinish')) { S.onb = { roles: O.roles, heroes: O.heroes, goal: O.goal, goals: O.goals }; S.tier = O.tier + ' 2'; save(); toast('준비 끝! 첫 영상을 올려 보세요'); location.hash = 'home'; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'pickVid') { R = { ...R, vid: t.value, t: 0, cur: null, draft: [] }; render(); }
  if (t.id === 'file') takeFile(t.files[0]);
  if (t.id === 'linkFile' && t.files[0]) { const f = t.files[0], v = vidOf(R.vid); if (!f.type.startsWith('video/')) toast('영상 파일만 열 수 있어요'); else { blobs[v.id] = URL.createObjectURL(f); GG.Videos.put(v.id, f).then(() => { v.stored = true; save(); }).catch(() => {}); render(); } }
  if (t.id === 'boost') U.boost = t.checked;
  if (t.id === 'heroSel') U.hero = t.value;
  if (t.id === 'bTier') { B.tier = t.value; render(); }
  if (t.id === 'bSort') { B.sort = t.value; render(); }
  if (t.dataset.pref) { S.prefs[t.dataset.pref] = t.checked; save(); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'gName') { S.guest = t.value.trim().slice(0, 12); save(); }
  if (t.id === 'codeIn') { U.code = t.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (t.value !== U.code) t.value = U.code; const b = $('#uf button.btn:not([type=button])'); if (b) b.disabled = !canUp(); const h = $('#upHint'); if (h) h.hidden = canUp(); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'pf') { const r = new FormData(e.target).get('r'); if (r) openShared(r).then(ok => { if (!ok) return; if (route() === 'review') render(); else location.hash = 'review'; }); }
  if (e.target.id === 'coachF') { const q = String(new FormData(e.target).get('q') || '').trim(); if (!q) return; coachAsk(coachIntent(q), q.slice(0, 80)); $('#coachF input')?.focus(); return; }
  if (e.target.id === 'gf') {
    const fd = new FormData(e.target), picked = S.fixes.filter(f => !f.done && fd.get(f.id) !== null);
    if (!picked.length) { toast('지켰는지 하나 이상 골라 주세요'); return; }
    let k = 0; const solved = [];
    picked.forEach(f => { const ok = fd.get(f.id) === '1'; f.log.push(ok ? 1 : 0); if (ok) k++; if (streak(f) >= 5) { f.done = today(); solved.push(f.title); } });
    S.games.push({ d: today(), k, n: picked.length }); save(); render();
    toast(solved.length ? `해결! "${solved[0]}" 5판 연속 지켰어요` : `기록했어요 · ${picked.length}개 중 ${k}개 지킴`);
  }
  if (e.target.id === 'uf') submitUpload(new FormData(e.target));
  if (e.target.id === 'lf') submitLogin(new FormData(e.target));
  if (e.target.id === 'cf') {
    const txt = $('#cmt').value.trim();
    if (!txt && !R.tags.length) { $('#cmt').focus(); toast('댓글을 적거나 빠른 태그를 눌러 주세요'); return; }
    const v = vidOf(R.vid), who = v?.link && !ME ? (S.guest || '친구') : S.me;
    const c = { id: 'm' + Date.now(), vid: R.vid, s: Math.floor(R.t), cat: R.cat, who, text: txt.slice(0, 500), tags: R.tags.length ? R.tags.slice() : undefined, mine: true, ago: '방금', draw: R.draft.length ? R.draft : undefined };
    S.comments.push(c); R.draft = []; R.tags = []; R.cur = c.id; save(); render(); toast(`${fmt(c.s)}에 댓글을 남겼어요`);
  }
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'track') { const v = vidOf(R.vid); if (e.key === 'ArrowRight') setT(R.t + 5); if (e.key === 'ArrowLeft') setT(R.t - 5); if (e.key === 'Home') setT(0); if (e.key === 'End') setT(v.len); }
  if (route() === 'review' && e.key === ' ' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) { e.preventDefault(); playToggle(); }
});
document.addEventListener('pointerdown', e => {
  const tr = e.target.closest('#track'); if (!tr || e.target.closest('.mk')) return;
  const go = ev => { const r = tr.getBoundingClientRect(); setT((ev.clientX - r.left) / r.width * vidOf(R.vid).len); };
  go(e); const mv = ev => go(ev), up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
});
document.addEventListener('dragover', e => { const d = e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest('#drop'); if (d) d.classList.remove('over'); });
document.addEventListener('drop', e => { const d = e.target.closest('#drop'); if (d) { e.preventDefault(); takeFile(e.dataTransfer.files[0]); } });

if (location.hash.startsWith('#r=')) takeHashLink(); // 친구가 보낸 리뷰 부탁 / 답장 링크
else if (!location.hash && !S.onb) location.replace('#start'); // 처음 온 사람은 시작화면부터
lastRoute = route();
render();
}
