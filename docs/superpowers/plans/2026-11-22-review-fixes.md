# Static Blog Review Fixes Implementation Plan

> **For agentic workers:** Execute inline in the current session with TDD. Do not use subagents. Do not commit, push, or deploy.

**Goal:** Fix the six verified UI/content-pipeline issues with minimal changes, then measure the two deferred performance questions without changing architecture.

**Architecture:** Keep the existing React Router/Vite/static-build design. Add focused DOM regression tests, route state for source-aware returns, build-time public-asset dimension lookup, bounded stagger delays, and accessible neutral tokens. Native React Router scroll restoration remains the return mechanism.

**Tech Stack:** React 18, TypeScript, React Router 7, Vite 5, Vitest, Testing Library, jsdom, Tailwind CSS, image-size.

## Global Constraints

- Preserve `src/content/posts/about-me.md`, `src/content/posts/.obsidian/`, all user images, and `SESSION_HANDOFF.md`.
- Rollback inputs live in `.kimi-backups/pre-review/`; never use `git reset --hard`, `git clean`, or whole-tree restore.
- Preserve Chinese IME handling, URL restoration, browser history, search highlighting, non-reordering dimmed results, menu animation, and existing image fallback behavior.
- No framework migration, visible-SSR hydration rewrite, or mechanical bundle splitting.
- No commit, push, deployment, or claim of real-iOS verification.

---

### Task 1: Test environment and rollback baseline

**Files:**
- Create: `tests/reactTestUtils.tsx`
- Modify: `package.json`, `package-lock.json`

**Interfaces:**
- Produces: DOM rendering with `render`, `fireEvent`, `waitFor`, `cleanup`; reusable media-query mock.

- [ ] Confirm `.kimi-backups/pre-review/HEAD.txt`, `user-changes.patch`, `untracked-manifest.txt`, and `status.txt` exist.
- [ ] Install `image-size` and DOM-test-only dependencies as development dependencies; no runtime UI dependency.
- [ ] Run `npm test`; expected: existing 31 tests remain green.

### Task 2: Mobile menu breakpoint cleanup

**Files:**
- Create: `tests/headerBreakpoint.test.tsx`
- Modify: `src/components/layout/Header.tsx`

**Interfaces:**
- Consumes: existing `menuOpen`, `closeTimer`, `triggerRef`, and close-button focus behavior.
- Produces: immediate menu cleanup on `(min-width: 768px)` entry without focusing the hidden trigger.

- [ ] Write a DOM test that opens the menu, emits mobile → desktop → mobile media changes, and asserts dialog removal, restored body overflow, preserved header visibility, and no focus on the hidden hamburger.
- [ ] Run `npx vitest run tests/headerBreakpoint.test.tsx`; expected before fix: FAIL because no breakpoint listener exists.
- [ ] Add a `matchMedia('(min-width: 768px)')` change listener. On desktop entry, clear the close timer, set both menu states false, and suppress trigger-focus restoration for that cleanup only.
- [ ] Re-run the focused test and all tests; expected: PASS with normal Esc close and focus restoration unchanged.

### Task 3: Combined filtering and reduced-motion delays

**Files:**
- Create: `tests/homeFiltering.test.tsx`, `tests/stagger.test.ts`, `src/lib/stagger.ts`
- Modify: `src/routes/HomePage.tsx`, `src/components/post/PostCard.tsx`, `src/components/post/ArchiveTimeline.tsx`, `src/styles/globals.css`

**Interfaces:**
- Produces: `staggerDelay(index: number, groupIndex?: number): string`, capped at 500 ms before `--content-delay`.
- Produces: one combined match set/count based on both active tag and keyword.

