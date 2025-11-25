(() => {
  const STORAGE_KEY = "vocabularyTelemetry";

  const DEFAULT_STATS = {
    presetUsage: {},
    remoteFetches: 0,
    lastRemoteFetch: null
  };

  function loadStats(callback) {
    chrome.storage.local.get(STORAGE_KEY, (data) => {
      const stats = data[STORAGE_KEY] || { ...DEFAULT_STATS };
      callback(stats);
    });
  }

  function saveStats(stats) {
    chrome.storage.local.set({ [STORAGE_KEY]: stats });
  }

  const SharedVocabularyTelemetry = {
    recordPresetUsage(category) {
      if (!category) return;
      loadStats((stats) => {
        stats.presetUsage[category] = (stats.presetUsage[category] || 0) + 1;
        saveStats(stats);
      });
    },
    recordRemoteFetch(success) {
      loadStats((stats) => {
        stats.remoteFetches = (stats.remoteFetches || 0) + 1;
        if (success) {
          stats.lastRemoteFetch = Date.now();
        }
        saveStats(stats);
      });
    },
    getStats(callback) {
      loadStats(callback);
    }
  };

  if (typeof self !== "undefined") {
    self.SharedVocabularyTelemetry = SharedVocabularyTelemetry;
  }
})();
