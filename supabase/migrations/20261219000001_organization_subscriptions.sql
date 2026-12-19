-- ProofDesk: Organization Subscriptions (synced via Razorpay Webhooks)
create table if not exists public.organization_subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  plan_id text not null check (plan_id in ('starter', 'pro')),
  status text not null check (
    status in (
      'created',
      'authenticated',
      'active',
      'pending',
      'halted',
      'cancelled',
      'completed',
      'expired'
    )
  ),
  razorpay_subscription_id text not null unique,
  razorpay_payment_id text,
  intro_amount_paise integer not null default 1900,
  recurring_amount_paise integer not null,
  currency text not null default 'INR',
  current_period_start timestamptz,
  current_period_end timestamptz,
  last_event_type text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_org_subscriptions_org_id
  on public.organization_subscriptions(organization_id);

create index if not exists idx_org_subscriptions_status
  on public.organization_subscriptions(status);

alter table public.organization_subscriptions enable row level security;

-- Organization members can read their own organization's subscription status.
-- Writes happen exclusively from the server-side Razorpay webhook (service role).
create policy "Members can view own organization subscription"
  on public.organization_subscriptions
  for select
  using (
    exists (
      select 1
      from public.organization_members om
      where om.organization_id = organization_subscriptions.organization_id
        and om.user_id = auth.uid()
    )
  );
