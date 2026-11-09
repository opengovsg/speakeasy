# State machines

Audit of the machines that actually move in this app: the Zustand screen, the generate mutation, the improved-document annotations, and the server request pipeline (geo, rate limits, guardrail). Line numbers refer to the tree this was written against.

A transition is listed as **reachable** only when a current caller can take it, including by keyboard, a second request, or an in-flight response landing after the screen that started it has changed.

## 1. Screen (`viewStep`)

Explicit union in `src/stores/appStore.ts`: `"default" | "analyzed" | "improved"`. `HomeView` renders exactly one of `DefaultView`, `AnalyzedView`, `ImprovedView`.

Other fields are not a union. They are supposed to line up with `viewStep` by convention:

| Field | `default` | `analyzed` | `improved` |
| --- | --- | --- | --- |
| `text` | draft HTML | draft HTML, non-empty | ignored by the screen (snapshot is `originalText`) |
| `metrics`, `detectedAcronyms`, `detectedLongSentences` | unused, may be stale | describe `text` | "before" column, describe `originalText` |
| `originalText` | `""` | `""` | HTML that was improved |
| `improvedVersion`, `improvedMetrics` | empty / `null` | empty / `null` | rewrite of `originalText` |
| `changesMade`, `replacements` | `[]` | `[]` | describe that rewrite |

`setViewStep` writes `viewStep` and nothing else (`appStore.ts`). Production callers only pass `"analyzed"` (`DefaultView`) and `"default"` (`AnalyzedView` back). `"improved"` is entered only inside `setImprovedFromAPIResponse`.

### Transitions

| From | Event | To | Guard | What else is written |
| --- | --- | --- | --- | --- |
| `default` | Analyse | `analyzed` | button hidden when word count is 0 | `analyseText()` then `setViewStep("analyzed")` |
| `analyzed` | Edit text (back) | `default` | button `disabled` while `isPending` | `viewStep` only. Text and metrics kept |
| `analyzed` | Generate success | `improved` | `data.improvedText` truthy | see §2 |
| `analyzed` | Generate success, empty `improvedText` | `analyzed` | `!data.improvedText` returns before `set` | mutation still resolves success |
| `improved` | Confirm start new | `default` | modal confirm | `resetAll()` clears every field |
| any | `setViewStep(step)` | `step` | none | nothing else |

`resetAnalysis` clears metrics and detections only. Nothing calls it.

### Invariants the UI assumes

1. `analyzed` implies `metrics !== null` and the draft still has text. Generate is disabled when `!metrics` (`AnalyzedView.tsx`).
2. `improved` implies `improvedVersion` is the rewrite of `originalText`, and `metrics` describe `originalText`.
3. `changesMade` / `replacements` describe `improvedVersion`.

### Reachable breaks

**`analyzed` with `metrics === null`.** The analysis editor stays `editable: true` (`AnalysisTextViewer.tsx`, `AnalysisEditor`). `setText` of content that sanitizes to empty clears `metrics` and does not change `viewStep`:

```140:148:src/stores/appStore.ts
  setText: (newText) => {
    const hasContent =
      sanitizeHtml(newText, { allowedAttributes: {}, allowedTags: [] }).trim().length > 0;

    if (hasContent) {
      set({ text: newText });
    } else {
      set({ detectedAcronyms: [], detectedLongSentences: [], metrics: null, text: newText });
    }
  },
```

Deleting the draft on the analysis screen leaves that screen up, with "No data" in the details modal and Generate disabled. Back still works.

**`analyzed` can show metrics for the previous draft for one paint.** `setText` updates `text` immediately. `AnalyzedView` re-runs `analyseText()` in an effect after that paint (`AnalyzedView.tsx`). The grade on screen is briefly the previous document's.

**`improved` can show a rewrite of a different document than `originalText`.** Covered in §2. This is the highest-impact screen bug.

**`improved` after the user edits the rewrite.** `updateImprovedContent` replaces `improvedVersion` and `improvedMetrics` only. `originalText`, `changesMade`, and `replacements` stay on the model output (`appStore.ts`). The before/after card and the highlight tooltips then describe a document the editor no longer contains. Clearing the improved editor leaves `viewStep === "improved"` with an empty document and the old change list.

**Empty model text does not move and does not fail.** `if (!data.improvedText) return` leaves the user on `analyzed` after a successful mutation. No toast, because `onError` does not run. Whitespace or `<p></p>` is truthy, so those do move to `improved`.

## 2. Generate mutation

Local UI state in `AnalyzedView`: TanStack `useMutation`, `retry: false` (`main.tsx`). `isPending` is the only in-flight flag. The overlay is a cover, not a lock: `LoadingOverlay` is `fixed inset-0` and has no focus trap, and `AnalysisEditor` is never passed `editable={false}`.

