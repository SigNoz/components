## What

<!-- What does this PR change? -->

## Why

<!-- Link the issue, the Figma frame, or the bug report. -->

## How to verify

<!-- Storybook path, story name, or the command to run. -->

---

<!--
The PR title becomes the squash commit, so it must be a Conventional Commit
(`feat(badge): ...`, `fix(dialog): ...`). Breaking change? Add `!` after the scope
and say what breaks. See RELEASE.md.

A `feat`, `fix`, `perf` or `revert` PR, or a breaking one, needs a changelog entry:
copy `.shiplog/TEMPLATE.yaml` to a new file in `.shiplog/` and fill it in.

Visual change? Add the `run-visual-testing` label to get Chromatic snapshots.
See VISUAL_TESTING.md.

The checklist below is COMPONENT_GUIDELINES.md in checkbox form. Keep the sections
that apply to this PR and delete the rest. A docs-only or CI-only PR needs none of it.
-->

<details>
<summary><b>Component checklist</b> (required for any change under <code>packages/ui/src/</code>)</summary>

**Philosophy** ([guidelines](https://github.com/SigNoz/components/blob/main/COMPONENT_GUIDELINES.md#0-design-philosophy))

- [ ] Variants represent meaningful roles (purpose), not one-off visual styling
- [ ] All applicable states handled: default, hover, active, selected, focus, disabled, loading, invalid, read-only
- [ ] Accessibility encoded in component: keyboard, focus, labels, ARIA (not left to consumer)
- [ ] Complex behaviours split into composable patterns, not crammed into conflicting props
- [ ] Escape hatches minimized; CSS overrides are last resort (if exception recurs, evolve the component)
- [ ] No `className` or `style` prop on the root, a wrapper or a part (`containerClassName`, `classNames`, `styles`); a `@ts-expect-error` case per rejected prop in `{name}.types.test-d.tsx`

**Structure** ([guidelines](https://github.com/SigNoz/components/blob/main/COMPONENT_GUIDELINES.md#1-code-organization))

- [ ] Directory is kebab-case under `packages/ui/src/`, matches the export subpath
- [ ] `index.ts` only re-exports (+ generated token region); explicit named exports, and a named `export type { ... }` list when the file also holds `@access private` types
- [ ] Relative imports use the `.js` extension, tests included; types imported with `import type`
- [ ] Every export in the component directory is either in `index.ts` or tagged `@access private`
- [ ] Subcomponents in `subcomponents/`, opinionated compositions in `presets/`
- [ ] All four lists updated: `src/index.ts`, `vite.config.ts`, `package.json` exports, `README.md` + `intro.mdx`
- [ ] New runtime deps added to `externalPatterns`
- [ ] No `useMemo`, `useCallback` or `memo` for speed; one kept for identity has a comment naming what depends on it

**CSS** ([guidelines](https://github.com/SigNoz/components/blob/main/COMPONENT_GUIDELINES.md#2-css-organization))

- [ ] `{name}.module.scss`, no Tailwind, no CVA, no Sass variables
- [ ] Every declaration is `var(--{component}-x, <default>)`, layout and resets included; only reduced-motion rules, `display: none` on `[hidden]`, pseudo-element `content` and a declaration another public variable needs to work stay bare
- [ ] Every colour, variant colours included, is a hook onto a design token (`var(--callout-success-background-color, var(--callout-success-background))`), never a literal
- [ ] No literal fallback on a design token (`var(--spacing-4, 8px)`); a literal default only where no token matches
- [ ] Colours use semantic tokens only, with no `--bg-*` / `--text-*` primitives referenced from a component
- [ ] Values that must not be overridden use `--{component}-internal-*`
- [ ] No `--x: var(--x)` and no duplicated variable definitions
- [ ] Variants are `data-*` attributes; `data-slot` and `data-testid` on the root
- [ ] `color-mix()` for derived shades, never `rgba()` over a token
- [ ] `:hover`, `:focus-visible`, `aria-invalid`, disabled all styled
- [ ] `transition` split into `transition-property`, `transition-duration` and `transition-timing-function`, each with its variable
- [ ] Transitions use the component's duration/easing tokens and are disabled under `@media (prefers-reduced-motion: reduce)`
- [ ] `pnpm run tokens` run and the `index.ts` region committed

**Visual QA** ([guidelines](https://github.com/SigNoz/components/blob/main/COMPONENT_GUIDELINES.md#6-visual-qa))

- [ ] Compared against the Figma frame side by side: spacing, sizes, colours, every state
- [ ] Figma frame linked from the story via `parameters.design` (or the PR body says the design file has no frame yet)
- [ ] Checked in light *and* dark
- [ ] Sizing and density consistent with sibling components (`sm` matches `Button` / `Input`)
- [ ] Typography via `Typography` or one text style, all six properties from that style, not an ad-hoc `font-size` / `font-weight`; each root and popup pins the numerals (`font-feature-settings: 'ss01' 1`, `font-variant-numeric: normal`)
- [ ] Truncated text keeps its descenders (`overflow: clip visible`); heights come from layout, not line height
- [ ] Icons from `@signozhq/icons`, sized with tokens, no inline SVG with hardcoded `px`
- [ ] Every state built: default, hover, focus-visible, active, disabled, loading, invalid, selected, empty, long/truncated
- [ ] Not a duplicate of an existing primitive or preset

**Types** ([guidelines](https://github.com/SigNoz/components/blob/main/COMPONENT_GUIDELINES.md#3-how-to-expose-props-via-typescript))

- [ ] `{Component}Props` exported; only the props the component actually needs are exposed
- [ ] Upstream-owned prop types borrowed by indexed access (`OriginalProps['x']`), never restated by hand
- [ ] Every type named by a public prop is exported from `index.ts`
- [ ] `forwardRef` with a named render function (or `displayName`); `testId` supported
- [ ] Defaults in the destructuring; controlled/uncontrolled naming follows Radix

**Docs** ([guidelines](https://github.com/SigNoz/components/blob/main/COMPONENT_GUIDELINES.md#4-how-to-document-props))

- [ ] JSDoc on **every** public prop, with `@default` where applicable
- [ ] No component JSDoc section or `@example` for `width` and `maxWidth`
- [ ] Component JSDoc repeats nothing the prop JSDoc says, and describes no look, motion or token value
- [ ] Code comments add outside context, stop a likely bug or say why the code has its shape, never restate the code
- [ ] Every import path, story name, prop value and size named in MDX, JSDoc and docs exists on this branch
- [ ] Story file per root component and per preset, subcomponent stories in the parent's file, static members in `{name}-components.stories.tsx` (`@access private` ones exempt), correct `title` group
- [ ] `argTypes` complete with `category`, `type.summary`, `defaultValue.summary`
- [ ] `Default` plus one `{Name}Showcase` story that shows every meaningful state, not just the happy path
- [ ] `{component}.mdx` with a usage snippet and a `<Controls>` per exported piece

**Tests** ([guidelines](https://github.com/SigNoz/components/blob/main/COMPONENT_GUIDELINES.md#7-tests))

- [ ] Behaviour test per interactive prop
- [ ] [Bugs review keeps finding](https://github.com/SigNoz/components/blob/main/COMPONENT_GUIDELINES.md#bugs-review-keeps-finding) checked: caller props cannot overwrite owned attributes, type and runtime agree, no keyword in CSS math, handle and controlled races, focus kept when hiding
- [ ] `forward-ref` test
- [ ] `run-visual-testing` label added if the change is visual

```sh
pnpm lint
pnpm run type-check
pnpm build
pnpm -F @signozhq/ui test:run
```

</details>
