-- ProofDesk: Subscription Hardening, Idempotency, Invoices, and AI Usage Quotas
-- Run this migration in Supabase SQL Editor.

-- 1. Expand organization_subscriptions to support Free / Pro / Business (plus legacy 'starter') and 'paused'
alter table public.organization_subscriptions
  drop constraint if exists organization_subscriptions_plan_id_check;

alter table public.organization_subscriptions
  add constraint organization_subscriptions_plan_id_check
  check (plan_id in ('free', 'starter', 'pro', 'business'));

alter table public.organization_subscriptions
  drop constraint if exists organization_subscriptions_status_check;

alter table public.organization_subscriptions
  add constraint organization_subscriptions_status_check
  check (
    status in (
      'created',
      'authenticated',
      'active',
      'pending',
      'paused',
      'halted',
      'cancelled',
      'completed',
      'expired'
    )
  );

alter table public.organization_subscriptions
  add column if not exists cancel_at_cycle_end boolean not null default false,
  add column if not exists cancelled_at timestamptz,
  add column if not exists paused_at timestamptz,
  add column if not exists last_event_created_at bigint;

-- 2. Webhook Idempotency Log (prevents duplicate or replay webhook processing)
create table if not exists public.razorpay_webhook_events (
  event_id text primary key,
  event_type text not null,
  razorpay_subscription_id text,
  processed_at timestamptz not null default now()
);

alter table public.razorpay_webhook_events enable row level security;

-- 3. Billing History & Invoices (readable by organization members, written server-side only)
create table if not exists public.billing_invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  razorpay_subscription_id text,
  razorpay_payment_id text unique,
  razorpay_invoice_id text unique,
  plan_id text not null check (plan_id in ('free', 'starter', 'pro', 'business')),
  amount_paise integer not null,
  currency text not null default 'INR',
  status text not null check (status in ('paid', 'failed', 'issued', 'refunded')),
  description text,
  invoice_url text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_billing_invoices_org_id
  on public.billing_invoices(organization_id, created_at desc);

alter table public.billing_invoices enable row level security;

drop policy if exists "Members can view own organization invoices" on public.billing_invoices;
create policy "Members can view own organization invoices"
  on public.billing_invoices
  for select
  using (
    exists (
      select 1
      from public.organization_members om
      where om.organization_id = billing_invoices.organization_id
        and om.user_id = auth.uid()
    )
  );

-- 4. Server-Side AI Usage Logs (enforces monthly AI answer quota per organization)
create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null,
  period_month text not null,
  status text not null check (status in ('needs_review', 'missing_evidence')),
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_org_month
  on public.ai_usage_logs(organization_id, period_month);

alter table public.ai_usage_logs enable row level security;

drop policy if exists "Members can view own organization AI usage" on public.ai_usage_logs;
create policy "Members can view own organization AI usage"
  on public.ai_usage_logs
  for select
  using (
    exists (
      select 1
      from public.organization_members om
      where om.organization_id = ai_usage_logs.organization_id
        and om.user_id = auth.uid()
    )
  );