- [ ] Add tests for tag + keyword zero-hit, tag + keyword one-hit, and Esc deleting only `q` while retaining `tag`.
- [ ] Add a delay test for early, capped, and archive-group offsets; browser verification must separately emulate reduced motion.
- [ ] Run focused tests; expected before fix: combined-count and delay-cap tests FAIL, Esc control test PASS.
- [ ] Compute `visiblePosts`/`hits` from the same predicate, keep rendering every post with `isDimmed`, and drive empty state from the combined count.
- [ ] Use `staggerDelay` in both lists and add zero animation/transition delays under `prefers-reduced-motion`.
- [ ] Re-run focused and full tests; expected: PASS.

### Task 4: Source-aware article return

**Files:**
- Create: `tests/postNavigation.test.tsx`
- Modify: `src/components/post/PostLink.tsx`, `src/routes/PostPage.tsx`

**Interfaces:**
- Produces: `PostNavigationState { from: string }` stored only from internal article links.
- Consumes: existing React Router history index and `<ScrollRestoration />`.

- [ ] Add data-router tests for filtered home → article → return, archive → article → return, series → article → return, and direct article → home.
- [ ] Run the focused test; expected before fix: source cases FAIL because return is hard-coded to `/`.
- [ ] Store the current internal `pathname + search + hash` in `PostLink` state. On return, use `navigate(-1)` only when this state exists and history index is positive; otherwise navigate to the captured internal source, and use `/` when no source exists.
- [ ] Re-run tests; expected: PASS with `?q=` article highlighting input unchanged.

### Task 5: Build-time local image dimensions

**Files:**
- Create: `build/imageDimensions.ts`, `tests/imageDimensions.test.ts`
- Modify: `build/markdown.ts`, `package.json`, `package-lock.json`

**Interfaces:**
- Produces: `getLocalImageDimensions(src: string): { width: number; height: number } | null`.
- Consumes: images under `public/`, article-relative URLs such as `../post-assets/...`, and unchanged deployment `src` URLs.

- [ ] Test real WebP dimensions, remote-image passthrough, missing-file passthrough, root-relative assets, and traversal rejection.
- [ ] Run the focused test; expected before fix: FAIL because no dimensions are emitted.
- [ ] Resolve article-relative URLs against `/posts/<slug>`, map the resulting URL path into `public/`, reject paths outside it, read dimensions synchronously during build, and add only numeric `width`/`height` attributes.
- [ ] Re-run tests and inspect `loadPosts()` output; expected: all 14 existing local images receive their true dimensions without `src` changes.

### Task 6: Accessible neutral text

**Files:**
- Modify: `src/styles/globals.css`, `src/routes/HomePage.tsx`, `DESIGN.md`, `PRODUCT.md`

**Interfaces:**
- Produces: light muted text `#737373` on `#fafafa` (4.54:1) and dark muted text `#8a8a8a` on `#0a0a0a` (5.73:1), without opacity reductions on meaningful text.

- [ ] Replace the two muted tokens, retain foreground/muted hierarchy, and remove `/60` and `/70` opacity from the search placeholder and keyboard hint.
- [ ] Update design documentation to state that readable text meets 4.5:1; reduced opacity remains limited to decorative or intentionally dimmed non-hit content.
- [ ] Verify computed contrast in both themes in the browser; expected: normal readable text at least 4.5:1.

### Task 7: Verification and deferred performance evaluation

**Files:**
- Review only: `build/staticPages.ts`, `src/App.tsx`, production `dist/` output.

- [ ] Run `npm test` and `npm run build`; expected: all tests and TypeScript/build checks pass without bypassing CI data checks.
- [ ] Inspect production output for image attributes, subpath compatibility, route HTML, and bundle/request sizes.
- [ ] Use a temporary production server for desktop, 390 px mobile, dark/light, keyboard, reduced-motion, return, and image-layout checks; stop it afterward.
- [ ] Record cold-cache/slow-network evidence if available. Do not implement static hydration or prefetch changes without measurements.
- [ ] Review `git diff --check`, `git diff --stat`, targeted diffs, and `git status`; expected: only planned files plus the preserved user content and backup/plan artifacts.
