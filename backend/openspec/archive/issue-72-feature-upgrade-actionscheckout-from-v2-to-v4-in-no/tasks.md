# Tasks: Upgrade actions/checkout from v2 to v4

## Verification (Change Already Applied)

- [x] Open `.github/workflows/node.js.yml` and confirm `actions/checkout` is at v4
- [x] Confirm `actions/setup-node` is also at v4 (consistent versions)
- [x] Confirm `node-version` matrix uses Node 24 (not an EOL version)
- [x] Confirm no other workflow files in `.github/workflows/` reference `actions/checkout@v2`

## CI Validation

- [ ] Trigger a CI run on the `master` branch (or open a test PR)
- [ ] Confirm the workflow completes with no Node 16 deprecation warnings
- [ ] Confirm all three job steps succeed: `npm ci`, `npm run build`, `npm test`

## Issue Closure

- [ ] Reference this spec in the closing comment of issue #72
- [ ] Mark issue #72 as closed / done in the GitHub Project board [7]

## Optional — Supply-Chain Hardening (Follow-up)

- [ ] Open a new issue: "Pin CI actions to immutable commit SHAs"
- [ ] Pin `actions/checkout` to SHA `11bd71901bbe5b1630ceea73d27597364c9af683` (v4.2.2)
- [ ] Pin `actions/setup-node` to SHA `39370e3970a6d050c480ffad4ff0ed4d3fdee5af` (v4.1.0)
- [ ] Verify SHAs against the official action release tags before committing
- [ ] Add a comment on each pin line indicating the human-readable version tag
