# IronPath Makefile. Recipes run in bash: Git Bash on Windows, system bash on Linux (Jenkins).
ifeq ($(OS),Windows_NT)
SHELL := C:/PROGRA~1/Git/bin/bash.exe
else
SHELL := /usr/bin/env bash
endif
.SHELLFLAGS := -eu -o pipefail -c
.DEFAULT_GOAL := help

COMPOSE := docker compose --env-file .env -f infra/docker-compose.yml

.PHONY: help env-check env install build lint format test seed infra-up infra-down

help: ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "} {printf "  %-14s %s\n", $$1, $$2}'

env-check: ## Check that the host has all required tools
	@bash scripts/env-check.sh

env: ## Create .env from .env.example if it does not exist
	@if [ ! -f .env ]; then cp .env.example .env && echo "Created .env from .env.example"; else echo ".env already exists"; fi

install: ## Install npm dependencies for all workspaces
	npm ci

build: ## Build all workspaces
	npm run build

lint: ## Run ESLint and Prettier check
	npm run lint
	npm run format:check

format: ## Format code with Prettier
	npm run format

test: ## Run unit tests in all workspaces
	npm test

seed: ## Create demo user and data through the gateway (GATEWAY_URL, default :4000)
	npm run seed

infra-up: env ## Start MongoDB and RabbitMQ and wait until they are healthy
	$(COMPOSE) up -d --wait mongo rabbitmq
	$(COMPOSE) ps

infra-down: ## Stop MongoDB and RabbitMQ (data volumes are kept)
	$(COMPOSE) down
