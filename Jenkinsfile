// IronPath CI/CD (SPEC §9.3): checkout → install → lint → unit and integration tests → images (tag = short sha) →
// load into kind → deploy → smoke; optional k6 load test. Runs on the local Jenkins from
// infra/jenkins (docker socket of the host, `kind` network, kubeconfig of the kind cluster).
pipeline {
  agent any

  options {
    skipDefaultCheckout()
    disableConcurrentBuilds()
    timestamps()
    ansiColor('xterm')
    timeout(time: 30, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '20'))
  }

  parameters {
    booleanParam(name: 'RUN_LOAD_TEST', defaultValue: false,
      description: 'k6 read load test against the cluster (50 VU, 60 s, SPEC §10.4)')
  }

  environment {
    CLUSTER = 'ironpath'
    // Inside the kind network the web NodePort is reachable on the control-plane container.
    APP_URL = 'http://ironpath-control-plane:30080'
    DOCKER_BUILDKIT = '1'
    FORCE_COLOR = '1'
    // mongod binary for the integration tests is downloaded once into the persistent Jenkins home.
    MONGOMS_DOWNLOAD_DIR = '/var/jenkins_home/.cache/mongodb-binaries'
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        script {
          env.TAG = sh(script: 'git rev-parse --short=7 HEAD', returnStdout: true).trim()
          currentBuild.description = "tag ${env.TAG}"
        }
        sh 'git log -1 --format="%h %an %s"'
      }
    }

    stage('Install') {
      steps {
        sh 'node --version && npm --version'
        sh 'npm ci --no-audit --no-fund'
      }
    }

    stage('Lint') {
      steps {
        sh 'npm run lint'
        sh 'npm run format:check'
      }
    }

    stage('Unit tests') {
      steps {
        // Services import @ironpath/shared from its build output.
        sh 'npm run build -w packages/shared'
        sh 'npm test'
      }
      post {
        always {
          junit testResults: 'docs/testing/junit/*-service.xml', allowEmptyResults: false
        }
      }
    }

    stage('Integration tests') {
      steps {
        // Subgraphs run in-process from their build output against an in-memory MongoDB (SPEC §10.2).
        sh 'npm run build -w apps/auth-service -w apps/training-service -w apps/stats-service'
        sh 'npm run test:integration'
      }
      post {
        always {
          junit testResults: 'docs/testing/junit/integration.xml', allowEmptyResults: false
        }
      }
    }

    stage('Build images') {
      steps {
        sh 'PARALLEL=1 scripts/build-images.sh'
      }
    }

    stage('Load into kind') {
      steps {
        // mongo/rabbitmq/metrics-server images are already in the nodes since `make k8s-up`.
        sh 'SKIP_INFRA_IMAGES=1 scripts/k8s-load-images.sh'
      }
    }

    stage('Deploy') {
      steps {
        sh 'scripts/k8s-deploy.sh'
        sh 'kubectl -n ironpath get deployments -o wide'
      }
    }

    stage('Smoke') {
      steps {
        sh 'scripts/smoke.sh kind "$APP_URL"'
      }
    }

    stage('Load test') {
      when {
        expression { params.RUN_LOAD_TEST }
      }
      steps {
        sh 'scripts/load-test.sh kind "$APP_URL"'
      }
    }
  }

  post {
    always {
      archiveArtifacts artifacts: 'docs/testing/**', allowEmptyArchive: true
    }
  }
}
