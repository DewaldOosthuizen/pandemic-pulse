# Contributing to Pandemic Pulse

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
| `feature/` | `feature/<issue-id>-<topic>`    | New feature or UI component                |
| `fix/`     | `fix/<issue-id>-<topic>`        | Bug fix                                    |
| `chore/`   | `chore/<topic>`                 | Tooling, deps, CI, config updates          |
| `docs/`    | `docs/<topic>`                  | Documentation only                         |

Examples:
- `feature/42-add-vaccine-chart-page`
- `fix/17-fix-news-feed-scroll`
- `docs/update-contributing-guide`

Always branch from `main`.

---

## 5. Development Setup

Requires **Node.js** and **npm**. The project uses Angular CLI and Ionic.

```bash
git clone https://github.com/<your-user>/covid19-hub-ionic.git
cd covid19-hub-ionic
npm install
```

Start the development server:

```bash
npm run start
```

Navigate to `http://localhost:4203/`. The app reloads automatically on file changes.

To use the backend proxy (connects to a local covid19-hub-backend instance):

```bash
npm run start:devProxy
```

---

## 6. Running Checks Locally

Run these commands before pushing. CI runs the same checks and a failing PR
will not be reviewed.

Lint:

```bash
npm run lint
```

Unit tests:

```bash
npm test
```

Build (verify no compilation errors):

```bash
npm run build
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
Add vaccine statistics chart to dashboard page

Closes #42
```

---

## 8. Pull Request Process

1. Ensure all local checks pass (see [Section 6](#6-running-checks-locally)).
2. Open the PR against `main`.
3. Use a scoped, descriptive title: `fix: resolve #17 - news feed scroll broken on iOS`.
4. In the PR body:
   - Link the issue: `Closes #<n>`
   - Describe the user-visible change.
   - Include screenshots for UI changes.
5. Request a review. Do not merge your own PR without a review.
6. Address review feedback with follow-up commits — do not force-push a reviewed branch unless asked.

---

## 9. Coding Standards

- Use **TypeScript** throughout. Avoid `any` types without documented justification.
- Follow Angular and Ionic conventions: one component per file, use Angular services for shared logic.
- Keep components presentational — business logic belongs in services.
- Use Angular's dependency injection; do not instantiate services directly.
- Add or update tests (Karma/Jasmine) whenever behaviour changes.
- Run `npm run lint` before every push — this mirrors CI exactly.
