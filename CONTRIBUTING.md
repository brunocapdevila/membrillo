# Contributing

1. Fork, branch, change.
2. `vp check` and `vp test run` pass, and `vp run build` builds both packages.
3. Open a pull request saying what it changes and why. CI runs the same checks.

A change to a component's look belongs in `packages/design` (its recipe), the component itself in
`packages/ui`: the UI keeps no styles of its own.
