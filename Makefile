.DEFAULT_GOAL := help
.PHONY: help install dev-desktop dev-www build build-renderer dist-mac dist-win dist-linux verify-fuses add-ui test typecheck lint format check clean

help: ## List available targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "} {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

install: ## Install all workspace dependencies
	bun install

dev-desktop: ## Run the Electron app in development
	bun run dev:desktop

dev-www: ## Run the landing page (Next dev server)
	bun run dev:www

build: ## Build every workspace
	bun run build

build-renderer: ## Bundle the desktop renderer (React + Tailwind) with Bun
	bun run --filter @kibo/desktop build:renderer

dist-mac: ## Package the desktop app for macOS
	bun run --filter @kibo/desktop dist:mac

dist-win: ## Package the desktop app for Windows
	bun run --filter @kibo/desktop dist:win

dist-linux: ## Package the desktop app for Linux
	bun run --filter @kibo/desktop dist:linux

verify-fuses: ## Check the Electron Fuses of the packaged app
	bun run --filter @kibo/desktop verify:fuses

add-ui: ## Add a shadcn component to packages/ui (make add-ui c=button)
	cd packages/ui && bunx --bun shadcn@latest add $(c)

test: ## Run all tests (bun test)
	bun run test

typecheck: ## Type-check every workspace
	bun run typecheck

lint: ## Lint with Biome
	bun run lint

format: ## Format with Biome
	bun run format

check: ## Lint and format with Biome, applying fixes
	bun run check

clean: ## Remove build output and node_modules
	rm -rf node_modules apps/*/dist apps/*/release apps/www/.next
