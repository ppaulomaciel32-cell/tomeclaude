"use strict";

const http = require("node:http");
const https = require("node:https");
const { URL } = require("node:url");
const { sanitizeResponseHeaders, sanitizeErrorBody } = require("./sanitizer");
const { provisionClientOrder } = require("./provisioner");

function collectBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function createProxyServer({
  upstreamUrl = process.env.NEW_API_URL || "http://new-api:3000",
  adminSecret = process.env.TOMECLAUDE_ADMIN_SECRET || "",
} = {}) {
  const target = new URL(upstreamUrl);
  const transport = target.protocol === "https:" ? https : http;

  return http.createServer(async (req, res) => {
    try {
      if (req.url === "/health" && req.method === "GET") {
        const body = JSON.stringify({ status: "ok", gateway: "tomeclaude" });
        res.writeHead(200, {
          "Content-Type": "application/json",
          "x-tomeclaude-gateway": "1.0",
        });
        res.end(body);
        return;
      }

      if (req.url === "/admin/provision" && req.method === "POST") {
        if (!adminSecret || req.headers["x-tomeclaude-admin"] !== adminSecret) {
          res.writeHead(401, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Não autorizado." }));
          return;
        }
        const raw = await collectBody(req);
        const payload = JSON.parse(raw.toString("utf8") || "{}");
        const result = await provisionClientOrder(payload);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(result));
        return;
      }

      const fwdHeaders = { ...req.headers, host: target.host };
      delete fwdHeaders["connection"];

      const proxyReq = transport.request(
        {
          hostname: target.hostname,
          port: target.port || (target.protocol === "https:" ? 443 : 80),
          path: req.url,
          method: req.method,
          headers: fwdHeaders,
        },
        (proxyRes) => {
          const status = proxyRes.statusCode || 502;
          const cleanHeaders = sanitizeResponseHeaders(proxyRes.headers);

          if (status >= 400) {
            const errChunks = [];
            proxyRes.on("data", (c) => errChunks.push(c));
            proxyRes.on("end", () => {
              const rawErr = Buffer.concat(errChunks).toString("utf8");
              const sanitized = sanitizeErrorBody(status, rawErr);
              const payload = JSON.stringify(sanitized.json);

              delete cleanHeaders["content-length"];
              delete cleanHeaders["transfer-encoding"];
              cleanHeaders["content-type"] = "application/json; charset=utf-8";
              cleanHeaders["content-length"] = Buffer.byteLength(payload);
              if (sanitized.status === 429 && !cleanHeaders["retry-after"]) {
                cleanHeaders["retry-after"] = "3";
              }

              res.writeHead(sanitized.status, cleanHeaders);
              res.end(payload);
            });
            return;
          }

          res.writeHead(status, cleanHeaders);
          proxyRes.pipe(res);
        }
      );

      proxyReq.on("error", () => {
        const sanitized = sanitizeErrorBody(502, "upstream connection failed");
        const payload = JSON.stringify(sanitized.json);
        res.writeHead(502, {
          "Content-Type": "application/json; charset=utf-8",
          "x-tomeclaude-gateway": "1.0",
        });
        res.end(payload);
      });

      req.pipe(proxyReq);
    } catch {
      const sanitized = sanitizeErrorBody(500, "internal gateway error");
      res.writeHead(500, {
        "Content-Type": "application/json; charset=utf-8",
        "x-tomeclaude-gateway": "1.0",
      });
      res.end(JSON.stringify(sanitized.json));
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PROXY_PORT || "4000");
  const server = createProxyServer();
  server.listen(port, "0.0.0.0", () => {
    console.log(`TomeClaude white-label proxy listening on :${port}`);
  });
}

module.exports = { createProxyServer };
