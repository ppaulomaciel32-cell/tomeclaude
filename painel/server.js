// Painel de pedidos do TomeClaude.
// Fluxo: você registra o pedido -> confere o Pix -> clica em "Confirmar pagamento"
// -> o painel cria um código de resgate no New API -> você envia pelo WhatsApp.
// Sem dependências: roda com Node 20+ (node server.js).

"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

// ---------- Configuração (variáveis de ambiente) ----------
const PORTA = Number(process.env.PAINEL_PORTA || 3002);
const USUARIO = process.env.PAINEL_USUARIO || "admin";
const SENHA = process.env.PAINEL_SENHA || "";
const NEWAPI_URL = (process.env.NEWAPI_URL || "http://new-api:3000").replace(/\/+$/, "");
const NEWAPI_TOKEN = process.env.NEWAPI_TOKEN || "";
const NEWAPI_USER_ID = process.env.NEWAPI_USER_ID || "1";
const URL_CLIENTE = process.env.PAINEL_CLIENTE_URL || "";
const COTACAO = Number(String(process.env.COTACAO_DOLAR || "5.50").replace(",", "."));
const PACOTES = String(process.env.PACOTES_BRL || "30,60,150")
  .split(",")
  .map((v) => Number(v.trim().replace(",", ".")))
  .filter((v) => v > 0);
const ARQUIVO = process.env.PAINEL_DADOS || path.join(__dirname, "dados", "pedidos.json");

// No New API, US$ 1 = 500.000 de saldo interno (common.QuotaPerUnit).
const SALDO_POR_DOLAR = 500000;

if (!SENHA || SENHA.length < 12) {
  console.error("Defina PAINEL_SENHA com pelo menos 12 caracteres no .env antes de iniciar o painel.");
  process.exit(1);
}
if (!(COTACAO > 0)) {
  console.error("COTACAO_DOLAR inválida.");
  process.exit(1);
}

// ---------- Armazenamento simples em arquivo JSON ----------
function carregar() {
  try {
    return JSON.parse(fs.readFileSync(ARQUIVO, "utf8"));
  } catch (e) {
    if (e.code === "ENOENT") return [];
    throw e;
  }
}

function salvar(pedidos) {
  fs.mkdirSync(path.dirname(ARQUIVO), { recursive: true });
  const tmp = ARQUIVO + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(pedidos, null, 2));
  fs.renameSync(tmp, ARQUIVO);
}

