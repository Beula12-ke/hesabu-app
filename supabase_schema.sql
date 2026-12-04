-- HESABU Database Schema
-- Run this in the Supabase SQL Editor

-- 1. Enable extensions
create extension if not exists pgcrypto;

-- 2. Custom types
create type org_type as enum ('sacco', 'chama', 'merry_go_round', 'table_banking');
create type membership_role as enum ('owner', 'treasurer', 'member');
create type membership_status as enum ('active', 'inactive', 'pending');
create type journal_status as enum ('pending_approval', 'posted', 'rejected');
create type loan_status as enum ('pending', 'disbursed', 'repaid', 'defaulted');
create type mpesa_status as enum ('unmatched', 'matched');

-- 3. Tables

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type org_type not null default 'sacco',
  registration_number text,
  county text,
  contact_phone text,
  contact_email text,
  join_code text unique not null,
  created_at timestamptz default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone_number text,
  created_at timestamptz default now()
);

create table memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role membership_role not null default 'member',
  status membership_status not null default 'active',
  joined_at timestamptz default now(),
  unique (organization_id, user_id)
);

create table accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  code text not null,
  name text not null,
  type text not null, -- asset, liability, equity, income, expense
  created_at timestamptz default now(),
  unique (organization_id, code)
);

create table journal_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  description text not null,
  entry_date date not null default current_date,
  status journal_status not null default 'pending_approval',
  created_at timestamptz default now(),
  created_by uuid references profiles(id),
  approved_by uuid references profiles(id)
);

create table ledger_lines (
  id uuid primary key default gen_random_uuid(),
  journal_entry_id uuid references journal_entries(id) on delete cascade not null,
  organization_id uuid references organizations(id) on delete cascade not null,
  account_code text not null,
  member_id uuid references auth.users(id),
  debit numeric(12,2) not null default 0,
  credit numeric(12,2) not null default 0,
  created_at timestamptz default now()
);

create table loans (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  member_id uuid references auth.users(id) on delete cascade not null,
  amount numeric(12,2) not null,
  interest_rate numeric(5,2) not null default 12.00,
  duration_months int not null,
  status loan_status not null default 'pending',
  created_at timestamptz default now()
);

create table mpesa_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  phone_number text not null,
  amount numeric(12,2) not null,
  trans_id text not null,
  status mpesa_status not null default 'unmatched',
  created_at timestamptz default now()
);

-- 4. Default accounts inserted when organization is created (handled in RPC)

-- 5. Helper function for RLS
create or replace function shares_organization_with(p_user_id uuid, p_org_id uuid)
returns boolean as $$
begin
  return exists (
    select 1 from memberships
    where user_id = p_user_id and organization_id = p_org_id and status = 'active'
  );
end;
$$ language plpgsql security definer;

-- 6. RPC: create_organization
create or replace function create_organization(
  org_name text,
  org_type_text text
)
returns void as $$
declare
  new_org_id uuid;
  new_join_code text;
  caller_id uuid := auth.uid();
begin
  -- Generate a 6-char join code
  new_join_code := 'HES-' || upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 6));

  -- Create organization
  insert into organizations (name, type, join_code)
  values (org_name, org_type_text::org_type, new_join_code)
  returning id into new_org_id;

  -- Create default accounts
  insert into accounts (organization_id, code, name, type) values
    (new_org_id, '1000', 'Cash on Hand', 'asset'),
    (new_org_id, '1100', 'Loans Receivable', 'asset'),
    (new_org_id, '2000', 'Member Savings & Contributions', 'liability'),
    (new_org_id, '3000', 'Loan Interest Income', 'income');

  -- Create owner membership
  insert into memberships (organization_id, user_id, role, status)
  values (new_org_id, caller_id, 'owner', 'active');

  -- Create profile if not exists
  insert into profiles (id, full_name)
  select caller_id, raw_user_meta_data->>'full_name'
  from auth.users where id = caller_id
  on conflict (id) do nothing;
end;
$$ language plpgsql security definer;

-- 7. RPC: join_organization
create or replace function join_organization(
  p_join_code text
)
returns void as $$
declare
  target_org_id uuid;
  caller_id uuid := auth.uid();
