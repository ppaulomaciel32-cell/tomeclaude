"use strict";

const UPSTREAM_COST_RATIO = Number(process.env.UPSTREAM_COST_RATIO || "0.13");
const QUOTA_PER_UNIT = 500000; // 1.00 unidade de credito = 500k quota interna no New API

const GROUPS = {
  "tomeclaude-eco": {
    name: "tomeclaude-eco",
    rating: 0.38,
    defaultModel: "claude-haiku-5-5",
    models: ["claude-haiku-5-5", "claude-sonnet-5-5"],
    description: "Focado em Haiku 5.5 e Sonnet 5.5 para máxima duração de tokens.",
  },
  "tomeclaude-mix": {
    name: "tomeclaude-mix",
    rating: 0.45,
    defaultModel: "claude-sonnet-5-5",
    models: [
      "claude-sonnet-5-5",
      "claude-haiku-5-5",
      "claude-opus-4-6",
      "claude-fable-5-2",
    ],
    description: "Equilibrado: Sonnet 5.5 padrão, Haiku 5.5 rápido e Opus/Fable sob demanda.",
  },
  "tomeclaude-pro": {
    name: "tomeclaude-pro",
    rating: 0.50,
    defaultModel: "claude-opus-4-6",
    models: ["claude-opus-4-6", "claude-fable-5-2", "claude-sonnet-5-5"],
    description: "Acesso prioritário a Opus 4.6 e Fable 5.2 para produção pesada.",
  },
};

const PACKAGES = {
  "4M": { label: "4M Tokens", tokensMillions: 4, priceBrl: 15.0, defaultGroup: "tomeclaude-eco" },
  "10M": { label: "10M Tokens", tokensMillions: 10, priceBrl: 30.0, defaultGroup: "tomeclaude-mix" },
  "30M": { label: "30M Tokens", tokensMillions: 30, priceBrl: 60.0, defaultGroup: "tomeclaude-mix" },
  "100M": { label: "100M Tokens", tokensMillions: 100, priceBrl: 150.0, defaultGroup: "tomeclaude-pro" },
};

/**
 * Converte pacote pago em Pix para cota travada no grupo correspondente do New API.
 * Base de referencia: 1M tokens medios no mix (~$1.60 nominal * rating) convertido em quota interna.
 */
function calculatePackageQuota(packageKey, groupOverride) {
  const pkg = PACKAGES[packageKey];
  if (!pkg) {
    throw new Error(`Pacote inválido: ${packageKey}. Use: ${Object.keys(PACKAGES).join(", ")}`);
  }

  const groupKey = groupOverride || pkg.defaultGroup;
  const group = GROUPS[groupKey];
  if (!group) {
    throw new Error(`Grupo inválido: ${groupKey}. Use: ${Object.keys(GROUPS).join(", ")}`);
  }

  // Custo nominal base por 1M tokens antes do multiplicador de grupo: ~1.60 unidades
  const nominalUnits = pkg.tokensMillions * 1.6 * group.rating;
  const newApiQuota = Math.round(nominalUnits * QUOTA_PER_UNIT);

  // Custo estimado no upstream (0.13x) para auditoria de margem
  const upstreamUnits = pkg.tokensMillions * 1.6 * UPSTREAM_COST_RATIO;
  const grossMarginRatio = (group.rating - UPSTREAM_COST_RATIO) / group.rating;

  return {
    packageKey,
    packageLabel: pkg.label,
    tokensMillions: pkg.tokensMillions,
    priceBrl: pkg.priceBrl,
    group: group.name,
    rating: group.rating,
    models: group.models,
    defaultModel: group.defaultModel,
    newApiQuota,
    nominalUnits: Number(nominalUnits.toFixed(4)),
    upstreamCostUnits: Number(upstreamUnits.toFixed(4)),
    grossMarginPercent: Number((grossMarginRatio * 100).toFixed(1)),
  };
}

/**
 * Gera a mensagem pronta de entrega ao cliente (Claude Desktop e Claude Code) sem expor upstream.
 */
function buildClientDeliveryMessage({ domain, apiKey, packageLabel, groupName }) {
  const baseUrl = domain.replace(/\/+$/, "");
  return [
    `Acesso *TomeClaude* liberado (${packageLabel} • plano ${groupName})!`,
    ``,
    `*1) No Claude Desktop (App Oficial):*`,
    `Help -> Troubleshooting -> Enable Developer Mode -> Developer -> Configure Third-Party Inference`,
    `• Base URL: ${baseUrl}`,
    `• API Key: ${apiKey}`,
    ``,
    `*2) No Claude Code (Terminal):*`,
    `set ANTHROPIC_BASE_URL=${baseUrl}`,
    `set ANTHROPIC_AUTH_TOKEN=${apiKey}`,
    `set ANTHROPIC_DEFAULT_MODEL=claude-sonnet-5-5`,
    ``,
    `*Dica para seu saldo render muito mais:*`,
    `• Use \`/model haiku\` para tarefas rápidas e revisões simples`,
    `• Use \`/model opusplan\` para planejar com Opus e executar economizando tokens`,
  ].join("\n");
}

module.exports = {
  GROUPS,
  PACKAGES,
  QUOTA_PER_UNIT,
  UPSTREAM_COST_RATIO,
  calculatePackageQuota,
  buildClientDeliveryMessage,
};
