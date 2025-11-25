document.addEventListener("DOMContentLoaded", () => {
  const enabledCheckbox = document.getElementById("enabledCheckbox");
  const domainsInput = document.getElementById("domainsInput");
  const categoriesContainer = document.getElementById("categoriesContainer");
  const saveBtn = document.getElementById("saveBtn");
  const resetBtn = document.getElementById("resetBtn");
  const statusMsg = document.getElementById("statusMsg");
  const domainHint = document.getElementById("domainsHint");
  const currentDomainSpan = document.getElementById("currentDomain");
  const currentDomainState = document.getElementById("currentDomainState");

  const DOMAIN_PATTERN =
    /^(\*\.)?[a-z0-9]+(?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9]+(?:[a-z0-9-]*[a-z0-9])?)*$/i;

  let latestSettings = SharedSettings.DEFAULT_SETTINGS;
  let currentHostname = "";
  const categoryControls = [];
  let statusTimer = null;

  function showStatus(message) {
    statusMsg.textContent = message;
    if (statusTimer) {
      clearTimeout(statusTimer);
    }

    statusTimer = setTimeout(() => {
      statusMsg.textContent = "";
      statusTimer = null;
    }, 2500);
  }

  function showDomainHint(message, state = "") {
    domainHint.textContent = message;
    domainHint.dataset.state = state;
  }

  function parseCommaList(value) {
    return value
      .split(",")
      .map((word) => word.trim())
      .filter(Boolean);
  }

  function validateDomains(domains = []) {
    return domains.filter((domain) => !DOMAIN_PATTERN.test(domain));
  }

  function isDomainAllowed(hostname, domains) {
    if (!domains || domains.length === 0) return true;

    const normalizedHost = (hostname || "").toLowerCase();
    return domains.some((domain) => {
      const normalized = domain.toLowerCase();
      if (normalized === "*") return true;
      if (normalized.startsWith("*.") && normalizedHost.endsWith(normalized.slice(1))) {
        return true;
      }
      return normalizedHost === normalized || normalizedHost.endsWith("." + normalized);
    });
  }

  function updateCategoryPreview(control) {
    const words = parseCommaList(control.wordsInput.value || "");
    control.preview.textContent =
      words.length === 0 ? "Sem palavras cadastradas" : words.join(", ");
  }

  function createCategoryControl(key, metadata = {}) {
    const section = document.createElement("section");
    section.className = "category-section";
    section.dataset.categoryKey = key;

    const header = document.createElement("div");
    header.className = "category-header";

    const toggleLabel = document.createElement("label");
    toggleLabel.className = "category-toggle";
    const toggleInput = document.createElement("input");
    toggleInput.type = "checkbox";
    const toggleText = document.createElement("span");
    toggleText.textContent = metadata.displayName || key;
    toggleLabel.append(toggleInput, toggleText);

    const colorLabel = document.createElement("label");
    colorLabel.className = "color-label";
    colorLabel.textContent = "Cor";
    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.value = metadata.color || "#ffffff";
    colorLabel.appendChild(colorInput);

    header.append(toggleLabel, colorLabel);

    const label = document.createElement("label");
    label.className = "category-label";
    label.innerHTML = `Palavras categoria <strong>${metadata.displayName || key}</strong>`;

    const description = document.createElement("div");
    description.className = "category-description";
    description.textContent =
      metadata.description || "Adicione palavras separadas por vírgula.";

    const wordsInput = document.createElement("textarea");
    wordsInput.dataset.categoryWords = "";
    wordsInput.placeholder = "palavra, palavra, palavra";

    const preview = document.createElement("div");
    preview.className = "category-preview";
    preview.textContent = "Sem palavras cadastradas";

    section.append(header, label, description, wordsInput, preview);

    wordsInput.addEventListener("input", () =>
      updateCategoryPreview({ wordsInput, preview })
    );

    return {
      key,
      section,
      toggle: toggleInput,
      colorInput,
      wordsInput,
      preview
    };
  }

  function populateCategorySections() {
    categoriesContainer.innerHTML = "";
    categoryControls.length = 0;

    const sources =
      SharedVocabulary?.listCategoryKeys?.() || Object.keys(SharedSettings.DEFAULT_SETTINGS.categories);

    sources.forEach((key) => {
      const metadata =
        SharedVocabulary?.getCategory?.(key) ||
        SharedSettings.DEFAULT_SETTINGS.categories[key] ||
        {};
      const control = createCategoryControl(key, metadata);
      categoriesContainer.appendChild(control.section);
      categoryControls.push(control);
    });
  }

  function populateCategories(settings) {
    categoryControls.forEach((control) => {
      const categoryConfig = settings.categories?.[control.key] || {};
      control.toggle.checked = categoryConfig.enabled ?? true;
      control.colorInput.value =
        categoryConfig.color ||
        SharedSettings.DEFAULT_SETTINGS.categories?.[control.key]?.color ||
        "#ffffff";
      control.wordsInput.value = (categoryConfig.words || []).join(", ");
      updateCategoryPreview(control);
    });
  }

  function gatherCategories() {
    const categories = {};
    categoryControls.forEach((control) => {
      categories[control.key] = {
        ...(latestSettings.categories?.[control.key] || {}),
        enabled: control.toggle.checked,
        color: control.colorInput.value,
        words: parseCommaList(control.wordsInput.value || "")
      };
    });
    return categories;
  }

  function refreshDomainState() {
    if (!currentHostname) {
      currentDomainState.textContent = "Domínio atual não disponível.";
      currentDomainState.dataset.state = "unknown";
      return;
    }

    const allowed = isDomainAllowed(currentHostname, latestSettings.domains);
    if (!latestSettings.enabled) {
      currentDomainState.textContent = `Domínio atual: ${currentHostname}. Realce desativado nas configurações.`;
      currentDomainState.dataset.state = "disabled";
    } else if (!allowed) {
      currentDomainState.textContent = `Domínio atual: ${currentHostname}. Os filtros de domínio bloqueiam este site.`;
      currentDomainState.dataset.state = "blocked";
    } else {
      currentDomainState.textContent = `Domínio atual: ${currentHostname}. Realce ativo neste domínio.`;
      currentDomainState.dataset.state = "active";
    }
  }

  function populateFields(settings) {
    latestSettings = settings;
    enabledCheckbox.checked = settings.enabled;
    domainsInput.value = (settings.domains || []).join(", ");
    populateCategories(settings);
    refreshDomainState();
    showDomainHint("", "");
  }

  populateCategorySections();

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    try {
      const url = new URL(tabs[0].url || "");
      currentHostname = url.hostname;
      currentDomainSpan.textContent = currentHostname;
    } catch (error) {
      currentDomainSpan.textContent = "(não disponível)";
      currentHostname = "";
    } finally {
      refreshDomainState();
    }
  });

  chrome.storage.sync.get("settings", (data) => {
    const settings = SharedSettings.mergeSettingsWithDefaults(data.settings);
    populateFields(settings);
  });

  saveBtn.addEventListener("click", () => {
    const domains = parseCommaList(domainsInput.value);
    const invalidDomains = validateDomains(domains);

    if (invalidDomains.length > 0) {
      showDomainHint(
        `Domínios inválidos: ${invalidDomains.join(", ")}`,
        "error"
      );
      return;
    }

    const updated = {
      ...latestSettings,
      enabled: enabledCheckbox.checked,
      domains,
      categories: gatherCategories()
    };

    const normalized = SharedSettings.mergeSettingsWithDefaults(updated);
    chrome.storage.sync.set({ settings: normalized }, () => {
      populateFields(normalized);
      showDomainHint("Domínios salvos.", "success");
      showStatus("Configurações salvas.");
    });
  });

  resetBtn.addEventListener("click", () => {
    if (!window.confirm("Restaurar padrões? Isso removerá palavras personalizadas.")) {
      return;
    }

    chrome.storage.sync.set({ settings: SharedSettings.DEFAULT_SETTINGS }, () => {
      populateFields(SharedSettings.DEFAULT_SETTINGS);
      showDomainHint("", "");
      showStatus("Configurações restauradas.");
    });
  });
});
