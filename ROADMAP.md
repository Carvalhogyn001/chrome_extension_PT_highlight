# Roadmap

## Configuration Layer
- [X] Harden storage lifecycle and defaults
  - [X] Add chrome.runtime.onInstalled handler to seed settings and run safe migrations before the popup reads from storage
  - [X] Introduce a "Reset to defaults" control, guarding destructive actions with confirmation
  - [X] Normalize and deduplicate the word lists before saving (lowercase/trims) to keep regex building predictable
- [X] Improve popup controls and validation
  - [X] Replace raw textareas with grouped controls per category (toggle, color picker, preview words)
  - [X] Validate domain inputs (domain.com, wildcards) and show inline validation messages before saving
  - [X] Surface the current domain state (enabled/disabled) and whether filters are blocking it

## Highlighting Engine
- [X] Refactor the highlight pipeline into a shared module
  - [X] Extract regex builder, walker abstraction, and highlight renderer so unit tests can cover them
  - [X] Cache compiled regex per category instead of rebuilding on every mutation cycle
  - [X] Normalize text nodes to remove diacritics (normalize("NFD") + remove \p{M}) for accented variants
- [X] Improve styling and DOM safety
  - [X] Inject a dedicated stylesheet for highlight classes (spread color and spacing via CSS variables)
  - [X] Annotate spans with data-category, aria-label, and hover tooltips to explain why a word was highlighted
  - [X] Skip highlighting inside SVG, iframe, canvas, and shadow DOM nodes
- [X] Optimize observer and update flow
  - [X] Debounce DOM mutations with requestAnimationFrame or setTimeout buckets and stop observer during bulk updates
  - [X] Listen to chrome.storage.onChanged so new words or domain filters take effect without manual reloads
  - [X] Guard against re-highlighting nodes that already contain highlight spans by tagging processed parents

## Vocabulary & Content Strategy
- [X] Build a managed vocabulary resource (see `VOCABULARY.md`)
  - [X] Define category metadata (name, severity, color, description) and support fallback defaults
  - [X] Store words as normalized arrays with optional tags like variant, context, synonym
  - [X] Design a loader to merge the shared vocabulary with user-provided entries before building regex
- [X] Add import/export/preset flows
  - [X] Provide JSON and plaintext import, with a preview and dedup stage before merging into settings
  - [X] Ship curated presets (e.g., sexual, profanity, harassment, self-harm, violence) that users can toggle per domain
  - [X] Allow saving favorite words or categories as quick toggles inside the popup

## Metrics, Quality & Developer Experience
- [ ] Improve observability and testing
  - [ ] Add optional log levels (info/debug/none) to keep release consoles clean
  - [ ] Extend test.html with sample layouts and telemetry to validate highlight behavior
  - [ ] Add unit tests (e.g., with Jest or a simple Node script) for the helpers that parse lists and build regex
- [ ] Adopt tooling and documentation best practices
  - [ ] Add Prettier/ESLint configs to keep formatting consistent across HTML/JS
  - [ ] Document architecture, data flow, and vocabulary schema in README or dedicated docs
  - [ ] Capture release notes or changelog entries each time a new word set or category ships

## Additional Feature Ideas
- [ ] Quick domain controls
  - [ ] Add a context-menu action to toggle keywords on the current page without opening the popup
  - [ ] Provide a keyboard shortcut (via commands in the manifest) to open the popup and focus the first field
- [ ] Usage insights
  - [ ] Surface highlight counts per category in the popup, optionally persisting recent stats in storage.local
  - [ ] Offer a "feedback" action that copies the page context and highlighted words for debugging or analytics
- [ ] Advanced detection helpers
  - [ ] Support rule-based matching (e.g., highlight when keyword appears near porn, sexo, nude)
  - [ ] Explore lightweight heuristics (keyword + surrounding context) before highlighting ambiguous words