// ---------- Utilidades ----------
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function brl(v) {
  return Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function soDigitos(s) {
  let d = String(s || "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d; // número brasileiro sem DDI
  return d;
}

function saldoDoPacote(valorBrl) {
  return Math.round((valorBrl / COTACAO) * SALDO_POR_DOLAR);
}

function igualSeguro(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function autenticado(req) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Basic ")) return false;
  const [u, ...resto] = Buffer.from(h.slice(6), "base64").toString("utf8").split(":");
  return igualSeguro(u, USUARIO) && igualSeguro(resto.join(":"), SENHA);
}

// Bloqueia formulários enviados a partir de outros sites (CSRF).
function mesmaOrigem(req) {
  const origem = req.headers.origin || req.headers.referer;
  if (!origem) return true;
  try {
    return new URL(origem).host === req.headers.host;
  } catch {
    return false;
  }
}

function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    let dados = "";
    req.on("data", (c) => {
      dados += c;
      if (dados.length > 10000) {
        reject(new Error("corpo grande demais"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(Object.fromEntries(new URLSearchParams(dados))));
    req.on("error", reject);
  });
}

function redirecionar(res, aviso) {
  res.writeHead(303, { Location: "/" + (aviso ? "?aviso=" + encodeURIComponent(aviso) : "") });
  res.end();
}

// ---------- New API ----------
async function criarCodigoResgate(pedido) {
  if (!NEWAPI_TOKEN) throw new Error("NEWAPI_TOKEN não configurado no .env.");
  const resp = await fetch(NEWAPI_URL + "/api/redemption/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + NEWAPI_TOKEN,
      "New-Api-User": NEWAPI_USER_ID,
    },
    body: JSON.stringify({
      name: ("Pedido " + pedido.id.slice(0, 8)).slice(0, 20),
      quota: pedido.saldo,
      count: 1,
      expired_time: 0,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const texto = await resp.text();
  let json;
  try {
    json = JSON.parse(texto);
  } catch {
    throw new Error("Resposta inesperada do New API (HTTP " + resp.status + ").");
  }
  if (!json.success || !Array.isArray(json.data) || !json.data[0]) {
    throw new Error("New API recusou: " + (json.message || "HTTP " + resp.status));
  }
  return json.data[0];
}

function mensagemWhatsApp(p) {
  const linhas = [
    `Olá${p.nome ? " " + p.nome : ""}! Pagamento confirmado.`,
    "",
    `Seu código de recarga (saldo de ${brl(p.valor)}):`,
    p.codigo,
    "",
    "Como usar:",
    `1) Acesse ${URL_CLIENTE || "o painel"} e crie sua conta.`,
    "2) Na carteira, use a opção de resgatar código e cole o código acima.",
    "3) Crie sua chave de API na área de tokens.",
    "No painel você acompanha o saldo e o consumo de cada modelo.",
  ];
  return linhas.join("\n");
}

// ---------- Página ----------
function pagina(pedidos, aviso) {
  const pagos = pedidos.filter((p) => p.status === "pago");
  const faturado = pagos.reduce((s, p) => s + p.valor, 0);
  const pendentes = pedidos.filter((p) => p.status === "pendente").length;

  const linhas = pedidos
    .slice()
    .sort((a, b) => b.criado_em.localeCompare(a.criado_em))
    .map((p) => {
      let acoes = "";
      if (p.status === "pendente") {
        acoes = `
          <form method="post" action="/pedidos/${esc(p.id)}/pago" onsubmit="return confirm('Confirmar que o Pix de ${esc(brl(p.valor))} caiu na conta?')">
            <button class="ok">Confirmar pagamento</button>
          </form>
          <form method="post" action="/pedidos/${esc(p.id)}/cancelar" onsubmit="return confirm('Cancelar este pedido?')">
            <button class="sec">Cancelar</button>
          </form>`;
      } else if (p.status === "pago") {
        const wa = "https://wa.me/" + soDigitos(p.whatsapp) + "?text=" + encodeURIComponent(mensagemWhatsApp(p));
        acoes = `<code>${esc(p.codigo)}</code> <a class="ok" href="${esc(wa)}" target="_blank" rel="noopener">Enviar no WhatsApp</a>`;
      }
      return `<tr>
        <td>${esc(new Date(p.criado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }))}</td>
        <td>${esc(p.nome)}<br><small>${esc(p.whatsapp)}</small></td>
        <td>${esc(brl(p.valor))}<br><small>US$ ${(p.saldo / SALDO_POR_DOLAR).toFixed(2)} de saldo</small></td>
        <td><span class="st ${esc(p.status)}">${esc(p.status)}</span></td>
        <td class="acoes">${acoes}</td>
      </tr>`;
    })
    .join("");

  const opcoes = PACOTES.map((v) => `<option value="${v}">${esc(brl(v))}</option>`).join("");

  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Painel de pedidos — TomeClaude</title>
<style>
  body{font-family:system-ui,sans-serif;margin:0;background:#f6f3f2;color:#2c0e16}
  main{max-width:1000px;margin:0 auto;padding:24px 16px}
  h1{font-size:1.4rem;margin:0 0 16px}
  .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:20px}
  .card{background:#fff;border-radius:12px;padding:14px;border:1px solid #e8d9d5}
  .card b{display:block;font-size:1.3rem;margin-top:4px}
  form.novo{background:#fff;border:1px solid #e8d9d5;border-radius:12px;padding:14px;display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin-bottom:20px}
  label{display:flex;flex-direction:column;font-size:.8rem;gap:4px}
  input,select{padding:8px;border:1px solid #d5c2bd;border-radius:8px;font-size:.95rem}
  button,a.ok{padding:8px 12px;border-radius:8px;border:0;cursor:pointer;font-weight:600;text-decoration:none;font-size:.85rem;display:inline-block}
  .ok{background:#b01030;color:#fff}.sec{background:#eee;color:#333}
  table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden}
  th,td{padding:10px;border-bottom:1px solid #f0e6e3;text-align:left;font-size:.9rem;vertical-align:top}
  td.acoes form{display:inline}
  .st{padding:2px 8px;border-radius:99px;font-size:.75rem;background:#eee}
  .st.pago{background:#dcfce7;color:#166534}.st.pendente{background:#fef3c7;color:#92400e}.st.cancelado{background:#fee2e2;color:#991b1b}
  .aviso{background:#fff7ed;border:1px solid #fdba74;padding:10px;border-radius:8px;margin-bottom:16px}
  code{background:#f3eeee;padding:2px 6px;border-radius:6px}
  small{color:#7a5a62}
</style></head><body><main>
<h1>Painel de pedidos</h1>
${aviso ? `<div class="aviso">${esc(aviso)}</div>` : ""}
<div class="cards">
  <div class="card">Faturado (pagos)<b>${esc(brl(faturado))}</b></div>
  <div class="card">Pedidos pagos<b>${pagos.length}</b></div>
  <div class="card">Aguardando Pix<b>${pendentes}</b></div>
  <div class="card">Cotação usada<b>R$ ${esc(COTACAO.toFixed(2))}</b></div>
</div>
<form class="novo" method="post" action="/pedidos">
  <label>Nome<input name="nome" maxlength="80"></label>
  <label>WhatsApp<input name="whatsapp" required maxlength="20" placeholder="(85) 99999-9999"></label>
  <label>Pacote<select name="valor">${opcoes}</select></label>
  <button class="ok">Registrar pedido</button>
</form>
<table><thead><tr><th>Data</th><th>Cliente</th><th>Valor</th><th>Status</th><th>Ações</th></tr></thead>
<tbody>${linhas || '<tr><td colspan="5">Nenhum pedido ainda.</td></tr>'}</tbody></table>
</main></body></html>`;
}

// ---------- Rotas ----------
const confirmando = new Set();
async function rotear(req, res) {
  if (!autenticado(req)) {
    res.writeHead(401, { "WWW-Authenticate": 'Basic realm="Painel TomeClaude", charset="UTF-8"' });
    return res.end("Login necessário.");
  }

  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    return res.end(pagina(carregar(), url.searchParams.get("aviso")));
  }

  if (req.method !== "POST") {
    res.writeHead(404);
    return res.end("Não encontrado.");
  }
  if (!mesmaOrigem(req)) {
    res.writeHead(403);
    return res.end("Origem não permitida.");
  }

  const corpo = await lerCorpo(req);

  if (url.pathname === "/pedidos") {
    const valor = Number(corpo.valor);
    if (!PACOTES.includes(valor)) return redirecionar(res, "Pacote inválido.");
    if (soDigitos(corpo.whatsapp).length < 12) return redirecionar(res, "WhatsApp inválido. Use DDD + número.");
    const pedidos = carregar();
    pedidos.push({
      id: crypto.randomUUID(),
      criado_em: new Date().toISOString(),
      nome: String(corpo.nome || "").trim().slice(0, 80),
      whatsapp: String(corpo.whatsapp).trim().slice(0, 20),
      valor,
      saldo: saldoDoPacote(valor),
      status: "pendente",
      codigo: null,
    });
    salvar(pedidos);
    return redirecionar(res, "Pedido registrado. Confirme quando o Pix cair.");
  }

  const m = url.pathname.match(/^\/pedidos\/([0-9a-f-]{36})\/(pago|cancelar)$/);
  if (m) {
    const pedidos = carregar();
    const p = pedidos.find((x) => x.id === m[1]);
    if (!p) return redirecionar(res, "Pedido não encontrado.");
    if (p.status !== "pendente") return redirecionar(res, "Este pedido já foi " + p.status + ".");

    if (m[2] === "cancelar") {
      p.status = "cancelado";
      salvar(pedidos);
      return redirecionar(res, "Pedido cancelado.");
    }

    // Evita gerar dois códigos se o botão for clicado duas vezes.
    if (confirmando.has(p.id)) return redirecionar(res, "Este pedido já está sendo confirmado.");
    confirmando.add(p.id);
    try {
      p.codigo = await criarCodigoResgate(p);
    } catch (e) {
      return redirecionar(res, "Não foi possível gerar o código: " + e.message);
    } finally {
      confirmando.delete(p.id);
    }
    // Relê o arquivo para não apagar pedidos registrados enquanto o New API respondia.
    const atuais = carregar();
    const alvo = atuais.find((x) => x.id === p.id);
    alvo.codigo = p.codigo;
    alvo.status = "pago";
    alvo.pago_em = new Date().toISOString();
    salvar(atuais);
    return redirecionar(res, "Pagamento confirmado e código gerado. Agora envie pelo WhatsApp.");
  }

  res.writeHead(404);
  res.end("Não encontrado.");
}

http
  .createServer((req, res) => {
    rotear(req, res).catch((e) => {
      console.error(e);
      if (!res.headersSent) res.writeHead(500);
      res.end("Erro interno.");
    });
  })
  .listen(PORTA, () => console.log("Painel de pedidos na porta " + PORTA));