```53:67:src/views/AnalyzedView.tsx
  const generateImprovedVersion = () => {
    if (!text || !metrics) {
      return;
    }

    generateMutation.mutate(
      { htmlText: text },
      {
        onSuccess: (data) => {
          setImprovedFromAPIResponse(data);
        },
      }
    );
  };
```

`mutate`'s `onSuccess` runs only when that observer still has listeners (`node_modules/@tanstack/query-core/src/mutationObserver.ts`, `#notify`). Unmounting `AnalyzedView` removes the listener. The fetch started in `generateImprovedText` has no `AbortSignal`.

A second `mutate` on the same observer detaches the observer from the previous `Mutation` without cancelling it. The late response then has nobody to call. One mounted screen cannot start that second call: both Generate buttons share one `isPending`, and the overlay eats pointer events. A second call is reachable by leaving the screen and coming back (§2, navigation row).

### Transitions

| From | Event | To | Store write |
| --- | --- | --- | --- |
| idle | Generate, `text` and `metrics` present | pending | none yet. Request body is the `htmlText` argument |
| pending | HTTP or parse error | error | none. Toast via `handleApiError`. Button works again |
| pending | 2xx, `improvedText` non-empty, observer still mounted | success | `setImprovedFromAPIResponse` reads **`get().text` at resolution time**, not the submitted `htmlText`, and sets `viewStep: "improved"` |
| pending | 2xx, `improvedText` empty | success | none (`return` before `set`) |
| pending | `HomeView` unmounts (route change) | detached | `onSuccess` / `onError` of this `mutate` do not run. Request keeps running |
| detached, user back on analysis | Generate again | second pending | first response is ignored. Second response commits |

### Reachable breaks

**Committed pair is not the submitted pair.** `setImprovedFromAPIResponse` does `const { text } = get()` and stores that as `originalText` (`appStore.ts`). The improved HTML is the response for the `htmlText` captured at click time. Anything that changes `text` while the request is open breaks invariant 2.

That write is reachable while pending:

- Pointer input is covered. Keyboard input is not. Generate takes focus; Shift+Tab on the desktop analysis screen lands in the toolbar and the contenteditable, which is still `editable: true`. Each edit calls `setText`. The effect also recomputes `metrics` for the new draft.
- On the mobile analysis screen the footer (`Privacy Statement`, `Terms of Use`) sits after Generate in tab order and is not disabled. Enter navigates to `/terms-of-use` or `/privacy-policy`, which unmounts `HomeView`.

So a completion that still has a listener stores the edited draft as "before" and the model's rewrite of the pre-edit draft as "after". `metrics` follow the edited draft. `improvedMetrics` follow the response.

**Navigation drops the result and leaves the bill.** Mobile footer, or any in-app `Link` / URL change, unmounts the observer. TanStack does not call `onSuccess`. `viewStep` stays `"analyzed"`. The server still finishes `runWithGuardrail` (main model and guardrail). Returning and pressing Generate starts a second pair of model calls while the first is in flight. The first response cannot overwrite the store, because its observer is gone. The waste and the duplicate in-flight work are real; a stale overwrite from the older request is not, for a single tab.

**Progress hits 100% while still pending.** The overlay eases to 100% over 15s and then sits there (`LoadingOverlay.tsx`). `isPending` can outlive that. Cosmetic.

## 3. Copy, tabs, modals

All local to `ImprovedView`. None of them write the store except start-new's confirm (`resetAll`).

| Machine | States | Transitions |
| --- | --- | --- |
| Clipboard chip | `copiedImproved` false / true | successful copy → true; `useTimeout` 2000ms → false; thrown clipboard error → toast, flag stays false |
| Mobile text tab | `"improved"` (initial) / `"original"` | tab buttons only |
| Methodology, results, start-new | closed, or open after `hasEverOpened*` | open sets the latch so the lazy modal can play its close animation. Flags are independent; the overlay of one modal blocks the other triggers |

Start-new confirm closes the modal and `resetAll()` in one handler. Escape and backdrop set the modal closed and leave the store on `improved`.

No invalid store state here. The chip can still say "Copied!" if a second copy fails inside the 2s window, because the error path does not clear the flag. Minor.

## 4. Server: `POST /api/generate-improved`

One request, no server-side retry. Order in `api/server.ts`:

`origin` → CORS → `enforceSingaporeGeo` → JSON content-type → six rate limiters → declared body size → handler.

Handler: read body → size → JSON → Zod (`htmlText` length) → `runAnalysis(htmlText)` **without** a DOM parser → security preflight → `runWithGuardrail`.

### 4.1 Geo

