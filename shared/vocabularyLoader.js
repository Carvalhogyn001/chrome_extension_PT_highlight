(() => {
  const STORAGE_KEY = "vocabularyRemoteCache";
  const USER_FEEDS_KEY = "vocabularyFeedsList";
  const BUILT_IN_FEEDS = [
    {
      id: "community",
      url: chrome.runtime.getURL("vocabulary/feeds/community.json"),
      label: "Feed da comunidade",
      source: "built-in"
    }
  ];

  const remoteCache = {
    categories: {},
    lastFetched: null,
    feedCount: BUILT_IN_FEEDS.length,
    feedStatus: {},
    userFeeds: []
  };

  function loadCache() {
    return new Promise((resolve) => {
      chrome.storage.local.get(STORAGE_KEY, (data) => {
        const cache = data[STORAGE_KEY];
        if (cache) {
          remoteCache.categories = cache.categories || {};
          remoteCache.lastFetched = cache.lastFetched || null;
          remoteCache.feedCount = cache.feedCount || BUILT_IN_FEEDS.length;
          remoteCache.feedStatus = cache.feedStatus || {};
        }
        resolve();
      });
    });
  }

  function saveCache() {
    chrome.storage.local.set({
      [STORAGE_KEY]: {
        categories: remoteCache.categories,
        lastFetched: remoteCache.lastFetched,
        feedCount: remoteCache.feedCount,
        feedStatus: remoteCache.feedStatus
      }
    });
  }

  function loadUserFeeds() {
    return new Promise((resolve) => {
      chrome.storage.local.get(USER_FEEDS_KEY, (data) => {
        remoteCache.userFeeds = data[USER_FEEDS_KEY] || [];
        resolve(remoteCache.userFeeds);
      });
    });
  }

  function saveUserFeeds() {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [USER_FEEDS_KEY]: remoteCache.userFeeds }, resolve);
    });
  }

  async function fetchFeed(feed) {
    const response = await fetch(feed.url);
    if (!response.ok) {
      throw new Error(`Failed to load ${feed.url}`);
    }

    const payload = await response.json();
    return Array.isArray(payload.categories) ? payload.categories : [];
  }

  function mergeRemoteCategories(batches) {
    const merged = {};

    for (const items of batches) {
      for (const entry of items) {
        const key = entry.category;
        if (!key) continue;

        if (!merged[key]) {
          merged[key] = {
            words: [],
            color: entry.color || null
          };
        }

        merged[key].words = Array.from(
          new Set([
            ...merged[key].words,
            ...(Array.isArray(entry.words)
              ? entry.words.map((word) => word.toLowerCase())
              : [])
          ])
        );

        if (entry.color) {
          merged[key].color = entry.color;
        }
      }
    }

    return merged;
  }

  function mergeRemoteIntoSettings(remoteCategories) {
    return new Promise((resolve) => {
      chrome.storage.sync.get("settings", (data) => {
        const current = data.settings || SharedSettings.DEFAULT_SETTINGS;
        const categories = { ...current.categories };

        Object.entries(remoteCategories).forEach(([key, meta]) => {
          const existing = categories[key] || {};
          const baseColor =
            SharedSettings.DEFAULT_SETTINGS.categories[key]?.color ||
            meta.color ||
            existing.color ||
            "#dddddd";

          categories[key] = {
            ...existing,
            enabled: existing.enabled ?? true,
            color: existing.color || baseColor,
            words: SharedSettings.normalizeWordList([
              ...(existing.words || []),
              ...(meta.words || [])
            ])
          };
        });

        const normalized = SharedSettings.mergeSettingsWithDefaults({
          ...current,
          categories
        });

        if (
          !data.settings ||
          JSON.stringify(data.settings) !== JSON.stringify(normalized)
        ) {
          chrome.storage.sync.set({ settings: normalized }, () => resolve(normalized));
        } else {
          resolve(data.settings);
        }
      });
    });
  }

  function getAllFeeds() {
    return [
      ...BUILT_IN_FEEDS,
      ...remoteCache.userFeeds.map((feed) => ({ ...feed, source: "user" }))
    ];
  }

  function listFeeds() {
    return getAllFeeds().map((feed) => ({
      ...feed,
      status: remoteCache.feedStatus[feed.id] || null
    }));
  }

  async function registerFeed(url, label = "") {
    const trimmed = (url || "").trim();
    if (!trimmed) {
      throw new Error("URL inválido para o feed.");
    }

    await loadUserFeeds();
    const exists = remoteCache.userFeeds.find((feed) => feed.url === trimmed);
    if (exists) {
      return exists;
    }

    const id = `user-${Date.now()}`;
    const feed = {
      id,
      url: trimmed,
      label: label.trim() || trimmed,
      paused: false
    };
    remoteCache.userFeeds.push(feed);
    await saveUserFeeds();
    remoteCache.feedCount = getAllFeeds().length;
    saveCache();
    return feed;
  }

  async function updateFeedLabel(id, label = "") {
    await loadUserFeeds();
    const feed = remoteCache.userFeeds.find((item) => item.id === id);
    if (!feed) {
      throw new Error("Feed não encontrado.");
    }

    feed.label = label.trim() || feed.label;
    await saveUserFeeds();
    saveCache();
    return feed;
  }

  async function pauseFeed(id) {
    await loadUserFeeds();
    const feed = remoteCache.userFeeds.find((item) => item.id === id);
    if (!feed) {
      return;
    }
    feed.paused = true;
    await saveUserFeeds();
    saveCache();
    return feed;
  }

  async function resumeFeed(id) {
    await loadUserFeeds();
    const feed = remoteCache.userFeeds.find((item) => item.id === id);
    if (!feed) {
      return;
    }
    feed.paused = false;
    await saveUserFeeds();
    saveCache();
    return feed;
  }

  async function removeFeed(id) {
    await loadUserFeeds();
    const index = remoteCache.userFeeds.findIndex((item) => item.id === id);
    if (index === -1) {
      return false;
    }

    remoteCache.userFeeds.splice(index, 1);
    await saveUserFeeds();
    remoteCache.feedCount = getAllFeeds().length;
    saveCache();
    return true;
  }

  async function applyRemoteUpdates() {
    try {
      await Promise.all([loadCache(), loadUserFeeds()]);
      const feeds = getAllFeeds();
      remoteCache.feedCount = feeds.length;

    const fetchResults = await Promise.all(
      feeds.map(async (feed) => {
        if (feed.paused) {
          remoteCache.feedStatus[feed.id] = {
            lastFetched: Date.now(),
            error: "Feed pausado"
          };
          return { feed, data: [], success: false, paused: true };
        }

        try {
          const categories = await fetchFeed(feed);
          remoteCache.feedStatus[feed.id] = {
            lastFetched: Date.now(),
            error: null
          };
          return { feed, data: categories, success: true };
        } catch (error) {
          remoteCache.feedStatus[feed.id] = {
            lastFetched: Date.now(),
            error: error.message
          };
          return { feed, data: [], success: false };
        }
      })
    );

      const successful = fetchResults
        .filter((entry) => entry.success)
        .map((entry) => entry.data);

      const merged = mergeRemoteCategories(successful);
      remoteCache.categories = merged;
      remoteCache.lastFetched = Date.now();
      saveCache();
      SharedVocabularyTelemetry?.recordRemoteFetch(true);
      const updated = await mergeRemoteIntoSettings(merged);
      return updated;
    } catch (error) {
      console.warn("[SharedVocabularyLoader] remote update failed", error);
      SharedVocabularyTelemetry?.recordRemoteFetch(false);
      throw error;
    }
  }

  function getRemoteStatus() {
    return { ...remoteCache, feedCount: getAllFeeds().length };
  }

  function getRemoteCategories() {
    return { ...remoteCache.categories };
  }

  function getFeedStatuses() {
    return { ...remoteCache.feedStatus };
  }

  const SharedVocabularyLoader = {
    feeds: BUILT_IN_FEEDS,
    applyRemoteUpdates,
    listFeeds,
    registerFeed,
    pauseFeed,
    resumeFeed,
    updateFeedLabel,
    removeFeed,
    getRemoteStatus,
    getRemoteCategories,
    getFeedStatuses
  };

  (async () => {
    await Promise.all([loadCache(), loadUserFeeds()]);
  })();

  if (typeof self !== "undefined") {
    self.SharedVocabularyLoader = SharedVocabularyLoader;
  }
})();
