(() => {
  function normalizeWordList(words = []) {
    if (!Array.isArray(words)) {
      return [];
    }

    const seen = new Set();
    const normalized = [];

    for (const raw of words) {
      if (typeof raw !== "string") continue;
      const value = raw.trim().toLowerCase();
      if (!value || seen.has(value)) continue;

      seen.add(value);
      normalized.push(value);
    }

    return normalized;
  }

  function normalizeDomainList(domains = []) {
    if (!Array.isArray(domains)) {
      return [];
    }

    const seen = new Set();
    const normalized = [];

    for (const raw of domains) {
      if (typeof raw !== "string") continue;
      const value = raw.trim().toLowerCase();
      if (!value || seen.has(value)) continue;

      seen.add(value);
      normalized.push(value);
    }

    return normalized;
  }

  function combineWordsWithVariants(wordsSource, metadata = {}, fallbackWords = []) {
    const candidates = Array.isArray(wordsSource)
      ? wordsSource
      : fallbackWords || [];
    const normalizedBase = normalizeWordList(candidates);
    const variants = metadata.variants || {};
    const additions = [];

    normalizedBase.forEach((word) => {
      const normalizedWord = word.toLowerCase();
      const extras = variants[normalizedWord];
      if (Array.isArray(extras)) {
        additions.push(...extras);
      }
    });

    return [...normalizedBase, ...additions];
  }

  function mergeCategoryConfig(
    categorySettings = {},
    defaultConfig = {},
    metadata = {}
  ) {
    const wordsSource =
      categorySettings.words !== undefined
        ? categorySettings.words
        : defaultConfig.words;

    return {
      ...defaultConfig,
      ...categorySettings,
      words: normalizeWordList(
        combineWordsWithVariants(wordsSource, metadata, defaultConfig.words)
      )
    };
  }

  const vocabularySources =
    typeof SharedVocabulary !== "undefined" && SharedVocabulary.categories
      ? SharedVocabulary.categories
      : {
          sexual: {
            color: "#ffeb3b",
            words: ["sexo", "sexual", "pornografia", "porno"]
          },
          profanity: {
            color: "#ff8a80",
            words: ["caralho", "puta", "putaria", "buceta"]
          }
        };

  function buildDefaultCategories() {
    const categories = {};

    for (const [key, metadata] of Object.entries(vocabularySources)) {
      categories[key] = {
        enabled: true,
        color: metadata.color || "#dddddd",
        words: metadata.words || []
      };
    }

    return categories;
  }

  const DEFAULT_SETTINGS_BASE = {
    enabled: true,
    domains: [],
    categories: buildDefaultCategories()
  };

  function mergeSettingsWithDefaults(settings = {}) {
    const source = settings || {};
    const categoryKeys = new Set([
      ...Object.keys(DEFAULT_SETTINGS_BASE.categories),
      ...Object.keys(source.categories || {})
    ]);

    const categories = {};
    for (const key of categoryKeys) {
      const defaultCategory =
        DEFAULT_SETTINGS_BASE.categories[key] || {
          enabled: true,
          color: "#dddddd",
          words: []
        };

      const metadata = vocabularySources[key] || {};
      categories[key] = mergeCategoryConfig(
        source.categories?.[key],
        defaultCategory,
        metadata
      );
    }

    return {
      ...DEFAULT_SETTINGS_BASE,
      ...source,
      domains: normalizeDomainList(
        source.domains ?? DEFAULT_SETTINGS_BASE.domains
      ),
      categories
    };
  }

  const DEFAULT_SETTINGS = mergeSettingsWithDefaults(DEFAULT_SETTINGS_BASE);

  const SharedSettings = {
    DEFAULT_SETTINGS,
    mergeSettingsWithDefaults,
    normalizeWordList,
    normalizeDomainList,
    mergeCategoryConfig
  };

  if (typeof self !== "undefined") {
    self.SharedSettings = SharedSettings;
  }
})();
