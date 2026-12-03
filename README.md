# TomeClaude

Site de vendas + gateway **New API** + painel de pedidos via Pix.

## Estrutura

| Caminho | O que é |
|---|---|
| `index.html`, `assets/` | Página de vendas (estática: Vercel, Cloudflare Pages etc.) |
| `docker-compose.yml`, `.env.example` | Gateway New API + Redis + painel de pedidos + túnel Cloudflare |
| `painel/` | Painel de pedidos: confirma o Pix e gera o código de recarga no New API |
| `ratios/` | Preços dos modelos para colar no New API (veja `ratios/LEIA-ME.md`) |
| `schema.sql` | Tabelas opcionais para o Supabase (o painel não depende delas) |

## Os três painéis

1. **Painel do cliente** (New API): saldo, chaves de API e consumo por chamada.
2. **Painel de administrador** (New API, login de admin): canais (sua chave da Anthropic), usuários,
   códigos de resgate, logs de todos e preços (ratios).
3. **Painel de pedidos** (`painel/`, porta 3002): registra pedidos, confirma o Pix com um clique,
   gera o código de recarga e monta a mensagem do WhatsApp. Mostra o total faturado.

## Instalação no servidor

1. Copie `.env.example` para `.env` e preencha `SESSION_SECRET` e `PAINEL_SENHA`.
2. Rode `docker compose up -d`.
3. Abra o painel do New API (`http://127.0.0.1:3001`, ou a URL do túnel) e crie o administrador.
   Se aparecer o login padrão `root` / `123456`, troque a senha na hora.
4. No New API:
   - **Canais**: cadastre a chave da API da **sua** conta na Anthropic. Deixe o redirecionamento de modelo vazio.
   - **Configurações → Ratios**: cole os arquivos de `ratios/` (instruções em `ratios/LEIA-ME.md`).
   - **Configurações de pagamento/resgate**: confirme os termos de conformidade, senão o New API recusa criar códigos de resgate.
   - No menu do seu usuário admin, crie um **token de acesso** com a permissão `redemption:write`
     e coloque em `NEWAPI_TOKEN` no `.env`.
5. Rode `docker compose up -d` de novo para o painel de pedidos ler o token.

## Usando o painel de pedidos

O painel só escuta no próprio servidor (`127.0.0.1:3002`). Do seu computador, abra um túnel SSH:

```bash
ssh -L 3002:127.0.0.1:3002 usuario@seu-servidor
```

e acesse `http://localhost:3002` com o usuário e a senha do `.env`.

1. Cliente manda o comprovante no WhatsApp → **Registrar pedido** (nome, WhatsApp, pacote).
2. Confira no banco se o Pix caiu → **Confirmar pagamento**. O código de recarga é criado no New API.
3. **Enviar no WhatsApp** abre a conversa com o código e as instruções prontas.

Os pedidos ficam em `painel/dados/pedidos.json`. Faça backup dessa pasta.
