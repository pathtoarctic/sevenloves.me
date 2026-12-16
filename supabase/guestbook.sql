-- 漂流瓶 방명록: Supabase의 SQL Editor에 통째로 붙여 넣고 Run을 눌러요.
-- 아래 '내-이메일@example.com' 두 곳은 Supabase에서 만든 주인 계정의 이메일로 바꾸고 돌려요.
-- (이 파일 자체에는 이메일을 적어 두지 마세요. 저장소가 공개라면 누구나 볼 수 있어요.)

-- 병 한 개 = 편지 한 장
create table if not exists public.bottles (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 1 and 20),
  body text not null check (char_length(btrim(body)) between 1 and 600),
  secret boolean not null default false
);
alter table public.bottles enable row level security;

-- 방문자는 이름, 편지, 봉인 여부만 넣을 수 있다(번호와 시각은 바꿀 수 없음)
revoke all on public.bottles from anon, authenticated;
grant insert (name, body, secret) on public.bottles to anon, authenticated;
grant select, delete on public.bottles to authenticated;

drop policy if exists "누구나 병을 던진다" on public.bottles;
create policy "누구나 병을 던진다" on public.bottles for insert to anon, authenticated with check (true);

-- 주인만 모든 병(봉인한 병 포함)을 읽고 지운다
drop policy if exists "주인이 읽는다" on public.bottles;
create policy "주인이 읽는다" on public.bottles for select to authenticated
  using ((auth.jwt() ->> 'email') = '내-이메일@example.com');
drop policy if exists "주인이 지운다" on public.bottles;
create policy "주인이 지운다" on public.bottles for delete to authenticated
  using ((auth.jwt() ->> 'email') = '내-이메일@example.com');

-- 바다에 떠 있는 병(최근 60개): 봉인한 병은 이름만 보이고 편지는 감춘다
create or replace function public.sea()
returns table (id bigint, created_at timestamptz, name text, body text, secret boolean)
language sql stable security definer set search_path = ''
as $$
  select b.id, b.created_at, b.name, case when b.secret then null else b.body end, b.secret
  from public.bottles b order by b.id desc limit 60;
$$;
revoke all on function public.sea() from public;
grant execute on function public.sea() to anon, authenticated;
