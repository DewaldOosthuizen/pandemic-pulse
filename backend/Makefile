.PHONY: help install build install-ci start start:dev lint lint-fix test test:ci format format:check ci clean clean-all

help:                                                                 ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*##' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*##"}; {printf "  %-20s %s\n", $$1, $$2}'

install:                                                              ## Install backend dependencies
	npm install

install-ci:                                                           ## Install backend dependencies via npm ci
	npm ci

build:                                                                ## Compile backend TypeScript to dist/
	npm run build

start:                                                                ## Run production server (node ./dist/app.js)
	npm run start

start:dev:                                                            ## Run backend in watch mode (nodemon)
	npm run start:dev

lint:                                                                 ## Lint backend source
	npm run lint

lint-fix:                                                             ## Lint and auto-fix backend source
	npm run lint:fix

test:                                                                 ## Run backend test suite
	npm test

test:ci:                                                              ## Run backend test suite (CI mode)
	npm run test:ci

format:                                                               ## Format backend source with Prettier
	npm run format

format:check:                                                         ## Check backend source formatting
	npm run format:check

clean:                                                                ## Remove dist/ and node_modules/
	rm -rf dist node_modules
	@echo "==> cleaned dist/ and node_modules/"

ci: install-ci build lint test format:check                          ## Local CI: install-ci + build + lint + test + format:check
	@echo "==> ci passed"
