"use strict";

const assert = require("node:assert/strict");
const http = require("node:http");
const { createProxyServer } = require("../src/proxy");
const { calculatePackageQuota, buildClientDeliveryMessage } = require("../src/rating");

function request(url, method = "POST", body = "{}") {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method, headers: { "Content-Type": "application/json" } }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString("utf8"),
        });
      });
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

async function run() {
  // Mock upstream simulando New API + headers e erro vazado de fornecedor
  const mockUpstream = http.createServer((req, res) => {
    if (req.url === "/v1/messages-ok") {
      res.writeHead(200, {
        "Content-Type": "application/json",
        Server: "openresty/1.21.4",
        "X-Powered-By": "New-API",
        "X-New-Api-User": "admin-upstream",
        Via: "1.1 upstream-relay",
      });
      res.end(
        JSON.stringify({
          id: "msg_01",
          model: "claude-sonnet-5-5",
          content: [{ type: "text", text: "OK" }],
        })
      );
      return;
    }

    if (req.url === "/v1/messages-err") {
      res.writeHead(429, {
        "Content-Type": "application/json",
        Server: "openresty/1.21.4",
        "X-Powered-By": "New-API",
        "X-New-Api-Version": "v1.0.0",
        "X-Upstream-Host": "api.haimax.site",
      });
      res.end(
        JSON.stringify({
          error: {
            message:
              "Upstream https://api.haimax.site group claude-kiro(逆向特惠) rate limit / insufficient_quota",
          },
        })
      );
      return;
    }

    res.writeHead(404);
    res.end("{}");
  });

  await new Promise((r) => mockUpstream.listen(0, "127.0.0.1", r));
  const upPort = mockUpstream.address().port;

  const proxy = createProxyServer({ upstreamUrl: `http://127.0.0.1:${upPort}` });
  await new Promise((r) => proxy.listen(0, "127.0.0.1", r));
  const proxyPort = proxy.address().port;

  try {
    // 1. Teste de Sucesso
    const okRes = await request(`http://127.0.0.1:${proxyPort}/v1/messages-ok`, "POST", "{}");
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers["server"], undefined);
    assert.equal(okRes.headers["x-powered-by"], undefined);
    assert.equal(okRes.headers["x-new-api-user"], undefined);
    assert.equal(okRes.headers["via"], undefined);
    assert.equal(okRes.headers["x-tomeclaude-gateway"], "1.0");

    // 2. Teste de Erro Upstream (429 com vazamento simulado)
    const errRes = await request(`http://127.0.0.1:${proxyPort}/v1/messages-err`, "POST", "{}");
    assert.equal(errRes.status, 429);
    assert.equal(errRes.headers["server"], undefined);
    assert.equal(errRes.headers["x-powered-by"], undefined);
    assert.equal(errRes.headers["x-new-api-version"], undefined);
    assert.equal(errRes.headers["x-upstream-host"], undefined);
    assert.equal(errRes.headers["retry-after"], "3");
    assert.ok(!/haimax|kiro|逆向|new-api/i.test(errRes.body), "Erro vazou referência upstream!");

    // 3. Teste de Rating & Entrega
    const pkg10 = calculatePackageQuota("10M");
    assert.equal(pkg10.group, "tomeclaude-mix");
    assert.equal(pkg10.rating, 0.45);
    assert.ok(pkg10.grossMarginPercent > 70);

    const delivery = buildClientDeliveryMessage({
      domain: "https://api.tomeclaude.com.br",
      apiKey: "sk-tc-demo",
      packageLabel: pkg10.packageLabel,
      groupName: pkg10.group,
    });
    assert.ok(delivery.includes('ANTHROPIC_DEFAULT_MODEL=claude-sonnet-5-5'));
    assert.ok(delivery.includes('/model haiku'));
    assert.ok(delivery.includes('/model opusplan'));
    assert.ok(!/haimax|token5u|catfk/i.test(delivery));

    console.log("=== TESTE 1 (SUCESSO) ===");
    console.log("Status:", okRes.status);
    console.log("Headers:", JSON.stringify(okRes.headers));
    console.log("Body:", okRes.body);

    console.log("\n=== TESTE 2 (ERRO UPSTREAM SANITIZADO) ===");
    console.log("Status:", errRes.status);
    console.log("Headers:", JSON.stringify(errRes.headers));
    console.log("Body:", errRes.body);

    console.log("\n=== TESTE 3 (RATING 0.38 / 0.45 / 0.50 & ENTREGA) ===");
    console.log("4M eco:", JSON.stringify(calculatePackageQuota("4M")));
    console.log("10M mix:", JSON.stringify(pkg10));
    console.log("100M pro:", JSON.stringify(calculatePackageQuota("100M")));
  } finally {
    proxy.close();
    mockUpstream.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
