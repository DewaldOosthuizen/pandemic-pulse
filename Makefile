SHELL := /bin/bash
.DEFAULT_GOAL := help

.PHONY: help install install-ci start build build-backend build-frontend test test-backend test-frontend lint lint-backend lint-frontend format-check ci clean ensure-deps help

help: ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*##' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*##"}; {printf "  %-18s %s\n", $$1, $$2}'

install: ## Install root tooling and both applications
	npm install
	cd backend && npm install
	cd frontend && npm install

install-ci: ## Install dependencies from lockfiles (CI parity)
	npm ci
	cd backend && npm ci
	cd frontend && npm ci

start: ## Start backend (:3203) and frontend (:4203) together
	node scripts/start-dev.mjs

build: build-backend build-frontend ## Build both applications

build-backend: ## Compile the backend
	cd backend && npm run build

build-frontend: ## Build the frontend for production
	cd frontend && npm run build

CHROME_BIN ?= $(shell command -v google-chrome 2>/dev/null || command -v google-chrome-stable 2>/dev/null || command -v chromium 2>/dev/null || command -v chromium-browser 2>/dev/null || echo google-chrome)

test: test-backend test-frontend ## Run both test suites

test-backend: ## Run backend tests
	cd backend && npm test

test-frontend: ## Run frontend tests in headless Chrome
	cd frontend && CHROME_BIN=$(CHROME_BIN) npm run test:ci

ensure-deps: ## Install application dependencies when missing
	@if [ ! -x backend/node_modules/.bin/eslint ]; then cd backend && npm ci; fi
	@if [ ! -x frontend/node_modules/.bin/ng ]; then cd frontend && npm ci; fi

lint: ensure-deps lint-backend lint-frontend ## Lint both applications

lint-backend: ## Lint backend source
	cd backend && npm run lint

lint-frontend: ## Lint frontend source and templates
	cd frontend && npm run lint

format-check: ## Check formatting in both applications
	cd backend && npm run format:check
	cd frontend && npm run format:check

ci: lint test build ## Run the local CI checks

clean: ## Remove generated application output
	rm -rf backend/dist frontend/dist frontend/.angular frontend/.generated backend/coverage frontend/coverage
