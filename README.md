# TomeClaude — Plataforma de API Claude em Reais (Pix)

Estrutura pronta para hospedar o site de vendas (Vercel / Cloudflare Pages / Serv00), banco PostgreSQL no **Supabase** e gateway **New API** em Docker.

## Estrutura
- `web/` — Página de vendas responsiva com calculadora de economia, pacotes Pix e envio direto para WhatsApp.
- `supabase/schema.sql` — Tabelas de pedidos e controle de clientes para rodar no SQL Editor do Supabase.
- `gateway/` — `docker-compose.yml` do New API + Redis + Cloudflare Tunnel (compatível com `SQL_DSN` do Supabase).

## Deploy rápido
1. **Frontend (`web/`):** conecte este repositório na **Vercel** ou **Cloudflare Pages** definindo o diretório raiz como `web` (deploy gratuito com HTTPS).
2. **Banco de Dados:** cole `supabase/schema.sql` no SQL Editor do seu projeto Supabase e (opcional) use a Connection String no `SQL_DSN` do `gateway/.env`.
3. **Gateway:** copie `gateway/.env.example` para `gateway/.env`, preencha `SESSION_SECRET` e rode `docker compose up -d` dentro de `gateway/`.
