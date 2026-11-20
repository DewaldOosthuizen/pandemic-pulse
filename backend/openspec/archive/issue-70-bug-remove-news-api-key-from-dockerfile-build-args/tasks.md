# Tasks: Issue 70 — Remove NEWS_API_KEY from Dockerfile Build ARGs

## Dockerfile Changes

- [ ] Remove `ARG APPSETTING_NEWS_API_KEY` from line 9 of `Dockerfile`
- [ ] Remove `RUN echo "APPSETTING_NEWS_API_KEY:" ${APPSETTING_NEWS_API_KEY}` from line 17 of `Dockerfile`
- [ ] Remove `RUN echo "APPSETTING_NEWS_API_KEY=${APPSETTING_NEWS_API_KEY}" >> .env` from line 50 of `Dockerfile`
- [ ] Verify no other `ARG` or `RUN` line in `Dockerfile` references `APPSETTING_NEWS_API_KEY`

## Verification

- [ ] Build the image locally: `docker build -t covid19-hub-backend-test .`
      (supply other non-sensitive build args as needed; do NOT supply APPSETTING_NEWS_API_KEY)
- [ ] Run `docker history --no-trunc covid19-hub-backend-test` and confirm no occurrence
      of `APPSETTING_NEWS_API_KEY` or its value appears in any layer command
- [ ] Extract the image and inspect `.env`: confirm `APPSETTING_NEWS_API_KEY` is absent
      from the file
- [ ] Start the container with `-e APPSETTING_NEWS_API_KEY=<test-value>` and confirm the
      news endpoint responds correctly (runtime injection works)

## Azure App Service Configuration

- [ ] Add `APPSETTING_NEWS_API_KEY` as an Application Setting in Azure App Service
      (portal: App Service → Configuration → Application Settings, or via CLI:
      `az webapp config appsettings set --name covid19-hub-backend --resource-group <rg>
       --settings APPSETTING_NEWS_API_KEY=<value>`)
- [ ] Confirm the deployed application reads the key correctly from the runtime environment

## CI/CD Workflow

- [ ] Review `.github/workflows/master_covid19-hub-backend.yml` to confirm no
      `--build-arg APPSETTING_NEWS_API_KEY` line exists (currently none — confirm it stays absent)
- [ ] Ensure no other workflow file passes the key as a build arg

## Security Remediation

- [ ] Rotate the existing News API key at the provider immediately — every previously
      pushed image must be treated as compromised
- [ ] Update the new rotated key value in Azure App Service Application Settings
- [ ] Document the rotation in the incident log / team channel

## Code Review & Merge

- [ ] Open PR referencing issue #70
- [ ] Reviewer confirms `docker history` check passes on the PR build artifact
- [ ] Merge to master