begin
  -- Find organization by join code
  select id into target_org_id
  from organizations
  where join_code = p_join_code;

  if target_org_id is null then
    raise exception 'Invalid join code';
  end if;

  -- Check if already a member
  if exists (
    select 1 from memberships
    where organization_id = target_org_id and user_id = caller_id
  ) then
    raise exception 'Already a member of this organization';
  end if;

  -- Create membership
  insert into memberships (organization_id, user_id, role, status)
  values (target_org_id, caller_id, 'member', 'active');

  -- Create profile if not exists
  insert into profiles (id, full_name)
  select caller_id, raw_user_meta_data->>'full_name'
  from auth.users where id = caller_id
  on conflict (id) do nothing;
end;
$$ language plpgsql security definer;

-- 8. RPC: get_account_balance
create or replace function get_account_balance(
  p_org_id uuid,
  p_account_code text
)
returns numeric as $$
declare
  balance numeric := 0;
begin
  select coalesce(sum(debit - credit), 0) into balance
  from ledger_lines ll
  join journal_entries je on je.id = ll.journal_entry_id
  where ll.organization_id = p_org_id
    and ll.account_code = p_account_code
    and je.status = 'posted';

  return balance;
end;
$$ language plpgsql security definer;

-- 9. RPC: record_contribution
create or replace function record_contribution(
  p_org_id uuid,
  p_member_id uuid,
  p_amount numeric,
  p_date date,
  p_description text
)
returns void as $$
declare
  new_journal_id uuid;
begin
  -- Create journal entry (pending approval)
  insert into journal_entries (organization_id, description, entry_date, status, created_by)
  values (p_org_id, p_description, p_date, 'pending_approval', auth.uid())
  returning id into new_journal_id;

  -- Ledger line 1: Debit Cash (1000)
  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  values (new_journal_id, p_org_id, '1000', p_member_id, p_amount, 0);

  -- Ledger line 2: Credit Member Savings (2000)
  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  values (new_journal_id, p_org_id, '2000', p_member_id, 0, p_amount);
end;
$$ language plpgsql security definer;

-- 10. RPC: approve_journal_entry
create or replace function approve_journal_entry(
  p_journal_id uuid
)
returns void as $$
declare
  je_org_id uuid;
begin
  -- Get the organization_id of this journal entry
  select organization_id into je_org_id
  from journal_entries where id = p_journal_id;

  -- Only org members can approve
  if not shares_organization_with(auth.uid(), je_org_id) then
    raise exception 'Not authorized to approve entries for this organization';
  end if;

  update journal_entries
  set status = 'posted'
  where id = p_journal_id and status = 'pending_approval';
end;
$$ language plpgsql security definer;

-- 11. RPC: approve_and_disburse_loan
create or replace function approve_and_disburse_loan(
  p_loan_id uuid
)
returns void as $$
declare
  v_org_id uuid;
  v_member_id uuid;
  v_amount numeric;
  new_journal_id uuid;
begin
  -- Get loan details
  select organization_id, member_id, amount into v_org_id, v_member_id, v_amount
  from loans where id = p_loan_id;

  if v_org_id is null then
    raise exception 'Loan not found';
  end if;

  if not shares_organization_with(auth.uid(), v_org_id) then
    raise exception 'Not authorized for this organization';
  end if;

  -- Update loan status
  update loans set status = 'disbursed' where id = p_loan_id;

  -- Create journal entry: Debit Loans Receivable (1100), Credit Cash (1000)
  insert into journal_entries (organization_id, description, entry_date, status, created_by)
  values (v_org_id, 'Loan disbursement for member ' || v_member_id, current_date, 'posted', auth.uid())
  returning id into new_journal_id;

  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  values (new_journal_id, v_org_id, '1100', v_member_id, v_amount, 0);

  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  values (new_journal_id, v_org_id, '1000', v_member_id, 0, v_amount);
end;
$$ language plpgsql security definer;

-- 12. RPC: record_loan_repayment
create or replace function record_loan_repayment(
  p_org_id uuid,
  p_loan_id uuid,
  p_amount numeric
)
returns void as $$
declare
  v_member_id uuid;
  v_loan_amount numeric;
  v_balance numeric;
  new_journal_id uuid;