| Header `x-vercel-ip-country` | Result                                       |
| ---------------------------- | -------------------------------------------- |
| `SG`                         | continue                                     |
| any other non-empty value    | 403 JSON, troubleshoot path header set       |
| missing or blank             | **continue** (`isSingaporeOrUnknownCountry`) |

Missing country is an explicit fail-open for local dev (`vercelGeo.ts`). It is not an accident in the branch, and it is reachable wherever the header is absent.

### 4.2 Rate-limit counters

Six fixed windows, Redis `INCR` + `PEXPIRE` (`@hono-rate-limiter/redis`). `resetExpiryOnChange` defaults to false, so a hit does not slide the window. `INCR` is atomic: two concurrent requests cannot both read the same count and both pass. The in-memory store's documented lost-update does not apply; this app uses the Redis store.

Per-IP runs before global inside a tier so a per-IP rejection does not `INCR` the global key. The middleware returns before `next()` when `totalHits > limit` (`hono-rate-limiter` `dist/index.js`).

| Window   | Per IP | Global |
| -------- | ------ | ------ |
| 1 minute | 10     | 30     |
| 1 hour   | 100    | 500    |
| 1 day    | 200    | 1000   |

`skipFailedRequests` is left at the default `false`. A response the handler produces (400, 413, 500) still counts on every limiter that already incremented.

**Cross-tier charge (reachable).** Daily and hourly limiters run, increment, and call `next()` before the minute limiter. A request the minute limiter rejects with 429 has already incremented per-IP day, global day, per-IP hour, and global hour. Those outer middlewares do not decrement, because the inner middleware returns a response instead of throwing, and `skipFailedRequests` is off.

A client that keeps posting after the 10/minute cap still walks the daily counter to 200. They get about 10 generations and 190 extra daily increments, and the same 200 hit the **global** daily counter. The in-file comment above the limiters shows the intended invariant ("a rejected attempt must not inflate the global counter") and applies it only inside one tier.

The client does not auto-retry (`retry: false`). This still happens on manual retries, a second tab, or any loop. It does not require a spoofed IP: `getClientIpFromHeaders` prefers `x-real-ip`, then the last `x-forwarded-for` hop.

### 4.3 Security preflight

Runs on the parsed body, before any model call. First match wins:

| Check             | Input                     | Failure |
| ----------------- | ------------------------- | ------- |
| blocklist phrases | entity-decoded plain text | 400     |
| injection markers | raw `htmlText`            | 400     |
| PromptShield      | entity-decoded plain text | 400     |

These returns are `HttpError`, after the rate-limit increments. They do not start the models.

### 4.4 Guardrail alongside the main model

`runWithGuardrail` (`guardrailRunner.ts`):

| Step | Behaviour |
| --- | --- |
| Start | `AbortController` for the main call only. Guardrail has no signal |
| Guardrail rejects | `.catch` → `{ safe: true }`, and it does **not** abort. Fail-open, written in the comment |
| Guardrail `{ safe: false }` while main call is open | `controller.abort()` |
| Main call throws `error.name === "AbortError"` | `GuardrailBlockedError` → HTTP 400, body not returned |
| Main call returns, then guardrail `{ safe: false }` | same 400, result dropped |
| Main call returns, guardrail `{ safe: true }` or fail-open | 200 with model JSON |
| Main call throws anything else | rethrown → HTTP 500. Guardrail promise is left running |

Abort is only signalled from this controller, so an `AbortError` here really is the unsafe branch, not a client disconnect. The client disconnect does not abort the model call.

There is no path that returns the improved JSON after a `{ safe: false }` result. The fail-open path does return it when the classifier itself errors. That matches the comment; it is not an accidental fall-through.

### 4.5 Two analysers

The analysis screen runs `runAnalysis(text, document)` (DOM walk, `SANITIZE_HTML_ANALYSIS_OPTIONS`). The route runs `runAnalysis(htmlText)` with no parser, which uses the regex/sanitize fallback in `extractPlainTextFromHTML`. Jargon, acronyms, and long-sentence **counts** in the prompt are whatever the regex path produced. Highlights on screen are whatever the DOM path produced. Same function, different branch, same request. Reachable on every generate from the browser.

`achievedGradeLevel` is computed on the client with a third stripper, `extractPlainText` (tags removed, entities not decoded), and then dropped. `setImprovedFromAPIResponse` never reads it. The grade on the improved screen is `calculateReadability(improvedHTML, document)`.

## 5. Error toast classifier

`handleApiError` maps `status === undefined` to "Failed to connect". `improveResponseSchema.parse` throws a `ZodError` with no `status` when a 200 body is not the expected object (`useGenerateImproved.ts`). The user is told to check their network. The store stays on `analyzed`, which is the right screen, with the wrong reason.

