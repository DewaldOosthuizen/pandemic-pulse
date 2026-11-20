# Tasks: Remove Deprecated tslint.json — Issue #97

## Cleanup — Remove Dead Artefacts

- [ ] Delete `tslint.json` from the repository root (`git rm tslint.json`)
- [ ] Verify `tslint` is absent from `package.json` devDependencies (confirmed absent — no npm action needed)
- [ ] Verify `codelyzer` is absent from `package.json` devDependencies (confirmed absent — no npm action needed)

## ESLint Config — Fill Rule Gaps

- [ ] Add `max-len` rule (`code: 140`) to the `*.ts` override in `.eslintrc.json`
      (file: `.eslintrc.json`, replaces TSLint `max-line-length: 140`)
- [ ] Add `no-console` rule (warn, allow `warn`/`error`/`log`) to the `*.ts` override in `.eslintrc.json`
      (file: `.eslintrc.json`, replaces TSLint `no-console`)
- [ ] Add `quotes` rule (`single`) to the `*.ts` override in `.eslintrc.json`
      (file: `.eslintrc.json`, replaces TSLint `quotemark: single`)
      Consider using `@typescript-eslint/quotes` for TS-aware handling
- [ ] Add `semi` rule (`always`) to the `*.ts` override in `.eslintrc.json`
      (file: `.eslintrc.json`, replaces TSLint `semicolon: always`)
      Consider using `@typescript-eslint/semi` for TS-aware handling

## Verification

- [ ] Run `npm run lint` and confirm it exits 0 with no TSLint invocation in output
- [ ] Confirm no reference to `tslint` remains anywhere in the repository
      (`grep -r tslint . --include='*.json' --include='*.ts' --include='*.js'`)
- [ ] Confirm CI pipeline lint step passes (push branch and verify GitHub Actions)
- [ ] Review `no-console` rule output — fix or suppress any new warnings in source files
      if the rule triggers widespread violations before committing