begin
  -- Get loan details
  select member_id, amount into v_member_id, v_loan_amount
  from loans where id = p_loan_id and organization_id = p_org_id;

  if v_member_id is null then
    raise exception 'Loan not found';
  end if;

  if not shares_organization_with(auth.uid(), p_org_id) then
    raise exception 'Not authorized for this organization';
  end if;

  -- Calculate remaining balance after this repayment
  select coalesce(sum(debit - credit), 0) into v_balance
  from ledger_lines ll
  join journal_entries je on je.id = ll.journal_entry_id
  where ll.organization_id = p_org_id
    and ll.member_id = v_member_id
    and ll.account_code = '1100'
    and je.status = 'posted';

  -- Create journal entry: Debit Cash (1000), Credit Loans Receivable (1100)
  insert into journal_entries (organization_id, description, entry_date, status, created_by)
  values (p_org_id, 'Loan repayment for loan ' || p_loan_id, current_date, 'posted', auth.uid())
  returning id into new_journal_id;

  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  values (new_journal_id, p_org_id, '1000', v_member_id, p_amount, 0);

  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  values (new_journal_id, p_org_id, '1100', v_member_id, 0, p_amount);

  -- Update loan status if fully repaid
  if v_balance + p_amount >= v_loan_amount then
    update loans set status = 'repaid' where id = p_loan_id;
  end if;
end;
$$ language plpgsql security definer;

-- 13. RPC: get_member_monthly_contributions
create or replace function get_member_monthly_contributions(
  p_org_id uuid,
  p_member_id uuid
)
returns table (month_label text, total_amount numeric) as $$
begin
  return query
  select
    to_char(je.entry_date, 'Mon YYYY') as month_label,
    coalesce(sum(ll.credit), 0) as total_amount
  from ledger_lines ll
  join journal_entries je on je.id = ll.journal_entry_id
  where ll.organization_id = p_org_id
    and ll.member_id = p_member_id
    and ll.account_code = '2000'
    and je.status = 'posted'
  group by to_char(je.entry_date, 'Mon YYYY'), je.entry_date
  order by je.entry_date;
end;
$$ language plpgsql security definer;

-- 14. RPC: reconcile_mpesa_transaction
create or replace function reconcile_mpesa_transaction(
  p_mpesa_id uuid,
  p_member_id uuid
)
returns void as $$
declare
  v_org_id uuid;
  v_amount numeric;
  v_phone text;
  new_journal_id uuid;
begin
  -- Get M-PESA transaction details
  select organization_id, amount, phone_number into v_org_id, v_amount, v_phone
  from mpesa_transactions where id = p_mpesa_id;

  if v_org_id is null then
    raise exception 'M-PESA transaction not found';
  end if;

  if not shares_organization_with(auth.uid(), v_org_id) then
    raise exception 'Not authorized for this organization';
  end if;

  -- Mark M-PESA transaction as matched
  update mpesa_transactions set status = 'matched' where id = p_mpesa_id;

  -- Create journal entry: Debit Cash (1000), Credit Member Savings (2000)
  insert into journal_entries (organization_id, description, entry_date, status, created_by)
  values (v_org_id, 'M-PESA contribution from ' || v_phone, current_date, 'posted', auth.uid())
  returning id into new_journal_id;

  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  values (new_journal_id, v_org_id, '1000', p_member_id, v_amount, 0);

  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  values (new_journal_id, v_org_id, '2000', p_member_id, 0, v_amount);
end;
$$ language plpgsql security definer;

-- 15. RLS Policies

alter table organizations enable row level security;
alter table profiles enable row level security;
alter table memberships enable row level security;
alter table accounts enable row level security;
alter table journal_entries enable row level security;
alter table ledger_lines enable row level security;
alter table loans enable row level security;
alter table mpesa_transactions enable row level security;

-- Organizations: members can read their own org
create policy "Members can view their organization"
  on organizations for select
  using (shares_organization_with(auth.uid(), id));

-- Organizations: owners can update their own org
create policy "Owners can update their organization"
  on organizations for update
  using (
    exists (
      select 1 from memberships
      where organization_id = id and user_id = auth.uid() and role = 'owner' and status = 'active'
    )
  );

-- Profiles: users can read their own profile and org members' profiles
create policy "Users can view own profile"
  on profiles for select
  using (auth.uid() = id);