HTTP mapping that does match the route: 429 warning, 413 size, 400 server message, `GeoAccessApiError` (403 plus troubleshoot header) with a button that assigns `troubleshootPath`.

## Issues

Grouped by the change that would fix them. Impact is user-visible wrong document, then quota, then wrong labels.

### 1. Bind generation to the submitted draft

**Impact: high.** The improved screen can show a "before" that was never sent and an "after" that rewrites a draft the user already replaced.

**Evidence:** `onSuccess` ignores the mutation variables and `setImprovedFromAPIResponse` snapshots `get().text` (`AnalyzedView.tsx`, `appStore.ts`). The editor stays editable under the overlay; Shift+Tab reaches it. The same completion also stores `metrics` from the post-edit `analyseText` effect.

**Fix together:**

- Pass the submitted `htmlText` into the store write, and keep that string as `originalText`.
- While `isPending`, set the analysis editor `editable` to false and make the rest of the page `inert` (or move focus into a dialog overlay) so the draft cannot change and footer links cannot navigate.
- Ignore a success whose submitted text is no longer the draft, or whose request id is not current.

### 2. Cancel a generate that the screen has left

**Impact: high (cost and a stuck "nothing happened"), same lifecycle as issue 1.**

**Evidence:** client `fetch` has no `AbortSignal`. `mutationObserver` runs `mutate`'s callbacks only if `hasListeners()`. Mobile footer links are still in tab order after Generate, so Enter opens terms or privacy and drops the callback. The function keeps both model calls. A later Generate on the same analysis starts another pair beside the orphaned one. The orphaned response does not write the store.

**Fix together with issue 1:** abort the fetch in the mutation's unmount path (or `AbortSignal` tied to a request id checked before `set`). Do not leave `runWithGuardrail` running for a client that has gone.

### 3. Stop charging longer rate-limit windows for minute-window rejections

**Impact: high for the shared daily cap.** One sender past 10 requests/minute increments the per-IP and global daily counters on every rejected post, up to the 200/day per-IP ceiling, after only ~10 served generations.

**Evidence:** limiter order in `api/server.ts` (day, hour, minute; per-IP then global inside each). `hono-rate-limiter` increments, then returns the 429 handler without `next()` when over limit. Outer limiters use the default `skipFailedRequests: false` and only `DECR` on throw or on that flag. A short-circuit from an inner limiter does neither.

**Fix:** when a later limiter rejects, decrement the keys the earlier limiters already incremented; or decide all six windows before incrementing any of them. Keep per-IP-before-global inside a tier so a per-IP 429 still does not touch the global key.

### 4. Make the screen fields one assignment

**Impact: medium.** Empty analysis screen; improved screen whose change list and highlights disagree with the text; Generate that succeeds and changes nothing.

**Evidence:**

- Empty `setText` clears `metrics` and leaves `viewStep` (`appStore.ts`). Reachable by deleting the draft on the analysis screen.
- `updateImprovedContent` writes `improvedVersion` and `improvedMetrics` only. Reachable by typing in `ImprovedVersionViewer`.
- `changesMade` is `z.array(z.enum(...))` with no uniqueness check, and the results list keys on the enum value (`ImprovedView.tsx`). Duplicate codes are a legal 200 body.
- `!data.improvedText` returns without `set` and without an error (`appStore.ts`).

**Fix:** one store transition per user action. Leaving the draft empty on `analyzed` should return to `default` (or block the edit). Editing the rewrite should clear `replacements` and stop presenting `changesMade` as a description of the current HTML. Reject duplicate `changesMade` in the response schema. Treat an empty `improvedText` as a mutation error, same as a 400.

### 5. Analyse once, with one extractor

**Impact: medium.** The prompt's jargon, acronym, and long-sentence lines are not the highlights the user just saw, on every browser generate.

**Evidence:** `AnalyzedView` calls `runAnalysis(text, document)`. `buildFullRequestFromHtmlText` calls `runAnalysis(htmlText)` (`api/server.ts`). `extractPlainTextFromHTML` takes the DOM branch only when a parser is passed, and the regex branch otherwise (`textAnalysis.ts`).

**Fix:** call the same branch in both places (the regex path already runs in Node and in the browser). Delete the unused client `achievedGradeLevel` computation, or show that number and stop also showing a DOM-derived grade for the same HTML.

### 6. Classify non-HTTP failures as response failures

**Impact: medium for the toast, low for the screen** (the screen correctly stays on analysis).

**Evidence:** `handleApiError` treats `status === undefined` as a network failure (`apiErrors.ts`). `improveResponseSchema.parse` throws `ZodError` on a 200 that is not the object schema (`useGenerateImproved.ts`).

**Fix:** map `ZodError` to a "we couldn't read the result, try again" toast. Leave status-less `TypeError` from `fetch` on the network message.
