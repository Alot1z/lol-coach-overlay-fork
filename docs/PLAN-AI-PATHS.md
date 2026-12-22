# Plan: Three new AI paths (Local, Session, Freebuff tool server)

## Current AI call flow (main.js)

### State + config
- `main.js:35-41` — `anthropicApiKey`, `geminiApiKey`, `aiProvider`, `pickProvider(cfg)`. Default provider is `gemini`. If only a Claude key exists and no Gemini key, it picks `anthropic`.
- `main.js:76` — `hasActiveAiKey()` reads `config.json` via `loadConfig()` and checks the active provider's key.
- `main.js:74-75` — `lastAICallTime` gates the in-game coaching call.

### Provider calls (main.js, functions)
- `main.js:callAnthropic(...)` — POST `https://api.anthropic.com/v1/messages` with `x-api-key`, model `claude-haiku-5-5`, `thinking: { type: 'disabled' }`, 15s timeout. Returns trimmed text or rejects with plain errors.
- `main.js:callAnthropicWithSearch(...)` — same endpoint, enables `web_search_20250305` tool, 25s timeout, concatenates text blocks.
- `main.js:callGemini(...)` — POST `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent` with `x-goog-api-key`, `maxOutputTokens: maxTokens + 256`. Filters out `thought` parts. 15s timeout.
- `main.js:callGeminiWithSearch(...)` — same Gemini endpoint, `tools: [{ google_search: {} }]`, 25s timeout.
- `main.js:callAI({ systemText, userText, maxTokens })` — router. Picks `gemini` or `anthropic`.

### Where callAI is used
- `main.js:ai-coaching(...)` — in-game coaching (death trigger + periodic 45s/learning 60s). Uses `callAI` and `trimToSentence`.
- `main.js:ai-game-start(...)` — match-start plan, returns JSON `{advice, targetCS}`. Uses `callAI`, parses JSON, falls back to regex for `targetCS`.
- `main.js:ai-matchup-brief(...)` — web-search-grounded matchup brief at game start, uses `callGeminiWithSearch` or `callAnthropicWithSearch`.
- `main.js:ai-postgame(...)` — post-game analysis. Uses `callAI` with a long system prompt.
- `main.js:ai-champ-select(...)` — champ-select picks. Uses `callAI`.
- `main.js:ai-trends-recommend(...)` / `ai-trends-swap(...)` — battle-log AI recommended picks. Uses `callAI` with `langRule('json', ...)` and `parseChampionFitReply`.
- `main.js:ensureIntel(...)` / `ipcMain.handle('get-champ-intel', ...)` — champion playbooks/scouting cards. Uses `callAIWithSearch`.

### Key storage
- `main.js:decryptSecrets/encryptSecrets` — SECRET_KEYS = `apiKey`, `geminiApiKey`, `riotApiKey`. Encrypted with Electron `safeStorage` (DPAPI, `enc:` prefix).
- `main.js:save-api-key-from-setup(...)` — saves key, tests it with a tiny real call, restores original on failure.
- `main.js:set-ai-provider(...)` — switches active provider, only accepts `anthropic` or `gemini` today.
- `main.js:loadConfig/saveConfig` — reads/writes `config.json` in `userData`.

### UI setup
- `ai-setup-preload.js` — exposes `getStatus`, `saveKey`, `setProvider`, `getRiotStatus`, `saveRiotKey`.
- `src/ai-setup.html/js` — two tabs: Gemini and Anthropic. Key input, Save, Use this provider, Riot section.

### TTS / say path
- `src/renderer.js:speak(...)` — uses `window.speechSynthesis`, picks voice by coach language, `sanitizeForTTS`, `window.VoiceLines.sayAs` for English name fixes, `VoiceLines.line(...)` for translated fixed lines. Mute, urgent/backlog logic.
- No "say" IPC from main to renderer today; speech is driven from the renderer by UI code calling `speak(...)`.

## New AI paths — what changes per file

### New provider constants + config fields
- Add `LOCAL_MODEL_BASE_URL`, `SESSION_BASE_URL`, `SESSION_LOCAL_TOKEN` to config schema in `loadConfig()/saveConfig()` and `initAI()`.
- New provider values: `local`, `session`. Existing values `gemini`, `anthropic` stay.
- New secret field for the session token only; Local stores no key.

