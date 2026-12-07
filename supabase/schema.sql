-- BI's PLAN: Supabase 설정 (SQL Editor에 통째로 붙여 넣고 Run)
-- 게임 상태·채팅·랭킹을 문서 경로별 JSON으로 저장하는 표 하나를 만듭니다.
-- 링크를 아는 누구나 로그인 없이 플레이하도록 anon 역할에 읽기·쓰기를 허용합니다.

create table if not exists public.bis_docs (
  path       text primary key
             check (length(path) <= 300 and path ~ '^(rooms|lobby|boards)(/[A-Za-z0-9_.~:@+-]+)+$'),
  parent     text not null,
  data       jsonb not null check (pg_column_size(data) < 262144),
  updated_at timestamptz not null default now()
);
create index if not exists bis_docs_parent_idx on public.bis_docs (parent);

alter table public.bis_docs enable row level security;
drop policy if exists "bis_docs read"   on public.bis_docs;
drop policy if exists "bis_docs insert" on public.bis_docs;
drop policy if exists "bis_docs update" on public.bis_docs;
drop policy if exists "bis_docs delete" on public.bis_docs;
create policy "bis_docs read"   on public.bis_docs for select to anon, authenticated using (true);
create policy "bis_docs insert" on public.bis_docs for insert to anon, authenticated with check (true);
create policy "bis_docs update" on public.bis_docs for update to anon, authenticated using (true) with check (true);
create policy "bis_docs delete" on public.bis_docs for delete to anon, authenticated using (path not like 'boards/%');

-- 실시간 변경 알림 켜기
do $$ begin
  alter publication supabase_realtime add table public.bis_docs;
exception when duplicate_object then null; end $$;

-- 오늘 밤 12시(한국 시간) 이전의 방·채팅 정리 (랭킹 boards/는 남김)
create or replace function public.bis_cleanup() returns void language sql security definer set search_path = public as $$
  delete from public.bis_docs
  where updated_at < (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')
    and path not like 'boards/%';
$$;

-- (선택) 매일 밤 12시 자동 정리: Database → Extensions에서 pg_cron을 켠 뒤 아래 주석을 풀고 실행
-- 앱도 자정이 지나면 방·채팅을 스스로 지우지만, 아무도 접속하지 않은 날의 데이터까지 지우려면 켜 두세요.
-- select cron.schedule('bis-cleanup', '1 15 * * *', $$select public.bis_cleanup()$$);  -- 15:01 UTC = 00:01 KST
