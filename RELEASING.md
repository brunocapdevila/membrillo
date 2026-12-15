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

Once per package, by its owner on npmjs.com: the package's Settings, Trusted Publisher, GitHub Actions, with
owner `brunocapdevila`, repository `membrillo` and workflow `release.yml` (no environment), with "Allow npm
publish" ticked: a merged bump goes out with nothing to approve. What keeps it safe is `main` itself: a ruleset
lets it change only by a pull request, merged by the owner, never by a push or a force-push. npm then takes
this workflow's OIDC token instead of a secret, and each version carries provenance. A new package is published
once by hand first (`vp pm pack`, then `npm publish <tarball> --access public`), as trusted publishing is set on a
package that exists.

Check a release before merging it: `vp pm publish -r --filter './packages/*' --no-git-checks --dry-run`.
