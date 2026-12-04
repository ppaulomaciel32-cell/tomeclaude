"use strict";

const {
  GROUPS,
  calculatePackageQuota,
  buildClientDeliveryMessage,
} = require("./rating");

async function httpJson(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  return { ok: res.ok, status: res.status, data };
}

/**
 * Garante que os grupos tomeclaude-eco (0.38), tomeclaude-mix (0.45) e tomeclaude-pro (0.50)
 * existam nas opcoes de GroupRatio do New API.
 */
async function syncGroupRatiosToNewApi({ newApiBaseUrl, adminToken }) {
  const groupRatioPayload = {};
  for (const grp of Object.values(GROUPS)) {
    groupRatioPayload[grp.name] = grp.rating;
  }

  return httpJson(`${newApiBaseUrl.replace(/\/+$/, "")}/api/option/`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      key: "GroupRatio",
      value: JSON.stringify(groupRatioPayload),
    }),
  });
}

/**
 * Cria chave com cota travada no grupo correto do New API e registra em orders + api_clients no Supabase.
 */
async function provisionClientOrder({
  customerName,
  customerWhatsapp,
  packageKey,
  groupOverride,
  domain = process.env.TOMECLAUDE_DOMAIN || "https://api.tomeclaude.com.br",
  newApiBaseUrl = process.env.NEW_API_URL || "http://new-api:3000",
  newApiAdminToken = process.env.NEW_API_ADMIN_TOKEN || "",
  supabaseUrl = process.env.SUPABASE_URL || "",
  supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "",
}) {
  const calc = calculatePackageQuota(packageKey, groupOverride);
  const keyLabel = `tc_${customerWhatsapp.replace(/\D/g, "").slice(-6)}_${packageKey.toLowerCase()}`;

  let generatedKey = null;
  if (newApiAdminToken) {
    const tokenRes = await httpJson(`${newApiBaseUrl.replace(/\/+$/, "")}/api/token/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${newApiAdminToken}`,
      },
      body: JSON.stringify({
        name: keyLabel,
        remain_quota: calc.newApiQuota,
        unlimited_quota: false,
        expired_time: -1,
        model_limits_enabled: true,
        model_limits: calc.models.join(","),
        group: calc.group,
      }),
    });

    if (!tokenRes.ok || (tokenRes.data && tokenRes.data.success === false)) {
      throw new Error(`Falha ao criar chave no New API (HTTP ${tokenRes.status})`);
    }
    generatedKey = tokenRes.data?.data?.key || tokenRes.data?.key || null;
  }

  const supabaseSaved = { orders: false, api_clients: false };
  if (supabaseUrl && supabaseServiceKey) {
    const sbHeaders = {
      "Content-Type": "application/json",
      apikey: supabaseServiceKey,
      Authorization: `Bearer ${supabaseServiceKey}`,
      Prefer: "return=representation",
    };

    const orderRes = await httpJson(`${supabaseUrl.replace(/\/+$/, "")}/rest/v1/orders`, {
      method: "POST",
      headers: sbHeaders,
      body: JSON.stringify({
        customer_name: customerName || null,
        customer_whatsapp: customerWhatsapp,
        plan_name: `${calc.packageLabel} (${calc.group})`,
        amount_brl: calc.priceBrl,
        status: "delivered",
        notes: `rating=${calc.rating}; quota=${calc.newApiQuota}; margin=${calc.grossMarginPercent}%`,
      }),
    });
    supabaseSaved.orders = orderRes.ok;

    const clientRes = await httpJson(`${supabaseUrl.replace(/\/+$/, "")}/rest/v1/api_clients`, {
      method: "POST",
      headers: sbHeaders,
      body: JSON.stringify({
        customer_whatsapp: customerWhatsapp,
        plan_group: calc.group,
        quota_limit: calc.nominalUnits,
        key_label: keyLabel,
        active: true,
      }),
    });
    supabaseSaved.api_clients = clientRes.ok;
  }

  const deliveryMessage = buildClientDeliveryMessage({
    domain,
    apiKey: generatedKey || "<CHAVE_GERADA_NO_PAINEL>",
    packageLabel: calc.packageLabel,
    groupName: calc.group,
  });

  return {
    keyLabel,
    apiKey: generatedKey,
    pricing: calc,
    supabaseSaved,
    deliveryMessage,
  };
}

module.exports = {
  syncGroupRatiosToNewApi,
  provisionClientOrder,
};