create policy "Org members can view org member profiles"
  on profiles for select
  using (
    exists (
      select 1 from memberships m
      join profiles p on p.id = auth.uid()
      where m.organization_id in (
        select m2.organization_id from memberships m2 where m2.user_id = auth.uid()
      )
      and m.user_id = profiles.id
      and m.status = 'active'
    )
  );

-- Profiles: users can insert/update their own profile
create policy "Users can manage own profile"
  on profiles for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Memberships: org members can read memberships in their org
create policy "Org members can view memberships"
  on memberships for select
  using (shares_organization_with(auth.uid(), organization_id));

-- Memberships: users can insert their own membership (via RPC)
create policy "Users can insert own membership"
  on memberships for insert
  with check (auth.uid() = user_id);

-- Accounts: org members can read accounts
create policy "Org members can view accounts"
  on accounts for select
  using (shares_organization_with(auth.uid(), organization_id));

-- Journal entries: org members can read
create policy "Org members can view journal entries"
  on journal_entries for select
  using (shares_organization_with(auth.uid(), organization_id));

-- Journal entries: org members can insert (via RPC)
create policy "Org members can insert journal entries"
  on journal_entries for insert
  with check (shares_organization_with(auth.uid(), organization_id));

-- Ledger lines: org members can read
create policy "Org members can view ledger lines"
  on ledger_lines for select
  using (shares_organization_with(auth.uid(), organization_id));

-- Loans: org members can read
create policy "Org members can view loans"
  on loans for select
  using (shares_organization_with(auth.uid(), organization_id));

-- Loans: members can insert their own loan application
create policy "Members can insert own loan application"
  on loans for insert
  with check (auth.uid() = member_id);

-- MPESA transactions: org members can read
create policy "Org members can view mpesa transactions"
  on mpesa_transactions for select
  using (shares_organization_with(auth.uid(), organization_id));

-- 16. Auto-create profile on auth signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, full_name, phone_number)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone_number');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 17. Merry-Go-Round tables

create table merry_go_rounds (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  name text not null,
  contribution_amount numeric(12,2) not null,
  frequency text not null default 'monthly',
  created_at timestamptz default now()
);

create table mgr_members (
  id uuid primary key default gen_random_uuid(),
  round_id uuid references merry_go_rounds(id) on delete cascade not null,
  member_id uuid references auth.users(id) on delete cascade not null,
  payout_position int not null,
  has_received_payout boolean not null default false,
  created_at timestamptz default now(),
  unique (round_id, payout_position)
);

-- RPC: process_mgr_cycle
create or replace function process_mgr_cycle(
  p_round_id uuid
)
returns void as $$
declare
  v_org_id uuid;
  v_member_id uuid;
  v_contribution_amount numeric;
  v_member_count int;
  v_total_payout numeric;
  new_journal_id uuid;
  member_rec record;
begin
  -- Get round details
  select organization_id, contribution_amount into v_org_id, v_contribution_amount
  from merry_go_rounds where id = p_round_id;

  if v_org_id is null then
    raise exception 'Merry-go-round not found';
  end if;

  if not shares_organization_with(auth.uid(), v_org_id) then
    raise exception 'Not authorized for this organization';
  end if;

  -- Count members
  select count(*) into v_member_count from mgr_members where round_id = p_round_id;
  v_total_payout := v_contribution_amount * v_member_count;

  -- Find next member to pay out
  select member_id into v_member_id
  from mgr_members
  where round_id = p_round_id and not has_received_payout
  order by payout_position
  limit 1;

  if v_member_id is null then
    raise exception 'All members have already been paid out';
  end if;

  -- Mark this member as paid out
  update mgr_members set has_received_payout = true
  where round_id = p_round_id and member_id = v_member_id;

  -- Create journal entry: Debit each member's savings, Credit Cash, then Credit next member's savings, Debit Cash
  -- Actually for MGR: each member contributes to cash, then one member gets the pot
  -- Debit Cash (1000) for each member's contribution, Credit Member Savings (2000)
  -- Then Debit Member Savings (2000) for the payout member, Credit Cash (1000)

  insert into journal_entries (organization_id, description, entry_date, status, created_by)
  values (v_org_id, 'Merry-go-round cycle payout for round ' || p_round_id, current_date, 'posted', auth.uid())
  returning id into new_journal_id;

  -- Debit Cash for each member contribution
  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  select new_journal_id, v_org_id, '1000', mm.member_id, v_contribution_amount, 0
  from mgr_members mm where mm.round_id = p_round_id;

  -- Credit each member's savings
  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  select new_journal_id, v_org_id, '2000', mm.member_id, 0, v_contribution_amount
  from mgr_members mm where mm.round_id = p_round_id;

  -- Debit the payout member's savings (they receive the pot, reducing their savings credit)
  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  values (new_journal_id, v_org_id, '2000', v_member_id, v_total_payout, 0);

  -- Credit Cash (the pot is paid out)
  insert into ledger_lines (journal_entry_id, organization_id, account_code, member_id, debit, credit)
  values (new_journal_id, v_org_id, '1000', v_member_id, 0, v_total_payout);