### `main.js`
- Add `localBaseUrl`, `sessionBaseUrl`, `sessionToken`, `localModel`, `sessionModel` state loaded from config.
- Add `callLocal(...)` and `callSession(...)` — OpenAI-style POST to the user's PC endpoints, `https` with `rejectUnauthorized: false` only if the user sets a plain HTTP base URL, otherwise default HTTPS behavior. Today the endpoints are HTTP on `127.0.0.1`, so use `http` module, not `https`, for those two providers.
- Add `callAI({ systemText, userText, maxTokens, provider? })` — when `provider` is omitted, use active provider. When called from tests or a one-off with a chosen provider, allow override.
- Add `callAIWithSearch` routing for local/session when search tools are available on those endpoints (deferred; for now only the routing exists).
- Add `ipcMain.handle('save-local-model', ...)` and `ipcMain.handle('save-session-model', ...)` with a Test button action that POSTs a tiny echo prompt and returns the decoded text or a plain error.
- Add `ipcMain.handle('test-local-model', ...)` / `ipcMain.handle('test-session-model', ...)` used by the setup UI.
- Update `pickProvider` to accept `local` and `session`.
- Update `hasActiveAiKey()` to treat `local` as always-has-key (no key needed) and `session` as has-key-when-token-set.
- Update `save-api-key-from-setup` to accept `local` (no key, just base URL + model) and `session` (token stored encrypted like the other keys).
- Update `set-ai-provider` to accept the new providers.
- Add `ipcMain.handle('say-text', ...)` that calls the existing `speak` logic on the overlay bar. Since `speak` lives in the renderer, expose an IPC `say-text` from preload -> main, and a main handler that forwards to the bar window's `webContents.send('say-text', text)`. The bar renderer calls `speak(...)` on that event.

### `preload.js` + `ai-setup-preload.js`
- Expose new IPC: `saveLocalModel`, `saveSessionModel`, `testLocalModel`, `testSessionModel`, `setAiProvider` (already exists, widen accepted values), `sayText`, `getAiStatus` already exists but needs new fields.

### `src/ai-setup.html` + `src/ai-setup.js`
- Provider selector gets two new tabs: Local and Session. Or a "More" dropdown. Prefer tabs to mirror today's Gemini/Anthropic tabs.
- Local tab: base URL input, model name input, Test button, Save.
- Session tab: base URL input (default `http://127.0.0.1:8790/v1`), optional local token input, Test button, Save.
- Save path writes to config. Test path calls the new test IPC and shows plain errors: not running, model missing, timeout, refused, empty response.

### `src/renderer.js`
- Wire `window.lolCoach.sayText(text)` -> IPC `sayText`.
- On `say-text` event from main, call `speak(text, false, { ai: true })` (or non-ai if the caller says so). Cap text at 300 chars before sending.

### `docs/CONTRACT-SESSION.md` (new)
- JSON shapes for `POST /v1/chat/completions` request and response, plus error shapes for the Session provider client.

### `mcp/` + MCP server (new)
- Small local MCP server in this repo that Freebuff connects to over HTTP on `127.0.0.1` only. JSON-RPC MCP endpoint plus optional stdio mode.
- Tools: `get_live_state`, `get_timers`, `get_jungler`, `get_post_game`, `get_bif`, `say`. All read-only except `say`.
- `say` calls the overlay's TTS via the overlay's own saved voice/language settings; it does not shell out, does not take paths, does not render HTML. It shows the text on the overlay bar and speaks it.
- The overlay never calls Freebuff. Freebuff calls these tools inside a chat and uses `say` to speak.

## Tests

- Mock HTTP server for Local and Session.
  - Happy path: returns a text reply.
  - Error paths: connection refused, model not found, timeout, empty/malformed response.
- MCP tools tested with mock live data:
  - `get_live_state`, `get_timers`, `get_jungler`, `get_post_game`, `get_bif`, `say`.
  - `say` tested by mocking the overlay voice `speak` function.
- Run the repo's test command and report exact pass/fail/skip counts. Do not break existing tests.

## Risks
- Ollama is installed on this PC but not running right now; the Local provider must handle that gracefully and never assume it is up.
- Session provider depends on a separate app (`buffy-on-steroids`) that is not built here.
- TTS is renderer-only today; the new `say` tool needs an IPC path to the bar renderer.
- Adding new providers must not weaken the encrypted-key storage or leak keys.
- MCP server must stay on `127.0.0.1` only.

## Rollback
- Revert the new provider fields and the new `callLocal`/`callSession` paths; existing Gemini/Claude paths stay untouched.
- Config migration: old `config.json` files without the new fields still load; `loadConfig()` already returns `{}` on missing keys.
