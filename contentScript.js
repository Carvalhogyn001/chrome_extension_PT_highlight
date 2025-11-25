const PAGE_HOSTNAME = window.location.hostname || "";
const HIGHLIGHT_CLASS_PREFIX = "pt-word-highlighter-";
const HIGHLIGHT_BASE_CLASS = "pt-word-highlighter";
const DIACRITIC_MARK = /\p{M}/u;

const blockedTags = new Set([
  "script",
  "style",
  "noscript",
  "textarea",
  "input",
  "iframe",
  "canvas",
  "svg"
]);

const regexCache = new Map();

let usageStats = {};
let usageMax = 1;

let mutationObserver = null;
let pendingMutationTimeout = null;
let activeSettings = null;

function loadSettingsForContent(callback) {
  chrome.storage.sync.get("settings", (data) => {
    const settings = SharedSettings.mergeSettingsWithDefaults(data.settings);
    callback(settings);
  });
}

function isDomainAllowed(hostname, domains) {
  if (!domains || domains.length === 0) return true;

  const normalizedHost = (hostname || "").toLowerCase();

  return domains.some((domain) => {
    if (!domain) return false;
    const normalized = domain.toLowerCase();
    if (normalized === "*") {
      return true;
    }

    if (normalized.startsWith("*.") && normalizedHost.endsWith(normalized.slice(1))) {
      return true;
    }

    return (
      normalizedHost === normalized ||
      normalizedHost.endsWith("." + normalized)
    );
  });
}

function escapeRegExp(char) {
  return char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildWordPattern(word) {
  const normalized = word.normalize("NFD");
  const parts = [];

  for (const char of normalized) {
    if (DIACRITIC_MARK.test(char)) {
      continue;
    }

    if (/\s/.test(char)) {
      parts.push("\\s+");
      continue;
    }

    parts.push(`${escapeRegExp(char)}\\p{M}*`);
  }

  return parts.join("");
}

function buildWordRegex(words) {
  const filtered = (words || [])
    .map((word) => (typeof word === "string" ? word.trim() : ""))
    .filter((word) => word.length > 0);
  if (filtered.length === 0) return null;

  const patterns = filtered
    .map((word) => buildWordPattern(word))
    .filter((pattern) => pattern.length > 0);
  if (patterns.length === 0) return null;

  const pattern = `\\b(${patterns.join("|")})\\b`;
  return new RegExp(pattern, "giu");
}

function getCategoryRegex(categoryKey, words) {
  const normalizedWords = SharedSettings.normalizeWordList(words);
  if (normalizedWords.length === 0) {
    regexCache.delete(categoryKey);
    return null;
  }

  const signature = normalizedWords.join("|");
  const cached = regexCache.get(categoryKey);

  if (cached && cached.signature === signature) {
    return cached.regex;
  }

  const regex = buildWordRegex(normalizedWords);
  if (regex) {
    regexCache.set(categoryKey, { signature, regex });
  }

  return regex;
}

function createHighlightSpan(categoryKey, color, content) {
  const span = document.createElement("span");
  span.textContent = content;
  span.classList.add(
    HIGHLIGHT_BASE_CLASS,
    `${HIGHLIGHT_CLASS_PREFIX}${categoryKey}`
  );
  span.style.backgroundColor = color;
  span.style.color = "inherit";
  span.style.borderRadius = "2px";
  span.style.padding = "0 2px";
  span.dataset.category = categoryKey;
  span.setAttribute("aria-label", `highlighted ${categoryKey}`);
  span.setAttribute("data-pt-word-highlighter", "true");
  return span;
}

function highlightTextNodeForCategory(textNode, regex, categoryKey, color) {
  const text = textNode.nodeValue;
  if (!text) return;

  const parent = textNode.parentNode;
  if (!parent) return;

  if (
    parent.classList &&
    Array.from(parent.classList).some((cls) =>
      cls.startsWith(HIGHLIGHT_CLASS_PREFIX)
    )
  ) {
    return;
  }

  regex.lastIndex = 0;
  let match;
  let lastIndex = 0;
  const fragment = document.createDocumentFragment();
  let hasMatch = false;

  while ((match = regex.exec(text)) !== null) {
    hasMatch = true;
    const matchStart = match.index;
    const matchEnd = matchStart + match[0].length;

    if (matchStart > lastIndex) {
      fragment.appendChild(
        document.createTextNode(text.slice(lastIndex, matchStart))
      );
    }

    const span = createHighlightSpan(categoryKey, color, text.slice(matchStart, matchEnd));
    fragment.appendChild(span);
    lastIndex = matchEnd;
  }

  if (!hasMatch) return;

  if (lastIndex < text.length) {
    fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
  }

  parent.replaceChild(fragment, textNode);
}

function highlightCategoryOnPage(categoryKey, categoryConfig) {
  if (!categoryConfig.enabled) return;

  const regex = getCategoryRegex(categoryKey, categoryConfig.words);
  if (!regex) {
    return;
  }

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) {
          return NodeFilter.FILTER_REJECT;
        }

        const parent = node.parentNode;
        if (!parent) return NodeFilter.FILTER_REJECT;

        const tagName = parent.nodeName.toLowerCase();
        if (blockedTags.has(tagName) || parent.isContentEditable) {
          return NodeFilter.FILTER_REJECT;
        }

        return NodeFilter.FILTER_ACCEPT;
      }
    },
    false
  );

  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    textNodes.push(node);
  }

  textNodes.forEach((textNode) =>
    highlightTextNodeForCategory(
      textNode,
      regex,
      categoryKey,
      categoryConfig.color
    )
  );
}

function applyHighlights(settings) {
  Object.entries(settings.categories || {}).forEach(([key, config]) => {
    highlightCategoryOnPage(key, config);
  });
}

function clearHighlights() {
  const spans = document.querySelectorAll(
    `span[class^="${HIGHLIGHT_CLASS_PREFIX}"]`
  );
  spans.forEach((span) => {
    span.replaceWith(document.createTextNode(span.textContent));
  });
}

function scheduleHighlightReapply() {
  if (pendingMutationTimeout) {
    clearTimeout(pendingMutationTimeout);
  }

  pendingMutationTimeout = setTimeout(() => {
    pendingMutationTimeout = null;
    if (
      !activeSettings ||
      !activeSettings.enabled ||
      !isDomainAllowed(PAGE_HOSTNAME, activeSettings.domains)
    ) {
      return;
    }

    applyHighlights(activeSettings);
  }, 250);
}

function startObserver() {
  if (mutationObserver || !window.MutationObserver) return;

  mutationObserver = new MutationObserver((mutations) => {
    const shouldRun = mutations.some(
      (mutation) =>
        (mutation.addedNodes && mutation.addedNodes.length > 0) ||
        mutation.type === "characterData"
    );

    if (!shouldRun) return;

    scheduleHighlightReapply();
  });

  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
}

function handleSettingsUpdate(settings) {
  activeSettings = settings;
  if (!settings.enabled || !isDomainAllowed(PAGE_HOSTNAME, settings.domains)) {
    clearHighlights();
    return;
  }

  regexCache.clear();
  clearHighlights();
  applyHighlights(settings);
  startObserver();
}

function runHighlighter() {
  loadSettingsForContent((settings) => {
    handleSettingsUpdate(settings);
  });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync" || !changes.settings) {
    return;
  }

  const updated = SharedSettings.mergeSettingsWithDefaults(
    changes.settings.newValue
  );
  handleSettingsUpdate(updated);
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", runHighlighter);
} else {
  runHighlighter();
}
