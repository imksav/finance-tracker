-- Read-only review for the signed-in owner. Run with an authenticated JWT.
-- No opening entries are inferred and the display symbol is not a currency code.
with owner_profile as (
  select auth.uid() as owner_id, p.currency, coalesce(p.initial_balance,0) as checkpoint,
    p.balance_updated_at as cutoff
  from (select auth.uid() as uid) u left join public.profiles p on p.id=u.uid
  where u.uid is not null
), classified as (
  select t.id, t.date, t.created_at, t.amount, c.name as kind,
    case when c.name='Income' then t.amount
      when c.name in ('Expense','Wife','Settlement') then -t.amount
      else 0 end as delta
  from public.transactions t left join public.categories c on c.id=t.category1_id
  where t.user_id=auth.uid()
)
select p.currency as display_symbol, p.cutoff, p.checkpoint,
  count(t.id) as rows_reviewed,
  count(*) filter (where t.date>current_date) as future_rows,
  count(*) filter (where t.kind='Loan') as loans_to_review,
  count(*) filter (where t.id is not null and (t.kind is null or t.kind not in ('Income','Expense','Wife','Settlement','Loan'))) as unknown_types,
  count(*) filter (where t.amount<=0 or t.amount<>round(t.amount,2)) as invalid_amounts,
  count(*) filter (where t.date < p.cutoff::date and t.created_at > p.cutoff) as backdated_rows,
  p.checkpoint + coalesce(sum(t.delta) filter (where t.date<=current_date and (p.cutoff is null or t.created_at>p.cutoff)),0) as legacy_balance,
  coalesce(sum(t.delta) filter (where t.date<=current_date),0) as dated_net_without_opening
from owner_profile p left join classified t on true
group by p.currency,p.cutoff,p.checkpoint;
