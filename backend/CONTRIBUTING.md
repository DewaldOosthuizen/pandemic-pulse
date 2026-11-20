# Contributing to covid19-hub-backend

Thank you for contributing. This guide covers the full workflow for making
clean, reviewable contributions to this repository.

---

## Table of Contents

1. [Code of Conduct](#1-code-of-conduct)
2. [Getting Started](#2-getting-started)
3. [Picking Up an Issue](#3-picking-up-an-issue)
4. [Branch Naming](#4-branch-naming)
5. [Development Setup](#5-development-setup)
6. [Running Checks Locally](#6-running-checks-locally)
7. [Commit Message Style](#7-commit-message-style)
8. [Pull Request Process](#8-pull-request-process)
9. [Coding Standards](#9-coding-standards)

---

## 1. Code of Conduct

Be respectful, constructive, and collaborative. Contributions that are
disrespectful, dismissive, or harmful will not be accepted.

---

## 2. Getting Started

1. Fork the repository.
2. Clone your fork locally.
3. Follow the [Development Setup](#5-development-setup) section below.

---

## 3. Picking Up an Issue

**Before you write a single line of code:**

1. Browse the [GitHub Issues](../../issues) tab and find an issue you want to work on.
2. **Assign the issue to yourself** before starting any work.
   Go to the issue page → Assignees (right sidebar) → assign yourself.
   This signals to all other contributors that the issue is claimed.
3. Leave a comment on the issue stating you are picking it up and your
   intended approach — especially for larger changes.
4. Only then create your branch and begin work.

> Why this matters: two contributors working on the same issue in parallel
> wastes effort and creates painful merge conflicts. A self-assignment takes
> five seconds and saves hours.

If you were assigned an issue but can no longer work on it, unassign yourself
and leave a comment so someone else can pick it up.

---

## 4. Branch Naming

| Prefix     | Pattern                         | When to use                                |
|------------|---------------------------------|--------------------------------------------|
| `feature/` | `feature/<issue-id>-<topic>`    | New feature or endpoint                    |
| `fix/`     | `fix/<issue-id>-<topic>`        | Bug fix                                    |
| `chore/`   | `chore/<topic>`                 | Tooling, deps, CI, config updates          |
| `docs/`    | `docs/<topic>`                  | Documentation only                         |

Examples:
- `feature/42-add-vaccine-stats-endpoint`
- `fix/17-rate-limit-bypass`
- `docs/update-contributing-guide`

Always branch from `main`.

---

## 5. Development Setup

Requires **Node.js ^24** and **npm ^11**.

```bash
git clone https://github.com/<your-user>/covid19-hub-backend.git
cd covid19-hub-backend
npm install
```

Copy the environment variable template and fill in required values:

```bash
cp .env.example .env
```

Start the development server:

```bash
npm run start:dev
```

---

## 6. Running Checks Locally

Run these commands before pushing. CI runs the same checks and a failing PR
will not be reviewed.

Lint:

```bash
npm run lint
```

Format check:

```bash
npm run format:check
```

Tests:

```bash
npm test
```

All commands must exit with code `0` before opening a PR.

---

## 7. Commit Message Style

- Use the **imperative mood** in the subject line: "Add", "Fix", "Remove".
- Limit the subject line to **72 characters**.
- Leave one blank line between the subject and body when a body is needed.
- Reference the related issue in the footer with `Closes #<n>`.

Example:

```
Add daily vaccine statistics aggregation endpoint

Closes #42
```

---

## 8. Pull Request Process

1. Ensure all local checks pass (see [Section 6](#6-running-checks-locally)).
2. Open the PR against `main`.
3. Use a scoped, descriptive title: `fix: resolve #17 - rate limit bypass`.
4. In the PR body:
   - Link the issue: `Closes #<n>`
   - Describe the user-visible change.
   - Include terminal output for API behaviour changes.
5. Request a review. Do not merge your own PR without a review.
6. Address review feedback with follow-up commits — do not force-push a reviewed branch unless asked.

---

## 9. Coding Standards

- Use **TypeScript** throughout. No `any` types without a documented justification.
- Follow the existing module structure under `src/` — one concern per file.
- Use `typescript-logging` (Log4TS style) for all logging. No `console.log` in production code.
- Keep environment-specific configuration in `.env` and validate it via `envalid` at startup.
- Add or update tests whenever behaviour changes.
- Run `npm run lint` and `npm run format:check` before every push — these mirror CI exactly.
