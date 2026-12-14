# Releasing

`@membrillo/design` and `@membrillo/ui` go to npm from CI (`.github/workflows/release.yml`). On every push to
`main` it publishes each package whose version in its `package.json` npm does not have yet, after `vp check`
and `vp test run`. A package already there is skipped, so a merge that bumps nothing publishes nothing.

To release:

1. In a pull request, bump `version` in the packages that changed (`packages/design/package.json`,
   `packages/ui/package.json`). ui depends on design as `workspace:^`, published as `^<design's version>`: bump
   design too when ui needs something new of it.
2. Merge it. The Release workflow builds (`prepack` runs `vp pack`) and publishes as `latest`: while membrillo
   is 0.x, a minor bump may break, as semver says.

Once, by the repository's owner: an npm account that owns the `@membrillo` scope, and an npm automation token
that may publish it, saved as the repository's `NPM_TOKEN` secret (Settings → Secrets and variables → Actions).
Without it the workflow publishes nothing and says so.

Check a release before merging it: `vp pm publish -r --filter './packages/*' --no-git-checks --dry-run`.
