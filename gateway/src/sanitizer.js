"use strict";

const STRIPPED_HEADERS = new Set([
  "server",
  "x-powered-by",
  "via",
  "x-new-api-user",
  "x-new-api-version",
  "x-oneapi-version",
  "x-one-api-request-id",
  "x-upstream-status",
  "x-upstream-host",
  "x-relay-id",
  "x-envoy-upstream-service-time",
  "cf-ray",
  "cf-cache-status",
  "alt-svc",
]);

const LEAK_PATTERNS = [
  /https?:\/\/[^\s"'<>]+/gi,
  /haimax/gi,
  /token5u/gi,
  /catfk/gi,
  /new[-_\s]?api/gi,
  /one[-_\s]?api/gi,
  /claude[-_]?kiro/gi,
  /[\u4e00-\u9fff]+/g, // remove caracteres chineses de nomes internos de grupos/erros
];

function sanitizeResponseHeaders(rawHeaders) {
  const clean = {};
  for (const [key, value] of Object.entries(rawHeaders || {})) {
    const lower = key.toLowerCase();
    if (STRIPPED_HEADERS.has(lower)) continue;
    if (lower.startsWith("x-new-api") || lower.startsWith("x-oneapi") || lower.startsWith("x-upstream")) {
      continue;
    }
    clean[key] = value;
  }
  clean["x-tomeclaude-gateway"] = "1.0";
  return clean;
}

function scrubText(text) {
  let out = String(text || "");
  for (const pattern of LEAK_PATTERNS) {
    out = out.replace(pattern, "[TomeClaude]");
  }
  return out.replace(/\s{2,}/g, " ").trim();
}

function mapCleanError(statusCode, rawBody) {
  const text = String(rawBody || "");
  const lower = text.toLowerCase();

  if (statusCode === 429 || lower.includes("rate limit") || lower.includes("too many requests")) {
    return {
      status: 429,
      code: "rate_limit_error",
      message: "Alta demanda momentânea no gateway TomeClaude. Aguarde alguns segundos e tente novamente.",
    };
  }

  if (
    lower.includes("insufficient") ||
    lower.includes("quota") ||
    lower.includes("balance") ||
    lower.includes("credit")
  ) {
    return {
      status: statusCode >= 400 ? statusCode : 402,
      code: "insufficient_quota",
      message: "Saldo ou cota da chave TomeClaude atingido. Solicite uma recarga via Pix no suporte.",
    };
  }

  if (lower.includes("model") && (lower.includes("not found") || lower.includes("unavailable") || lower.includes("not allowed"))) {
    return {
      status: 400,
      code: "model_unavailable",
      message: "Modelo indisponível neste plano TomeClaude. Use claude-sonnet-5-5 ou solicite upgrade de plano.",
    };
  }

  if (statusCode >= 500) {
    return {
      status: 502,
      code: "gateway_error",
      message: "Instabilidade temporária ao processar sua requisição no TomeClaude. Tente novamente em instantes.",
    };
  }

  return {
    status: statusCode >= 400 ? statusCode : 400,
    code: "request_error",
    message: scrubText(text) || "Não foi possível processar a requisição no TomeClaude.",
  };
}

function sanitizeErrorBody(statusCode, rawBody) {
  const mapped = mapCleanError(statusCode, rawBody);
  return {
    status: mapped.status,
    json: {
      type: "error",
      error: {
        type: mapped.code,
        message: mapped.message,
      },
    },
  };
}

module.exports = {
  STRIPPED_HEADERS,
  sanitizeResponseHeaders,
  sanitizeErrorBody,
  scrubText,
};
