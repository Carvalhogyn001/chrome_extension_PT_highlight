importScripts(
  "shared/vocabulary.js",
  "shared/settings.js",
  "shared/vocabularyTelemetry.js",
  "shared/vocabularyLoader.js"
);

function areSettingsEqual(a = {}, b = {}) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch (error) {
    return false;
  }
}

function seedSettings() {
  chrome.storage.sync.get("settings", (data) => {
    const normalized = SharedSettings.mergeSettingsWithDefaults(data.settings);
    if (!data.settings || !areSettingsEqual(data.settings, normalized)) {
      chrome.storage.sync.set({ settings: normalized });
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  seedSettings();
  SharedVocabularyLoader?.applyRemoteUpdates().catch(() => {});
});

chrome.runtime.onStartup.addListener(() => {
  SharedVocabularyLoader?.applyRemoteUpdates().catch(() => {});
});
