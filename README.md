# GG랩 사이트 (정적 웹, 빌드 없음)

- 파일: index.html, app.css, app.js, icons.js
- 로컬에서 보기: 이 폴더에서 `python3 -m http.server` 후 http://localhost:8000
- 홈 꾸미기: 맨 위 "선수 카드"(티어 배지·닉네임·역할·지킨 비율·해결 수·포인트), 할 일은 큰 아이콘 타일, 고칠 점은 원형 진행 표시. 코드는 app.js의 homeTop, app.css의 "홈 꾸미기".
- AI 코치: 홈 위쪽 대화 칸. 받은 리뷰와 고칠 점 기록을 규칙으로 읽고 답해요(진짜 AI 아님, 서버 없음). 코드는 app.js의 coachAnswer.
- 메뉴: 홈(#home) · 내 영상(#mine) · 리뷰하기(#board) · 내 정보(#profile, 포인트 #points 포함)
- 그 밖의 화면: #review(영상 보기·리뷰), #upload, #alerts, #start, #done, #login
- 아이콘: icons.js 한 곳에 모아 둠. 아이콘 스타일(A/B/C)이 정해지면 이 파일만 바꾸면 됨.
- 데이터: 지금은 예시 데이터 + 브라우저 localStorage(키 gglab.v1). 서버, 로그인, 실제 AI 사망 장면 분석은 아직 없음.
- 업로드한 영상은 그 브라우저 탭 안에서만 재생됨(새로고침하면 파일은 사라지고 댓글은 남음).
- 점검 도구: tools/TOOLS.md (check.js, flow.js, board.js)
- 쓰는 도구는 무료만: Blender, Python·NumPy, Poly Haven CC0, 직접 만든 SVG. ChatGPT 이미지 생성·Tripo는 쓰지 않음.
