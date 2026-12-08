# syntax=docker/dockerfile:1
# Jenkins controller of the local CI/CD stand (SPEC §9.3): Jenkins LTS on JDK 21 + docker CLI (talks to
# the host daemon through the mounted socket) + kubectl + kind + Node 22 + jq. Plugins and the JCasC
# configuration are baked in, so a fresh container comes up with the `ironpath` pipeline job.
FROM docker:28-cli AS docker-cli
FROM node:22-bookworm-slim AS node

FROM jenkins/jenkins:lts-jdk21
USER root

ARG KUBECTL_VERSION=v1.37.0
ARG KIND_VERSION=v0.33.0

RUN apt-get update \
 && apt-get install -y --no-install-recommends jq curl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Static Go binaries from the official docker image: CLI + buildx (BuildKit builds).
COPY --from=docker-cli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=docker-cli /usr/local/libexec/docker/cli-plugins/docker-buildx /usr/local/libexec/docker/cli-plugins/docker-buildx

# Node.js 22 + npm from the official image (Debian/glibc build).
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
 && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

# kubectl and kind: pinned versions (cluster: kindest/node v1.37.0, kind v0.33.0), checksums verified.
RUN curl -fsSLo /usr/local/bin/kubectl "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl" \
 && echo "$(curl -fsSL "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl.sha256")  /usr/local/bin/kubectl" | sha256sum -c - \
 && curl -fsSLo /usr/local/bin/kind "https://github.com/kubernetes-sigs/kind/releases/download/${KIND_VERSION}/kind-linux-amd64" \
 && echo "$(curl -fsSL "https://github.com/kubernetes-sigs/kind/releases/download/${KIND_VERSION}/kind-linux-amd64.sha256sum" | cut -d' ' -f1)  /usr/local/bin/kind" | sha256sum -c - \
 && chmod +x /usr/local/bin/kubectl /usr/local/bin/kind

USER jenkins
COPY --chown=jenkins:jenkins plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt

COPY casc.yaml /usr/share/jenkins/casc.yaml
ENV CASC_JENKINS_CONFIG=/usr/share/jenkins/casc.yaml \
    JAVA_OPTS="-Djenkins.install.runSetupWizard=false"
