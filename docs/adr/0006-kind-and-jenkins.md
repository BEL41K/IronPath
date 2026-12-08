# ADR 0006. Kubernetes в kind и CI/CD в Jenkins

**Статус:** принято, 2026-12-08.

## Контекст

Задание требует Docker, Kubernetes, Jenkins и развёртывания MVP. Есть один ноутбук: Windows 11 + Docker Desktop
(WSL2, 10 ГБ, 8 CPU), без облака и registry; НФТ-08 — полный деплой из Jenkins ≤ 10 мин.

## Решение

kind 0.33 (`kindest/node:v1.37.0`), кластер `ironpath` из control-plane и worker (`infra/kind/kind-config.yaml`,
`failCgroupV1: false` — Docker Desktop даёт cgroup v1). Образы с тегом короткого sha грузятся в узлы без registry
(`docker save --platform` → `kind load image-archive`), манифесты — kustomize `infra/k8s/base` + оверлей. Jenkins LTS
в Docker настроен только JCasC (`infra/jenkins/casc.yaml`, job-dsl, `pollSCM H/2`), использует `docker.sock` хоста
и сеть `kind` с kubeconfig `--internal`; Jenkinsfile: lint → test → build → load into kind → deploy → smoke.

## Альтернативы

- minikube: многоузловой режим второстепенный; узлы kind — контейнеры того же Docker, где Jenkins собирает образы.
- GitHub Actions: задание требует Jenkins, а облачный раннер не видит kind на ноутбуке без self-hosted runner.
- k3s: урезанный дистрибутив (свой ingress, SQLite вместо etcd), на Windows — только через WSL-дистрибутив или k3d.

## Последствия

- (+) Сборка `ironpath #2` — SUCCESS за 6 мин 24 с от checkout до smoke (НФТ-08); стенд поднимается без кликов.
- (−) `docker.sock` и `user: root` — Jenkins фактически root на хосте (компромисс локального стенда), без агентов.
- (−) Нет registry и webhook: образы грузятся в каждый узел (64 с в сборке), опрос SCM раз в 2 мин; Docker Desktop
  потребовал обходов (cgroup v1, loopback-прокси хоста в узлах, containerd image store).
