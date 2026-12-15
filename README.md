# BI's PLAN

팀원끼리 최대 12명이 함께하는 브라우저 두뇌 게임 16종. 링크만 있으면 가입·로그인 없이 들어와서 플레이할 수 있습니다.

- 사이트: GitHub Pages (정적 파일)
- 게임 상태·채팅·랭킹: Supabase (표 `bis_docs` 하나 + Realtime)

## 처음 한 번 설정

### 1. Supabase
1. Supabase 대시보드에서 프로젝트를 고릅니다(새로 만들어도 됩니다).
2. **SQL Editor** → `supabase/schema.sql` 내용을 통째로 붙여 넣고 **Run**.
3. **Project Settings → API**에서 두 값을 확인합니다.
   - Project URL (`https://xxxx.supabase.co`)
   - `anon` `public` 키

> anon 키는 브라우저에 공개되도록 만들어진 키라 사이트에 포함됩니다. `service_role` 키는 절대 넣지 마세요.

### 2. GitHub
1. 이 폴더를 저장소로 올립니다(`main` 브랜치).
2. 저장소 **Settings → Secrets and variables → Actions → New repository secret**
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_ANON_KEY` = anon 키
3. **Settings → Pages → Build and deployment → Source: GitHub Actions**
4. **Actions → Deploy BI's PLAN → Run workflow** (이후에는 `main`에 push할 때마다 자동 배포)
5. 배포가 끝나면 `https://<계정>.github.io/<저장소>/` 주소를 팀원에게 공유합니다.

## 알아 둘 점
- 링크를 아는 누구나 들어올 수 있고, 데이터도 누구나 읽고 쓸 수 있습니다(가벼운 사내 놀이용 설계). 민감한 정보는 채팅에 쓰지 마세요.
- 손패 같은 숨은 정보는 개발자 도구로 볼 수 있습니다.
- 몽타주 얼굴: Pixabay의 AI 생성 가상 인물 사진 17명을 눈 위치에 맞춰 잘라 `games/montage/`에 두었습니다. 피부색(백인·황인·흑인)·머리색·수염을 바꿔 같은 사람도 다른 얼굴이 됩니다(색은 브라우저에서 마스크로 입힘). 출처는 `games/montage/CREDITS.md`.
- 튜토리얼: 게임 소개 창의 "튜토리얼"을 누르면 가상 플레이어 2명과 난이도 하로 연습합니다. 내 브라우저 안에서만 돌고 서버·랭킹에 남지 않습니다.
- 팀 채팅: 팀전 게임 중, 게임 중 채팅이 켜진 게임(경매·하나 빼기)에서는 채팅 칸의 "우리 팀만" 탭으로 팀원끼리만 대화할 수 있습니다. 채팅이 꺼진 게임에서는 팀 채팅도 꺼집니다.
- 옵저버: 진행자는 대기실에서 "옵저버로 진행"을 고르면 게임에 빠지고, 게임 중에는 각자의 화면 대신 진행 현황(진행 중·완료·정답·오답·완료 순서)만 봅니다. 화면 공유(미러링)용입니다.
- 한 브라우저는 한 사람으로 인식합니다. 혼자 여러 명을 테스트하려면 다른 브라우저나 시크릿 창을 쓰세요.
- 방·채팅은 자동으로 지워지지 않습니다. 관리자 페이지(`사이트주소/#admin`)에서 열린 방·채팅을 한 번에 지우세요. 누적 랭킹 초기화도 여기서 합니다. (SQL Editor에서 하루 지난 방·채팅만 지우려면 `select public.bis_cleanup();`)

### 관리자 설정 (한 번만)
1. **SQL Editor** → `supabase/admin.sql`을 붙여 넣고 **Run**.
2. **Authentication → Users → Add user**에서 관리자 계정을 만듭니다 (Auto Confirm 켜기, 비밀번호는 직접 입력).
3. SQL Editor에서 `insert into public.bis_admins (user_id) select id from auth.users where email = '관리자 이메일';` 실행.
4. (권장) **Authentication → Sign In / Providers**에서 *Allow new users to sign up*을 끕니다.
5. 로비 오른쪽 위 **관리자** 버튼은 누구에게나 보이지만, 누르면 로그인 화면이 나오고 등록된 관리자 계정만 들어갈 수 있습니다. 다른 계정은 관리자가 아니라고 나오고, 지우기는 DB가 관리자인지 다시 확인한 뒤에만 실행됩니다.
- Supabase 무료 플랜은 일주일 동안 접속이 없으면 프로젝트가 일시 중지될 수 있습니다. 대시보드에서 다시 켜면 됩니다.

## 파일
- `index.html`, `core.js`, `avatars.js`, `games/*.js` — 사이트
- `supabase/schema.sql` — DB 설정
- `supabase/admin.sql` — 관리자 목록·관리자 전용 지우기 함수(방·채팅·랭킹)
- `.github/workflows/pages.yml` — 배포 (Secrets로 `config.js`를 만들어 넣음)
- `GAME_API.md` — 게임 추가용 개발 문서
