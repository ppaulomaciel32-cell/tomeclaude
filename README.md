# TomeClaude — Plataforma de API Claude em Reais (Pix)

Estrutura pronta para operar 24/7 na nuvem (sem depender do PC ligado):
- **Página de Vendas (`web/`):** hospedada 24/7 na **Vercel** (`https://tomeclaude.vercel.app/`).
- **Banco de Dados (`supabase/schema.sql`):** hospedado 24/7 no **Supabase** (`leads`, `orders`, `api_clients`).
- **Painel de Rating + Proxy White-Label (`gateway/` + `render.yaml`):** pronto para rodar 24/7 no **Render / Railway / Oracle Cloud / VPS** conectado ao PostgreSQL do Supabase (`SQL_DSN`).

## O que roda sem o PC ligado vs. o que precisa de nuvem
| Componente | Onde está | Cai se o PC desligar? |
| :--- | :--- | :--- |
| Página de vendas + Esteira + Leads | Vercel + Supabase | **Não (24/7 na nuvem)** |
| Painel New API + Proxy White-Label | Docker local (`localhost:3001`) | **Sim — até você subir na nuvem (`render.yaml` / VPS)** |

## Subir o Painel 24/7 na Nuvem (Render / Railway / VPS)
1. **Render (Blueprint automático):** conecte este repositório no Render (`New → Blueprint`), aponte para `render.yaml` e cole o `SQL_DSN` do seu Supabase (`Settings → Database → Connection string`).
2. **VPS Ubuntu / Oracle Cloud Always Free:** copie `gateway/.env.example` para `gateway/.env`, preencha `SESSION_SECRET` e `SQL_DSN`, e rode `docker compose up -d` dentro de `gateway/`.

## Testes do Proxy White-Label & Rating
```bash
cd gateway
node test/validate.js
```
