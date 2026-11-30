# Release

This repo uses `shiplog` to release a new version of these packages:

- `@signozhq/ui`
- `@signozhq/tailwind-config`

`shiplog` is the SigNoz changelog tool. It builds `CHANGELOG.md` and the GitHub release notes from one YAML file per pull request. The shared workflows in `SigNoz/primus.workflows` run it.

The rest of the workspace is private and is not published: `@repo/typescript-config` and the `docs` Storybook app.

The published packages share one version. The release PR writes it into the root `package.json`, `packages/ui/package.json` and `packages/tailwind-config/package.json`. Do not edit a `version` field by hand. The one exception is a [hotfix release](#hotfix-releases), where the workflow sets the version at build time.

## How a release works

1. Open a PR with your change. The PR title must follow [Conventional Commits](#commit-messages).
2. If users can see the change, add a changelog entry to the PR. See [Changelog entries](#changelog-entries).
3. Merge the PR into `main`. The merge does not release anything.
4. When `main` has enough changes for a release, go to Actions → prereleaser → Run workflow. Leave the version empty.
5. The workflow opens a release PR with the title `chore(release): vX.Y.Z`. The PR writes the new section of `CHANGELOG.md`, deletes the entry files and sets the version in the three `package.json` files.
6. Read the notes in the release PR. To change a note, edit its entry file in a PR on `main`. The release PR rebuilds when that PR merges.
7. Approve and merge the release PR. The merge publishes the packages. See [After the release PR merges](#after-the-release-pr-merges).

Each entry that merges into `main` rebuilds the open release PR. The ruleset on `main` dismisses the approvals of a PR when its branch changes, so approve the release PR again after a rebuild.

> [!IMPORTANT]
> To merge the release PR, you must be part of the `web-core` team.

## Changelog entries

A changelog entry is a small YAML file in `.shiplog/`. It holds the note that users read in `CHANGELOG.md` and in the GitHub release.

A PR needs an entry when its title starts with `feat`, `fix`, `perf` or `revert`, or when the title marks a breaking change with `!`. A PR whose title starts with `chore`, `ci`, `test`, `docs`, `refactor`, `style` or `build` needs no entry. The `changelog` check on the PR enforces this rule.

To add an entry:

1. Copy `.shiplog/TEMPLATE.yaml` to a new file in `.shiplog/`, such as `.shiplog/select-fade.yaml`.
2. Fill in the fields. The comments in the template explain each one.
3. Commit the file in the same PR as the change.

Example:

```yaml
change_type: fix
component: select
note: The disabled Select trigger now fades like Input.
```

`change_type` is one of `breaking`, `deprecation`, `feature`, `improvement` or `fix`. A `breaking` entry also needs `breaking_steps`, which tells users how to upgrade. `component` is the scope of the PR title, such as `select`. Leave `prs` empty. The release PR fills in the PR that added the entry file.

If a `feat` or `fix` PR changes nothing that users can see, add the `skip-changelog` label to it. The check then passes without an entry.

The check does not run on PRs from forks or from Dependabot. If a fork PR needs a note, a maintainer adds the entry in a follow-up PR and sets `prs` to the fork PR, such as `prs: ["#123"]`.

## Commit messages

`commitlint` checks commit messages with `@commitlint/config-conventional`.

When you squash merge a PR, the PR title becomes the commit message, so the PR title must be conventional. If you rebase the PR, each commit must be conventional.

To mark a breaking change, add a `!` after the type or scope in the PR title. The `changelog` check reads only the title, not a `BREAKING CHANGE:` footer.

```
feat(button)!: drop the `size="xs"` variant
```

The commit type no longer decides the version or the changelog section. The entries do.

## Versioning

`shiplog` picks the next version from the pending entries. The repo is before 1.0, so the bumps are smaller than plain semver:

| Highest pending entry                   | Bump  | Example         |
| --------------------------------------- | ----- | --------------- |
| `fix`, `improvement` or `deprecation`   | patch | `0.4.0 → 0.4.1` |
| `feature`                               | patch | `0.4.0 → 0.4.1` |
| `breaking`                              | minor | `0.4.0 → 0.5.0` |

`pre_1_feature_bump: patch` in `.shiplog/config.yaml` sets the feature rule. After `1.0.0`, a feature gives a minor and a breaking change gives a major.

To release a different version, type it in the `version` field when you run the prereleaser, such as `v0.5.0`.

## After the release PR merges

The merge of the release PR is the step that ships. The [`Release`](./.github/workflows/release.yml) workflow runs on each push to `main`. When the commit message starts with `chore(release): v`, the workflow does these steps in order:

1. It makes sure that the three `package.json` files hold the version in the commit message, and that the tag `vX.Y.Z` does not exist.
2. It builds the packages with `pnpm turbo run build $PUBLISH_FILTERS`.
3. It publishes them with `pnpm -r publish --no-git-checks $PUBLISH_FILTERS`.
4. It creates a draft GitHub release with the notes of the version.
5. It publishes the draft. GitHub then creates the tag `vX.Y.Z` at the release commit.

The tag comes last. A tag therefore means that the packages are on npm.

Publishing uses npm provenance (`NPM_CONFIG_PROVENANCE: true`) and npm trusted publishing through OIDC (`id-token: write`). The workflow stores no npm token.

The `release` and `hotfix` jobs share a `release` concurrency group with `cancel-in-progress: false`, so they do not run at the same time.

## Dry run of a release

A dry run builds and packs the packages of a branch, and publishes nothing. Use it on the release PR before you merge.

1. Go to Actions → Release → Run workflow.
2. Select the branch `changelog/release`. This is the branch of the release PR.
3. Set `mode` to `release-dry-run` and run the workflow.

The run fails if the versions in the three `package.json` files differ, if the tag exists, or if the build fails. It does not test the login to npm.

## Verifying a release

After the workflow finishes, run:

```sh
npm view @signozhq/ui version
npm view @signozhq/tailwind-config version
```

Both must match the version in `packages/ui/package.json` and the `vX.Y.Z` git tag. The npm page also shows the provenance badge.

## Adding a new published package

A new public package needs three changes:

1. Add its `package.json` to `SHIPLOG_PREPARE_COMMAND` in [`.github/workflows/prereleaser.yml`](./.github/workflows/prereleaser.yml). Without this change, the release PR does not set its version.
2. Add its `package.json` to the `version` step and a `--filter=<package-name>` to `PUBLISH_FILTERS` in [`.github/workflows/release.yml`](./.github/workflows/release.yml). Without this change, the workflow does not build or publish it.
3. Configure a trusted publisher for it on npm. Without this change, the publish step cannot log in.

Make sure that the package is not marked `"private": true` and that it sets `"publishConfig": { "access": "public" }`. Scoped packages are restricted by default, and `pnpm publish` skips private packages.

The root `release` script holds the same list for local builds. Keep the two in sync.

### Configuring trusted publishing

The workflow has no npm token, so each published package needs its own trusted publisher on npm. On npmjs.com, go to the package → Settings → Trusted Publisher, select GitHub Actions, and fill in:

| Field             | Value         |
| ----------------- | ------------- |
| Organization      | `SigNoz`      |
| Repository        | `components`  |
| Workflow filename | `release.yml` |
| Environment       | leave empty   |

npm ties the publisher to the file name `release.yml`. Do not move the publish step to another workflow file, and do not rename the file.

Leave the environment empty, because the release job does not use a GitHub environment.

> [!IMPORTANT]
> npm lets you configure a trusted publisher only on a package that exists in the registry. For a new package name, a person with publish rights on the `@signozhq` scope must do the first publish by hand. Configure the trusted publisher after that.

You need admin rights on the package, or on the `@signozhq` org, to change this configuration.

## Pitfalls

### A second release PR

The prereleaser stops when a release PR is open. Merge or close the open release PR first.

### No pending entries

If a revert removes the last pending entry while a release PR is open, the next rebuild closes the release PR. Run the prereleaser again when `main` has an entry.

### An entry merges while you merge the release PR

If an entry merges after the last rebuild and before the merge of the release PR, its code ships but its note does not. The `draft` job prints a warning that names the file. The entry stays pending and goes into the next release.

### The `Release` workflow fails

Open the failed run and select Re-run failed jobs. The tag does not exist until the last job passes, so a rerun is safe. `pnpm` skips a package whose version is on npm, so a rerun after a partial publish publishes the rest.

If a rerun cannot fix the release and nothing is on npm, undo the release:

1. Revert the release PR commit in a new PR, and add the `skip-changelog` label to it. The revert removes the `CHANGELOG.md` section, resets the three `package.json` files and restores the entries.
2. Fix the problem in a PR on `main`.
3. Run the prereleaser again.

The prereleaser does not start a new release while the newest section of `CHANGELOG.md` has no tag, so do not skip step 1.

## Hotfix releases

Use a hotfix when you must ship a fix without the changes that wait on `main`.

### When to use

- A user reports a bug on a released version, such as `v0.1.0`.
- `main` holds breaking changes or features that are not ready to ship.
- You must patch the old version without the new work.

### How to release a hotfix

1. Create a branch from the release tag, named `hotfix/*`:

   ```sh
   git checkout -b hotfix/0.1.1 v0.1.0
   ```

   The workflow refuses to run from any other branch. A person who can create a `hotfix/*` branch can ship a hotfix.

2. Apply your fix. Open a PR that targets `hotfix/0.1.1` so that CI runs, or commit to the branch. The fix needs no changelog entry.

3. Run the workflow:

   - Go to Actions → Release → Run workflow.
   - Select the branch `hotfix/0.1.1`.
   - Keep `mode` at `hotfix`.
   - Set the version to `0.1.1-hotfix.0`, or any unused prerelease version.
   - To build without a publish, turn on the dry run.

4. Close the PR and delete the branch. The fix lives in the tag.

### Notes

- The workflow writes the version into `package.json` at build time. It does not touch `main`.
- The workflow rejects a plain version such as `0.1.1`. `0.1.1` satisfies `^0.1.0`, so each consumer gets it on the next lockfile refresh. Only the prerelease suffix keeps the hotfix out of existing ranges.
- A hotfix has no changelog. Its GitHub release is a pre-release with one line of notes.
- The dist-tag is `hotfix`, so `npm i @signozhq/ui` keeps installing the latest stable version. Users opt in with `npm i @signozhq/ui@0.1.1-hotfix.0` or `npm i @signozhq/ui@hotfix`. To promote a hotfix to `latest`, run `npm dist-tag add` by hand.
- After the hotfix ships, cherry-pick the fix to `main` in a PR with a changelog entry, so that the next release includes it.

### Verifying a hotfix release

```sh
pnpm view @signozhq/ui versions --json | tail -5
pnpm dist-tag ls @signozhq/ui
```

Make sure that the new version is in the list and that `hotfix` points to it. `latest` stays on the last stable release from `main`.

## Limitations

- The normal flow has no prereleases. Each release ships from `main`.
- A hotfix does not use `shiplog`.
- The packages share one version, so you cannot release one package alone.
- The changelog check does not run on PRs from forks.
