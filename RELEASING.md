# Releasing

`@membrillo/design` and `@membrillo/ui` go to npm from CI (`.github/workflows/release.yml`), staged: on every
push to `main` it stages each package whose version in its `package.json` npm does not have yet, after `vp check`
and `vp test run`, and the version goes live only when the owner approves it with their second factor. A
package already there is skipped, so a merge that bumps nothing stages nothing.

To release:

1. In a pull request, bump `version` in the packages that changed (`packages/design/package.json`,
   `packages/ui/package.json`). ui depends on design as `workspace:^`, published as `^<design's version>`: bump
   design too when ui needs something new of it.
2. Merge it. The Release workflow builds (`prepack` runs `vp pack`) and stages each new version; its summary
   names them.
3. Approve each, design first: `npx npm@12 stage list @membrillo/design`, then
   `npx npm@12 stage approve <stage-id>` (it asks for the second factor), or the package's page on npmjs.com.
   It goes out as `latest`: while membrillo is 0.x, a minor bump may break, as semver says.

Once per package, by its owner on npmjs.com: the package's Settings, Trusted Publisher, GitHub Actions, with
owner `brunocapdevila`, repository `membrillo` and workflow `release.yml` (no environment), and "Allow npm
publish" left unticked: the workflow only stages. npm then takes
this workflow's OIDC token instead of a secret, and each version carries provenance. A new package is published
once by hand first (`vp pm pack`, then `npm publish <tarball> --access public`), as trusted publishing is set on a
package that exists.

Check a release before merging it: `vp pm pack` in the package, and read the tarball.
