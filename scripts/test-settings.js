global.self = global;
require("../shared/vocabulary.js");
require("../shared/settings.js");

const assert = require("assert");

const { SharedSettings, SharedVocabulary } = global;

assert(SharedVocabulary, "SharedVocabulary must be defined.");
assert(Array.isArray(SharedVocabulary.listCategoryKeys()));

const normalizedWords = SharedSettings.normalizeWordList(["  A", "a", "B "]);
assert.deepStrictEqual(normalizedWords, ["a", "b"]);

const normalizedDomains = SharedSettings.normalizeDomainList([
  " EXAMPLE.com ",
  "example.com"
]);
assert.deepStrictEqual(normalizedDomains, ["example.com"]);

const merged = SharedSettings.mergeSettingsWithDefaults({
  categories: {
    sexual_content: { words: ["Sexo", "Pornô"] }
  }
});

assert(merged.categories.sexual_content.words.includes("sexo"));
assert(merged.categories.sexual_content.words.includes("pornô"));
assert(merged.categories.sexual_content.words.includes("sex"));

console.log("SharedSettings helpers validated.");