end;
$$ language plpgsql security definer;

-- RPC: get_org_member_count
create or replace function get_org_member_count(
  p_org_id uuid
)
returns int as $$
declare
  count_val int := 0;
begin
  select count(*) into count_val
  from memberships
  where organization_id = p_org_id and status = 'active';

  return count_val;
end;
$$ language plpgsql security definer;

-- RPC: get_group_cash
create or replace function get_group_cash(
  p_org_id uuid
)
returns numeric as $$
declare
  balance numeric := 0;
begin
  select coalesce(sum(debit - credit), 0) into balance
  from ledger_lines ll
  join journal_entries je on je.id = ll.journal_entry_id
  where ll.organization_id = p_org_id
    and ll.account_code = '1000'
    and je.status = 'posted';

  return balance;
end;
$$ language plpgsql security definer;

-- RPC: get_org_monthly_summary
create or replace function get_org_monthly_summary(
  p_org_id uuid
)
returns table (month_label text, contributions numeric, savings numeric, loans numeric) as $$
begin
  return query
  with monthly_data as (
    select
      to_char(je.entry_date, 'Mon YYYY') as month_label,
      je.entry_date,
      sum(case when ll.account_code = '2000' then ll.credit else 0 end) as contributions,
      sum(case when ll.account_code = '2000' then ll.credit - ll.debit else 0 end) as savings,
      sum(case when ll.account_code = '1100' then ll.debit - ll.credit else 0 end) as loans
    from ledger_lines ll
    join journal_entries je on je.id = ll.journal_entry_id
    where ll.organization_id = p_org_id
      and je.status = 'posted'
    group by to_char(je.entry_date, 'Mon YYYY'), je.entry_date
  )
  select month_label, contributions, savings, loans
  from monthly_data
  order by entry_date;
end;
$$ language plpgsql security definer;

-- RPC: get_trial_balance
create or replace function get_trial_balance(
  p_org_id uuid
)
returns table (account_code text, account_name text, account_type text, total_debit numeric, total_credit numeric) as $$
begin
  return query
  select
    ll.account_code as account_code,
    a.name as account_name,
    a.type as account_type,
    coalesce(sum(ll.debit), 0) as total_debit,
    coalesce(sum(ll.credit), 0) as total_credit
  from ledger_lines ll
  join journal_entries je on je.id = ll.journal_entry_id
  join accounts a on a.code = ll.account_code and a.organization_id = ll.organization_id
  where ll.organization_id = p_org_id
    and je.status = 'posted'
  group by ll.account_code, a.name, a.type
  order by ll.account_code;
end;
$$ language plpgsql security definer;

-- Enable RLS on merry_go_rounds and mgr_members
alter table merry_go_rounds enable row level security;
alter table mgr_members enable row level security;

-- RLS policies
create policy "Org members can view merry-go-rounds"
  on merry_go_rounds for select
  using (shares_organization_with(auth.uid(), organization_id));

create policy "Org members can insert merry-go-rounds"
  on merry_go_rounds for insert
  with check (shares_organization_with(auth.uid(), organization_id));

create policy "Org members can view mgr_members"
  on mgr_members for select
  using (shares_organization_with(auth.uid(), (select organization_id from merry_go_rounds where id = mgr_members.round_id)));

create policy "Org members can insert mgr_members"
  on mgr_members for insert
  with check (shares_organization_with(auth.uid(), (select organization_id from merry_go_rounds where id = mgr_members.round_id)));

-- Table Banking table
create table table_banking_meetings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  meeting_date date not null,
  location text,
  total_pooled numeric(12,2) not null default 0,
  created_at timestamptz default now()
);

