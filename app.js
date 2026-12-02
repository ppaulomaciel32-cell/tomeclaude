const PRICES_PER_10M_BRL = {
  haiku: { official: 10.0, ours: 5.5 },
  sonnet5: { official: 30.0, ours: 15.0 },
  sonnet46: { official: 30.0, ours: 18.0 },
  opus46: { official: 50.0, ours: 30.0 },
};

const WHATSAPP_NUMBER = "5585991035373";

function formatBRL(value) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function updateCalculator() {
  const modelEl = document.getElementById("calc-model");
  const volumeEl = document.getElementById("calc-volume");
  const model = modelEl.value;
  const millions = Number(volumeEl.value);
  const unitsOf10M = millions / 10;

  const rates = PRICES_PER_10M_BRL[model];
  const officialTotal = rates.official * unitsOf10M;
  const ourTotal = rates.ours * unitsOf10M;
  const savings = officialTotal - ourTotal;
  const pct = Math.round((savings / officialTotal) * 100);

  document.getElementById("calc-volume-label").textContent = `${millions} milhões`;
  document.getElementById("calc-official").textContent = formatBRL(officialTotal);
  document.getElementById("calc-ours").textContent = formatBRL(ourTotal);
  document.getElementById("calc-savings").textContent = `${formatBRL(savings)} (${pct}%)`;
}

function setupTabs() {
  const tabs = document.querySelectorAll(".tab");
  const panels = document.querySelectorAll(".tab-panel");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      panels.forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
    });
  });
}

function setupModal() {
  const modal = document.getElementById("pix-modal");
  const closeBtn = document.getElementById("modal-close");
  const copyBtn = document.getElementById("copy-pix");
  const copyFeedback = document.getElementById("copy-feedback");
  const pixKey = document.getElementById("pix-key").textContent.trim();

  document.querySelectorAll("[data-plan]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const plan = btn.dataset.plan;
      const price = btn.dataset.price;

      document.getElementById("modal-plan").textContent = plan;
      document.getElementById("modal-price").textContent = `R$ ${price}`;

      const msg = encodeURIComponent(
        `Olá! Acabei de fazer o Pix do pacote *${plan}* (R$ ${price}) no TomeClaude. Segue o comprovante para liberar minha chave!`
      );
      document.getElementById("whatsapp-cta").href = `https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`;
      copyFeedback.textContent = "";
      modal.classList.remove("hidden");
    });
  });

  closeBtn.addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pixKey);
      copyFeedback.textContent = "Chave Pix copiada!";
    } catch {
      copyFeedback.textContent = "Selecione e copie a chave acima manualmente.";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("calc-model").addEventListener("change", updateCalculator);
  document.getElementById("calc-volume").addEventListener("input", updateCalculator);
  updateCalculator();
  setupTabs();
  setupModal();
});
