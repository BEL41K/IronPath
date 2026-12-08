#!/usr/bin/env bash
# Checks that the host has every tool IronPath needs. Prints what is missing and how to install it.
# Works on Arch Linux (pacman/yay) and on Windows via Git Bash (winget).
set -u

REQUIRED_NODE_MAJOR=22
missing=0

os="linux"
case "$(uname -s)" in
  MINGW* | MSYS* | CYGWIN*) os="windows" ;;
esac

ok() { printf '  \033[32mOK\033[0m    %-10s %s\n' "$1" "$2"; }
bad() {
  printf '  \033[31mFAIL\033[0m  %-10s %s\n' "$1" "$2"
  printf '        install: %s\n' "$3"
  missing=$((missing + 1))
}

hint() {
  # $1 = arch hint, $2 = windows hint
  if [ "$os" = "windows" ]; then echo "$2"; else echo "$1"; fi
}

check_cmd() {
  # $1 = command, $2 = version command, $3 = arch hint, $4 = windows hint
  if command -v "$1" > /dev/null 2>&1; then
    ok "$1" "$(eval "$2" 2>/dev/null | head -n1)"
  else
    bad "$1" "not found" "$(hint "$3" "$4")"
  fi
}

echo "IronPath env-check (host: $os)"

check_cmd git "git --version" "sudo pacman -S git" "winget install Git.Git"
check_cmd docker "docker --version" "sudo pacman -S docker docker-compose docker-buildx" "winget install Docker.DockerDesktop"

if command -v docker > /dev/null 2>&1; then
  if docker compose version > /dev/null 2>&1; then
    ok "compose" "$(docker compose version --short 2>/dev/null)"
  else
    bad "compose" "docker compose plugin not found" "$(hint 'sudo pacman -S docker-compose' 'ships with Docker Desktop')"
  fi
  if docker info > /dev/null 2>&1; then
    ok "dockerd" "daemon is running ($(docker info --format '{{.OperatingSystem}}' 2>/dev/null))"
  else
    bad "dockerd" "daemon is not reachable" "$(hint 'sudo systemctl enable --now docker && sudo usermod -aG docker $USER' 'start Docker Desktop (WSL2 backend)')"
  fi
fi

check_cmd kind "kind version" "yay -S kind-bin" "winget install Kubernetes.kind"
check_cmd kubectl "kubectl version --client 2>/dev/null | head -n1" "sudo pacman -S kubectl" "winget install Kubernetes.kubectl"
check_cmd jq "jq --version" "sudo pacman -S jq" "winget install jqlang.jq"
check_cmd make "make --version" "sudo pacman -S make" "winget install ezwinports.make"
check_cmd curl "curl --version" "sudo pacman -S curl" "ships with Git for Windows"

if command -v node > /dev/null 2>&1; then
  node_ver="$(node --version)"
  node_major="$(echo "$node_ver" | sed -E 's/^v([0-9]+).*/\1/')"
  if [ "$node_major" -ge "$REQUIRED_NODE_MAJOR" ]; then
    ok node "$node_ver"
  else
    bad node "$node_ver (need >= $REQUIRED_NODE_MAJOR)" "$(hint 'sudo pacman -S nodejs-lts-jod npm' 'winget install OpenJS.NodeJS.22')"
  fi
else
  bad node "not found" "$(hint 'sudo pacman -S nodejs-lts-jod npm' 'winget install OpenJS.NodeJS.22')"
fi
check_cmd npm "npm --version" "sudo pacman -S npm" "ships with Node.js"

echo
if [ "$missing" -eq 0 ]; then
  echo "All good: environment is ready."
  exit 0
fi
echo "Missing or broken: $missing item(s). Install them and re-run 'make env-check' (or 'bash scripts/env-check.sh')."
exit 1
