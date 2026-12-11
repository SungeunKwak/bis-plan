-- BI's PLAN: 관리자 전용 기능 (schema.sql을 실행한 뒤, SQL Editor에 붙여 넣고 Run)
-- 관리자 목록 표와, 관리자만 부를 수 있는 "방 모두 없애기 / 채팅 모두 지우기" 함수를 만듭니다.
-- 관리자 계정은 Supabase Authentication에서 직접 만들고, 아래 맨 끝의 insert 문으로 등록합니다.

create table if not exists public.bis_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
-- RLS를 켜고 정책을 두지 않아, 웹 사이트(anon·로그인 사용자)에서는 이 표를 읽거나 바꿀 수 없습니다.
alter table public.bis_admins enable row level security;

-- 지금 로그인한 사용자가 관리자인지
create or replace function public.bis_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bis_admins where user_id = auth.uid());
$$;

-- 관리자만: what = 'rooms' 이면 모든 방(방 안 참가자·채팅 포함), 'chat' 이면 로비·방 채팅 전부,
-- 'boards' 이면 모든 게임의 누적 랭킹을 지웁니다. 지운 문서 수를 돌려줍니다.
-- (이미 실행한 적이 있어도 이 파일 전체를 다시 Run 하면 됩니다.)
create or replace function public.bis_admin_wipe(what text) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.bis_is_admin() then raise exception 'not admin' using errcode = '42501'; end if;
  if what = 'rooms' then
    delete from public.bis_docs where path like 'rooms/%';
  elsif what = 'chat' then
    delete from public.bis_docs where path like 'lobby/main/chat/%' or path ~ '^rooms/[^/]+/(chat|tchatA|tchatB)/';
  elsif what = 'boards' then
    delete from public.bis_docs where path like 'boards/%';
  else
    raise exception 'bad target';
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.bis_admin_wipe(text) from public, anon;
grant execute on function public.bis_admin_wipe(text) to authenticated;
revoke all on function public.bis_is_admin() from public;
grant execute on function public.bis_is_admin() to anon, authenticated;
-- 오래된 방 정리 함수도 아무나 부르지 못하게 (pg_cron은 postgres 권한으로 그대로 실행됩니다)
revoke all on function public.bis_cleanup() from public, anon, authenticated;

-- ▼ 관리자 등록: Authentication → Users에서 본인 계정을 만든 뒤, 이메일 부분만 본인 것으로 바꿔 실행
-- insert into public.bis_admins (user_id) select id from auth.users where email = '여기에-본인-이메일' on conflict do nothing;
