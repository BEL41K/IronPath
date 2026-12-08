# IronPath Makefile. Recipes run in bash: Git Bash on Windows, system bash on Linux (Jenkins).
ifeq ($(OS),Windows_NT)
SHELL := C:/PROGRA~1/Git/bin/bash.exe
else
SHELL := /usr/bin/env bash
endif
.SHELLFLAGS := -eu -o pipefail -c
.DEFAULT_GOAL := help

COMPOSE := docker compose --env-file .env -f infra/docker-compose.yml
# Image tag: short git sha of HEAD (never "latest"); override with make ... TAG=<tag>.
TAG ?= $(shell git rev-parse --short=7 HEAD)
export TAG
# Target stand for smoke/load-test: kind (default) or compose.
STAND ?= kind
ifeq ($(STAND),compose)
APP_URL ?= http://localhost:3000
LOAD_URL ?= http://host.docker.internal:4000
else
APP_URL ?= http://localhost:8080
LOAD_URL ?= http://host.docker.internal:8080
endif
JENKINS_COMPOSE := docker compose --env-file .env -f infra/jenkins/docker-compose.yml

.PHONY: help env-check env install build lint format test seed infra-up infra-down dev dev-down images k8s-up k8s-deploy k8s-down jenkins-up jenkins-down smoke load-test test-integration resilience diagrams screenshots

help: ## Show available targets
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "} {printf "  %-14s %s\n", $$1, $$2}'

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

test-integration: ## Integration tests: subgraphs over HTTP on an in-memory MongoDB (builds the services first)
	npm run build -w packages/shared -w apps/auth-service -w apps/training-service -w apps/stats-service
	npm run test:integration

seed: ## Create demo user and data through the gateway (GATEWAY_URL, default :4000)
	npm run seed

infra-up: env ## Start MongoDB and RabbitMQ and wait until they are healthy
	$(COMPOSE) up -d --wait mongo rabbitmq
	$(COMPOSE) ps

infra-down: ## Stop MongoDB and RabbitMQ (data volumes are kept)
	$(COMPOSE) down

dev: env ## Build images and start the whole stack in Docker Compose (web: http://localhost:3000)
	IMAGE_TAG=$(TAG) $(COMPOSE) up -d --build --wait
	$(COMPOSE) ps

dev-down: ## Stop the Compose stack (data volumes are kept)
	$(COMPOSE) down

images: ## Build all images as ironpath/<app>:<TAG>
	bash scripts/build-images.sh

k8s-up: env ## Create the kind cluster, build+load images, Secret from .env, metrics-server, deploy
	bash scripts/k8s-up.sh

k8s-deploy: ## Apply the kind overlay with image tag TAG and wait for rollouts (images must be loaded)
	bash scripts/k8s-deploy.sh

k8s-down: ## Delete the kind cluster
	kind delete cluster --name ironpath

jenkins-up: env ## Start Jenkins on http://localhost:8081 (needs the kind cluster: make k8s-up)
	kind get kubeconfig --internal --name ironpath > infra/jenkins/kubeconfig
	$(JENKINS_COMPOSE) up -d --build --wait
	@echo "Jenkins: http://localhost:8081 (admin from .env), job: ironpath"

jenkins-down: ## Stop Jenkins (jenkins_home volume is kept)
	$(JENKINS_COMPOSE) down

smoke: ## Smoke test through web/gateway (STAND=kind|compose), appends to docs/testing/smoke-<stand>.txt
	bash scripts/smoke.sh $(STAND) $(APP_URL)

load-test: ## k6 read load test in Docker (STAND=kind|compose), writes docs/testing/k6-<stand>.*
	bash scripts/load-test.sh $(STAND) $(LOAD_URL)

resilience: ## kind: stats-service outage + gateway pod deletion (SPEC §10.5), writes docs/testing/resilience.txt
	bash scripts/resilience.sh $(APP_URL)

diagrams: ## Render docs/diagrams/*.puml to docs/diagrams/png with PlantUML in Docker
	MSYS_NO_PATHCONV=1 docker run --rm -v "$$(cygpath -m "$$PWD/docs/diagrams" 2>/dev/null || echo "$$PWD/docs/diagrams")":/data plantuml/plantuml -tpng -o /data/png /data

screenshots: ## Report screenshots from the Compose stand with Playwright in Docker (ONLY=<names>), writes docs/screenshots
	bash scripts/screenshots.sh
