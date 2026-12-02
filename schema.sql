-- Execute este SQL no SQL Editor do seu projeto Supabase
-- Cria as tabelas de pedidos Pix e controle de clientes do TomeClaude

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

-- Política restrita: apenas service_role (backend/admin) lê ou escreve pedidos e clientes
create policy "Service role full access orders"
  on public.orders for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create policy "Service role full access api_clients"
  on public.api_clients for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
