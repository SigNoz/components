# Contributing to Signoz Components

Start here, then follow the doc for what you're doing.

| Doc | Read it for |
| --- | --- |
| [COMPONENT_GUIDELINES.md](./COMPONENT_GUIDELINES.md) | The standard every component is held to: layout, CSS, props, docs, stories, tests |
| [BUILD.md](./BUILD.md) | *Why* the packaging, build and CSS work this way. Read before changing `vite.config.ts` or the styling approach |
| [`.github/pull_request_template.md`](./.github/pull_request_template.md) | The per-PR checklist (it ships in every PR body) |
| [COMPONENT_AUDIT_RUBRIC.md](./COMPONENT_AUDIT_RUBRIC.md) | Scoring an existing component in an audit |
| [VISUAL_TESTING.md](./VISUAL_TESTING.md) | Chromatic and the `run-visual-testing` label |
| [RELEASE.md](./RELEASE.md) | How a version ships, and how to cut a hotfix |

## Getting started

```sh
git clone git@github.com:SigNoz/components.git
pnpm install
pnpm dev       # Storybook on http://localhost:6006
```

`storybook dev` imports `@signozhq/ui` from `packages/ui/src` (alias in `apps/docs/vite.config.ts`),
so component edits hot-reload and a fresh clone needs no build first. `storybook build` (what
Chromatic uploads) and the story tests import the built `dist`, which the `vite build --watch` in
`pnpm dev` keeps fresh.

## Useful commands

| Command | What | Notes |
| --- | --- | --- |
| `pnpm build` | Build every package + the Storybook site | `packages/ui` runs `vite build && publint` |
| `pnpm dev` | Storybook (`apps/docs`) + `vite build --watch` on `packages/ui` | Both are persistent turbo tasks |
| `pnpm lint` / `pnpm lint:fix` | Lint `apps` + `packages` with `oxlint` | Runs in CI. Config `.oxlintrc.json`. Every rule is an error, an unused disable comment too; silence one only with a `-- reason` |
| `pnpm fmt:fix` / `pnpm fmt` | Format with `oxfmt` / check formatting | `.oxfmtrc.json`: tabs, width 100, single quotes, trailing commas. **Skips styles, markdown and YAML** (`ignorePatterns`), your editor formats those |
| `pnpm run type-check` | `tsgo --noEmit` over the whole repo | Runs in CI and in `lint-staged` |
| `pnpm -F @signozhq/ui test:run` | Component tests in Chromium, guardrail and type tests in Node (vitest) | Hides React's "not wrapped in act(...)" warnings and prints how many it hid. `SHOW_ACT_WARNINGS=1` shows them |
| `cd apps/docs && pnpm test-storybook` | Story render + interaction tests in real Chromium | This is what CI runs |
| `pnpm -F @signozhq/ui tokens` | Regenerate the CSS token JSDoc tables in component `index.ts` files | Run after touching any `--{component}-*` variable |
| `pnpm -F @signozhq/ui tokens:check` | Fail if the token tables are stale | Same check as `lint-staged` and CI |
| `pnpm clean` | Remove every `node_modules` and `dist` | |

CI runs both test suites on React 18.2.0 and on React 19. The repo installs React 19. To reproduce a
React 18 failure, add `"react": "18.2.0"` and `"react-dom": "18.2.0"` to `pnpm.overrides` in the root
`package.json`, run `pnpm install` and `pnpm test`, and do not commit that change.

### CSS Modules keyframe edge case

CSS Modules hashes `@keyframes` names locally (e.g., `spin` becomes `spin_abc123`). However, keyframe names inside `var()` fallbacks are treated as raw strings and not hashed:

```scss
/* BROKEN: "spin" in fallback won't match hashed @keyframes spin */
.spinner {
  animation: var(--custom-animation, spin 1s linear infinite);
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
```

**Fix**: Define the keyframe name as an internal CSS variable first, then reference it in the fallback:

```scss
/* WORKS: CSS Modules hashes the variable assignment correctly */
.spinner {
  --component-internal-animation-name: spin;
  animation: var(--custom-animation, var(--component-internal-animation-name) 1s linear infinite);
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
```

This pattern ensures the keyframe reference is properly hashed while still allowing customization via the public CSS variable. Use `-internal-` in the variable name so it is excluded from token docs.

`husky` + `lint-staged` run on commit: `type-check`, `oxlint --fix` and `oxfmt` on JS/TS/JSON,
`tokens:check` when `packages/ui` style files change. Commit messages are validated by
`commitlint` against [Conventional Commits](./RELEASE.md#commit-messages), and since PRs are
squash merged, **the PR title is the commit message**, so the title has to be conventional too.

## Adding a new component

All components live in the single package `@signozhq/ui` under `packages/ui`. See
[BUILD.md](./BUILD.md#1-package-topology) for why, and
[COMPONENT_GUIDELINES.md](./COMPONENT_GUIDELINES.md) for how each file should look.

There is no scaffolding generator. The `pnpm turbo gen` generator was removed because its
output did not follow these guidelines (plain `index.css`, no `forwardRef`, no `data-*`
variants, no token region) and it never registered the `package.json` export, so every
generated component needed rewriting anyway. **Copy an existing component instead.**

1. Branch: `git checkout -b feat/my-component`

2. Copy `packages/ui/src/badge/` to `packages/ui/src/my-component/` as the starting shape, then
   follow [Code organization](./COMPONENT_GUIDELINES.md#1-code-organization). For a component
   with subcomponents and presets, copy `packages/ui/src/dialog/` instead.

3. Register the export in `packages/ui/src/index.ts`:

   ```ts
   export * from './my-component/index.js';
   ```

4. Register the build entry in `packages/ui/vite.config.ts`:

   ```ts
   export const entries: Record<string, string> = {
     // ... existing entries
     'my-component/index': 'src/my-component/index.ts',
   };
   ```

5. Register the subpath in `packages/ui/package.json`:

   ```json
   "./my-component": {
     "import": { "types": "./dist/my-component/index.d.ts",  "import": "./dist/my-component/index.mjs" },
     "require": { "types": "./dist/my-component/index.d.cts", "require": "./dist/my-component/index.cjs" }
   }
   ```

6. Add the import line to root `README.md` and `apps/docs/stories/intro.mdx`.

7. Add `apps/docs/stories/my-component.stories.tsx` and `my-component.mdx`, following
   [How to create stories](./COMPONENT_GUIDELINES.md#5-how-to-create-stories).

8. Regenerate the token docs: `pnpm -F @signozhq/ui tokens`

9. Verify:

   ```sh
   pnpm lint
   pnpm build
   pnpm run type-check
   pnpm -F @signozhq/ui test:run
   pnpm dev
   ```

   Steps 3-6 are each enforced by a test in `packages/ui/src/__tests__/`. If you missed one,
   `test:run` names it, see [Guardrails](./BUILD.md#5-guardrails).

10. Commit and push:

    ```sh
    git commit -m "feat(my-component): add my-component"
    git push origin feat/my-component
    ```

11. Open a PR. The checklist is already in the body ,  fill it in. Add the
    `run-visual-testing` label if the change is visual.

Removing a component is the same list in reverse. Removing a `package.json` export is a
**breaking change** and needs a `feat!:` / `fix!:` commit, see [RELEASE.md](./RELEASE.md).

## Releasing

`shiplog` cuts the releases from the changelog entries in `.shiplog/`. A `feat`, `fix`, `perf`
or `revert` PR, or a breaking one, needs an entry. See [RELEASE.md](./RELEASE.md).
