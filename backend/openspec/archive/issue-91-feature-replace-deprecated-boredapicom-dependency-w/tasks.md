# Tasks: Issue #91

## Source — Replace Upstream Provider

- [ ] In `src/app/routes/activityGenerator/activityGeneratorRoutes.ts` line 10, change
      `const basePath = 'www.boredapi.com'` to `const basePath = 'bored-but-wired.onrender.com'`
- [ ] Confirm URL construction on line 23 still produces a valid URL with the new host
      (`https://bored-but-wired.onrender.com/api/activity?participants=...`)
- [ ] Verify `type` query-parameter append on line 35 is unchanged and still compatible
      with the replacement API

## Tests — Update Mocks and Assertions

- [ ] In `src/app/__tests__/activityGeneratorRoutes.test.ts` add a
      `toHaveBeenCalledWith(expect.stringContaining('bored-but-wired.onrender.com'))`
      assertion in the "returns 200 when participants param is omitted" test (alongside the
      existing `participants=1` assertion) to lock in the new host
- [ ] Run the full test suite (`npm test`) locally and confirm all tests in
      `activityGeneratorRoutes.test.ts` pass with zero failures

## Documentation — Remove Dead References

- [ ] In `README.md` line 38, replace `www.boredapi.com` with `bored-but-wired.onrender.com`
      in the route-to-upstream mapping table
- [ ] In `README.md` line 60, update the third-party integrations link from
      `[www.boredapi.com](https://www.boredapi.com)` to
      `[bored-but-wired](https://bored-but-wired.onrender.com)` with an updated description
- [ ] Confirm no remaining `boredapi.com` references exist in `src/` or `README.md`
      (grep: `boredapi`)

## Verification — Workflow and CI

- [ ] Identify which GitHub Actions workflows run tests (check `.github/workflows/`) and
      confirm the test step passes after changes
- [ ] Run workflows locally if act is available, or push to a feature branch and verify
      CI green before opening the PR
- [ ] Manually exercise `GET /activity-generator/generate?participants=1` against the
      running server to confirm a live 200 response from the new upstream
- [ ] Update `AGENTS.md` or any Copilot instruction file if it references boredapi.com
      (check `.github/copilot-instructions.md` or similar)
