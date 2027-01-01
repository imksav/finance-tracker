-- Review only. No legacy data is copied or changed.
begin;
create table if not exists public.finance_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id),
  name text not null check (length(trim(name)) between 1 and 80),
  kind text not null check (kind in ('bank','savings','cash')),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now(),
  unique (user_id, id, currency)
);
create unique index if not exists finance_account_names
  on public.finance_accounts(user_id, lower(trim(name)), currency);

-- A transfer is one atomic record. Both account keys must match its owner and currency.
create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id),
  account_id uuid not null,
  destination_id uuid,
  currency text not null,
  effective_date date not null,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('opening','income','expense','wife','settlement','loan_in','loan_out','transfer')),
  amount numeric not null check (amount > 0 and amount < 1000000000000 and amount = round(amount, 2)),
  note text not null default '',
  legacy_id bigint references public.transactions(id) on delete restrict,
  unique (user_id, legacy_id),
  foreign key (user_id,account_id,currency) references public.finance_accounts(user_id,id,currency),
  foreign key (user_id,destination_id,currency) references public.finance_accounts(user_id,id,currency),
  check ((kind = 'transfer') = (destination_id is not null)),
  check (destination_id is distinct from account_id)
);
create index if not exists finance_entries_owner_date on public.finance_entries(user_id,effective_date,id);
create unique index if not exists finance_one_opening on public.finance_entries(account_id) where kind='opening';

alter table public.finance_accounts enable row level security;
alter table public.finance_entries enable row level security;
revoke all on public.finance_accounts, public.finance_entries from public, anon, authenticated;
grant select on public.finance_accounts, public.finance_entries to authenticated;
grant insert (name,kind,currency) on public.finance_accounts to authenticated;
grant insert (id,account_id,destination_id,currency,effective_date,kind,amount,note)
  on public.finance_entries to authenticated;
drop policy if exists own_accounts on public.finance_accounts;
create policy own_accounts on public.finance_accounts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists read_entries on public.finance_entries;
create policy read_entries on public.finance_entries for select to authenticated using (user_id = auth.uid());
drop policy if exists add_entries on public.finance_entries;
create policy add_entries on public.finance_entries for insert to authenticated
  with check (user_id = auth.uid() and legacy_id is null and kind <> 'opening');

create or replace function public.finance_balances_on(as_of date)
returns table(id uuid, user_id uuid, name text, kind text, currency text, balance numeric)
language sql stable security invoker set search_path=pg_catalog as $$
with movements as (
  select user_id, account_id, effective_date,
    case when kind in ('opening','income','loan_in') then amount else -amount end as delta
  from public.finance_entries where user_id=auth.uid()
  union all
  select user_id, destination_id, effective_date, amount from public.finance_entries where kind='transfer' and user_id=auth.uid()
)
select a.id, a.user_id, a.name, a.kind, a.currency, coalesce(sum(m.delta),0) as balance
from public.finance_accounts a
left join movements m on m.user_id=a.user_id and m.account_id=a.id and m.effective_date <= as_of
where a.user_id=auth.uid()
group by a.id;
$$;
revoke execute on function public.finance_balances_on(date) from public, anon;
grant execute on function public.finance_balances_on(date) to authenticated;
create or replace view public.finance_balances with (security_invoker=true) as
select * from public.finance_balances_on(current_date);
revoke all on public.finance_balances from public, anon, authenticated;
grant select on public.finance_balances to authenticated;

-- Serialize writes to each affected account. A transfer must be funded on its
-- effective date even if another request was submitted at the same time.
create or replace function public.finance_check_transfer() returns trigger
language plpgsql security invoker set search_path = pg_catalog as $$
declare
  available numeric;
  account_key uuid;
begin
  for account_key in select id from unnest(array[new.account_id,new.destination_id]) as ids(id)
    where id is not null order by id
  loop
    perform pg_advisory_xact_lock(hashtextextended(account_key::text, 0));
  end loop;
  if new.kind='transfer' then
    if new.effective_date > current_date then raise exception 'Future transfers are unavailable'; end if;
    select coalesce(sum(case when e.destination_id=new.account_id then e.amount
      when e.kind in ('opening','income','loan_in') then e.amount else -e.amount end),0)
    into available from public.finance_entries e
    where e.user_id=new.user_id and e.effective_date<=new.effective_date
      and (e.account_id=new.account_id or e.destination_id=new.account_id);
    if available < new.amount then raise exception 'Insufficient account balance'; end if;
  end if;
  return new;
end $$;
revoke execute on function public.finance_check_transfer() from public, anon, authenticated;
drop trigger if exists check_finance_transfer on public.finance_entries;
create trigger check_finance_transfer before insert on public.finance_entries
  for each row execute function public.finance_check_transfer();

-- Existing INSERT policies are permissive. This additional restrictive policy
-- requires visible categories of the correct kind, preserving nullable links.
drop policy if exists validate_category_links on public.transactions;
create policy validate_category_links on public.transactions as restrictive for insert to authenticated
  with check (
    (category1_id is null or exists (select 1 from public.categories c where c.id=category1_id and c.type='c1'
      and (c.user_id is null or c.user_id=auth.uid())))
    and (category2_id is null or exists (select 1 from public.categories c where c.id=category2_id and c.type='c2'
      and (c.user_id is null or c.user_id=auth.uid())))
  );
commit;
