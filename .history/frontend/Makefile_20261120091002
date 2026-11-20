.PHONY: help install build build-dev build-vercel start start-devProxy start-dist lint lint-fix test test-ci test-watch create-android build-android start-android generate-sitemap format format-check ci clean clean-all

help:                                                                 ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*##' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*##"}; {printf "  %-22s %s\\n", $$1, $$2}'

install:                                                              ## Install frontend dependencies
	npm install

install-ci:                                                           ## Install frontend dependencies via npm ci
	npm ci

build:                                                                ## Build for production (base-href=./)
	npm run build

build-dev:                                                            ## Build for development
	npm run build:dev

build-vercel:                                                         ## Build for Vercel deployment (base-href=/)
	npm run build:vercel

start:                                                                ## Run Angular dev server on :4203
	npm start

start-devProxy:                                                       ## Run Angular dev server with proxy
	npm run start:devProxy

start-angular:                                                        ## Run Angular dev server (explicit)
	npm run start:angular

start-dist:                                                           ## Serve built dist/ on :4203
	npm run start:dist

start-android:                                                        ## Run on Android device/emulator
	ionic capacitor run android

lint:                                                                 ## Lint frontend source
	ng lint

lint-fix:                                                             ## Lint and auto-fix frontend source
	ng lint --fix

test:                                                                 ## Run frontend tests (watch=false, coverage)
	ng test --watch=false --code-coverage

test-ci:                                                              ## Run frontend tests (CI/headless)
	CHROME_BIN=$(CHROME_BIN:-google-chrome) ng test --watch=false --browsers=ChromeHeadlessCI --code-coverage

test-watch:                                                           ## Run frontend tests (watch mode)
	ng test

create-android:                                                       ## Add Android platform to Capacitor
	ionic capacitor add android

build-android:                                                        ## Copy to Android (production)
	ionic capacitor copy android --base-href ./ --configuration=production

generate-sitemap:                                                     ## Generate sitemap XML
	node ./src/config/generate-sitemap.js

format:                                                               ## Format TypeScript with Prettier
	prettier --write 'src/**/*.ts'

format-check:                                                         ## Check TypeScript formatting
	prettier --check 'src/**/*.ts'

prepare-deploy:                                                       ## Run deploy preparation script
	node ./scripts/prepare-deploy.js

clean:                                                                ## Remove dist/, .angular/, and node_modules/
	rm -rf dist .angular node_modules
	@echo "==> cleaned dist/, .angular/, and node_modules/"

clean-all: install build-dev                                           ## Full reset: install + build:dev
	@echo "==> clean:all complete"

ci: lint-fix lint format format-check test-ci                         ## Local CI: lint-fix + lint + format + format-check + test-ci
	@echo "==> ci passed"
