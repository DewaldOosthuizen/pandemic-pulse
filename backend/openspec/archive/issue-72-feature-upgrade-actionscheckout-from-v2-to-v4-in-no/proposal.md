# Proposal: Upgrade actions/checkout from v2 to v4 in Node.js CI workflow

## Problem

The GitHub Actions CI workflow `.github/workflows/node.js.yml` originally
referenced `actions/checkout@v2`, which is built on the Node.js 16 runtime.
GitHub deprecated Node 16-based actions in Q2 2024. Continued use triggers CI
deprecation warnings that will escalate to hard failures once GitHub removes
the Node 16 runtime entirely. The inconsistency was compounded by
`actions/setup-node` already being on v4 in the same workflow.

Supply-chain risks also apply: an unpinned v2 tag can be silently moved to a
different commit by the action author, and v2 misses security and performance
improvements (sparse checkout, improved token handling, better submodule
support) introduced in v3/v4.

## Affected File

File: `.github/workflows/node.js.yml`
Original offending line (line 22 in the pre-fix version):

```yaml
# BEFORE — Node 16 runtime, deprecated
- uses: actions/checkout@v2
```

## Solution

Bump the action reference to v4, aligning it with `actions/setup-node` which
was already at v4.

```yaml
# AFTER — Node 20 runtime, current
- uses: actions/checkout@v4
```

## Current State (Post-Implementation)

Inspection of the live file confirms the fix has already been applied:

```yaml
# .github/workflows/node.js.yml (current — lines 21-29)
    steps:
      - uses: actions/checkout@v4                          # line 22 — FIXED
      - name: Use Node.js ${{ matrix.node-version }}
        uses: actions/setup-node@v4                        # line 24 — already v4
        with:
          node-version: ${{ matrix.node-version }}
      - run: npm ci
      - run: npm run build --if-present
      - run: npm test
```

Both actions are on v4. No Node 16 deprecation warnings will be emitted.

## Optional Follow-up: SHA Pinning

The acceptance criteria mention pinning both actions to an immutable commit
SHA for supply-chain integrity. This has not been applied yet and represents
a separate hardening task.

Recommended pins (at time of issue authoring):

```yaml
- uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683  # v4.2.2
- uses: actions/setup-node@39370e3970a6d050c480ffad4ff0ed4d3fdee5af  # v4.1.0
```

SHA pinning should be tracked as a follow-up issue under the supply-chain
hardening category.
