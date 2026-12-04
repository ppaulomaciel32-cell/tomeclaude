-- Execute este SQL no SQL Editor do seu projeto Supabase
-- Cria as tabelas de leads (rastreamento), pedidos Pix e controle de clientes do TomeClaude

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  whatsapp text not null,
  selected_amount_brl numeric(10, 2) default 29.90,
  selected_plan text default '3 Horas / Diária Express',
  stage text not null default 'lead_captured' check (stage in ('lead_captured', 'pix_opened', 'paid')),
  source text default 'tomeclaude.vercel.app'
);

alter table public.leads enable row level security;

grant usage on schema public to anon;
grant insert on table public.leads to anon;

create policy "Allow anon insert leads"
  on public.leads for insert
  to anon
  with check (true);

create policy "Service role full access leads"
  on public.leads for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_name text,
  customer_whatsapp text not null,
  plan_name text not null,
  amount_brl numeric(10, 2) not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'delivered', 'cancelled')),
  redemption_code text,
  notes text
);

create table if not exists public.api_clients (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_whatsapp text not null,
  plan_group text not null default 'economico',
  quota_limit numeric(10, 2) not null default 0,
  key_label text not null,
  active boolean not null default true
);

alter table public.orders enable row level security;
alter table public.api_clients enable row level security;

create policy "Service role full access orders"
  on public.orders for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create policy "Service role full access api_clients"
  on public.api_clients for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