alter table table_banking_meetings enable row level security;

create policy "Org members can view table banking meetings"
  on table_banking_meetings for select
  using (shares_organization_with(auth.uid(), organization_id));

create policy "Org members can insert table banking meetings"
  on table_banking_meetings for insert
  with check (shares_organization_with(auth.uid(), organization_id));

-- Subscriptions table
create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  plan_name text not null default 'Basic',
  price numeric(10,2) not null default 500,
  status text not null default 'active',
  renewal_date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (organization_id)
);

alter table subscriptions enable row level security;

create policy "Org members can view subscriptions"
  on subscriptions for select
  using (shares_organization_with(auth.uid(), organization_id));

create policy "Owners can update subscriptions"
  on subscriptions for update
  using (
    exists (
      select 1 from memberships
      where organization_id = subscriptions.organization_id
      and user_id = auth.uid()
      and role = 'owner'
      and status = 'active'
    )
  );

create policy "Org members can insert subscriptions"
  on subscriptions for insert
  with check (shares_organization_with(auth.uid(), organization_id));

-- Meetings table
create table meetings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  title text not null,
  meeting_date date not null,
  location text,
  agenda text,
  minutes text,
  status text not null default 'upcoming',
  created_at timestamptz default now()
);

alter table meetings enable row level security;

create policy "Org members can view meetings"
  on meetings for select
  using (shares_organization_with(auth.uid(), organization_id));

create policy "Org members can insert meetings"
  on meetings for insert
  with check (shares_organization_with(auth.uid(), organization_id));

-- Add platform admin flag to profiles
alter table profiles add column if not exists is_platform_admin boolean default false;

-- Create admin org overview view
create or replace view admin_org_overview as
select 
    o.id,
    o.name,
    o.type,
    o.created_at,
    coalesce(s.plan_name, 'Basic') as plan_name,
    coalesce(s.price, 500) as price,
    s.status as subscription_status,
    (select count(*) from memberships m where m.organization_id = o.id and m.status = 'active') as member_count
from organizations o
left join subscriptions s on s.organization_id = o.id;

-- Expenses table
create table expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  title text not null,
  amount numeric(12,2) not null,
  category text not null default 'operational',
  description text,
  requested_by uuid references profiles(id) not null,
  status text not null default 'pending_approval',
  created_at timestamptz default now()
);

alter table expenses enable row level security;

create policy "Org members can view expenses"
  on expenses for select
  using (shares_organization_with(auth.uid(), organization_id));

create policy "Members can insert expenses"
  on expenses for insert
  with check (auth.uid() = requested_by and shares_organization_with(auth.uid(), organization_id));

-- RPC: approve_expense
create or replace function approve_expense(
  p_expense_id uuid
)
returns void as $$
declare
  v_org_id uuid;
  v_amount numeric;
  new_journal_id uuid;
begin
  -- Get expense details
  select organization_id, amount into v_org_id, v_amount
  from expenses where id = p_expense_id;

  if v_org_id is null then
    raise exception 'Expense not found';
  end if;

  if not shares_organization_with(auth.uid(), v_org_id) then
    raise exception 'Not authorized for this organization';
  end if;

  -- Only owners and treasurers can approve
  if not exists (
    select 1 from memberships
    where organization_id = v_org_id
    and user_id = auth.uid()
    and role in ('owner', 'treasurer')
    and status = 'active'
  ) then
    raise exception 'Only owners and treasurers can approve expenses';
  end if;

  -- Update expense status
  update expenses set status = 'approved' where id = p_expense_id;

  -- Create journal entry: Debit Expense account, Credit Cash
  insert into journal_entries (organization_id, description, entry_date, status, created_by)
  values (v_org_id, 'Expense: ' || (select title from expenses where id = p_expense_id), current_date, 'posted', auth.uid())
  returning id into new_journal_id;

  -- Get or create expense account code (use 4000 for operational expenses)
  insert into ledger_lines (journal_entry_id, organization_id, account_code, debit, credit)
  values (new_journal_id, v_org_id, '4000', v_amount, 0);

  insert into ledger_lines (journal_entry_id, organization_id, account_code, debit, credit)
  values (new_journal_id, v_org_id, '1000', 0, v_amount);
end;
$$ language plpgsql security definer;
