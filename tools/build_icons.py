"""assets/*.svg -> site/icons.js. 아이콘을 바꾸면 이 스크립트만 다시 돌리면 돼요.
사용: python3 tools/build_icons.py   (사이트 폴더에서)
- icon-*  : 색을 currentColor로 바꿔서 버튼·메뉴 글자색을 따라가게 해요.
- role-*, rank-*, tier-*, badge-* : 자기 색을 그대로 써요.
- 에셋에 없는 메뉴용 아이콘(home, video ...)은 아래 EXTRA에 같은 네온 라인 방식으로 그려요."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
ASSETS = next(p for p in [os.path.join(SITE, '..', 'assets'), os.path.join(SITE, 'assets')] if os.path.isdir(p))

def clean(s):
    s = re.sub(r'<metadata>.*?</metadata>', '', s, flags=re.S)
    s = re.sub(r'\s*xmlns(:c2pa)?="[^"]*"', '', s)
    s = re.sub(r'<svg ', '<svg aria-hidden="true" ', s, count=1)
    return s.strip()

def neon(body, glow=4.5, w=1.6):
    return (f'<svg aria-hidden="true" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'
            f'<g stroke-width="{glow}" opacity="0.22">{body}</g><g stroke-width="{w}">{body}</g></g></svg>')

EXTRA = {
    'home': '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    'video': '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M10 9l5 3-5 3z"/>',
    'board': '<path d="M4 5h16M4 12h16M4 19h10"/>',
    'user': '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
    'play': '<path d="M7 4l13 8-13 8z"/>',
    'pause': '<path d="M8 4v16M16 4v16"/>',
    'chat': '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    'clock': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    'rankUp': '<path d="M12 2l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V5z"/><path d="M8.5 12.5l3.5-2.5 3.5 2.5"/>',
}
NAME = {'icon-eraser': 'eraser', 'badge-monthly-mvp': 'mvp', 'role-tank': 'tank', 'role-damage': 'damage', 'role-support': 'support', 'logo-mark': 'logo'}

out = {k: neon(v) for k, v in EXTRA.items()}
for f in sorted(os.listdir(ASSETS)):
    if not f.endswith('.svg') or f == 'logo-wordmark.svg':
        continue
    base = f[:-4]
    s = clean(open(os.path.join(ASSETS, f), encoding='utf-8').read())
    if base.startswith('icon-'):
        s = re.sub(r'(stroke|fill)="#[0-9A-Fa-f]{3,8}"', r'\1="currentColor"', s)
    key = NAME.get(base, base[5:] if base.startswith('icon-') else base)
    out[key] = s
out['logo'] = out['logo'].replace('<svg ', '<svg width="34" height="34" ', 1)
for r in ('tank', 'damage', 'support'):
    out[r] = out[r].replace('<svg ', '<svg width="16" height="16" ', 1)

js = ('/* 자동 생성 파일: tools/build_icons.py 가 gglab/assets/*.svg 로 만들어요. 직접 고치지 말고 에셋을 바꾼 뒤 다시 돌리세요.\n'
      '   아이콘 스타일: B 네온 라인 (흐린 넓은 빛 선 + 또렷한 선). */\n'
      'window.GGI = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n')
open(os.path.join(SITE, 'icons.js'), 'w', encoding='utf-8').write(js)
print(f'icons.js: 아이콘 {len(out)}개 ({ASSETS})')
