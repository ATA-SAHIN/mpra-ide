#!/usr/bin/env bash

set -e

if [[ "$OSTYPE" == "darwin"* ]]; then
	realpath() { [[ $1 = /* ]] && echo "$1" || echo "$PWD/${1#./}"; }
	ROOT=$(dirname "$(dirname "$(realpath "$0")")")
else
	ROOT=$(dirname "$(dirname "$(readlink -f $0)")")
	# If the script is running in Docker using the WSL2 engine, powershell.exe won't exist
	if grep -qi Microsoft /proc/version && type powershell.exe > /dev/null 2>&1; then
		IN_WSL=true
	fi
fi

# =============================================================================
# Kale IDE — Pre-flight Memory Guard & OOM Protection
# =============================================================================
KALE_MIN_MEMORY_MB=${KALE_MIN_MEMORY_MB:-3072}      # Min 3 GB available
KALE_NODE_MAX_OLD_SPACE=${KALE_NODE_MAX_OLD_SPACE:-4096}  # Node.js heap limit (MB)
KALE_SKIP_MEMCHECK=${KALE_SKIP_MEMCHECK:-0}          # Set to 1 to skip
KALE_AUTO_CLEANUP=${KALE_AUTO_CLEANUP:-1}             # Auto-stop heavy services
SERVICE_MANAGER="$ROOT/scripts/kale-service-manager.sh"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

get_mem_available_mb() {
	awk '/MemAvailable/ {printf "%d", $2/1024}' /proc/meminfo
}

kale_preflight() {
	if [[ "$KALE_SKIP_MEMCHECK" == "1" ]]; then
		return 0
	fi

	local avail=$(get_mem_available_mb)

	echo -e "${CYAN}╔══════════════════════════════════════════════════╗${NC}"
	echo -e "${CYAN}║${NC}  ${CYAN}Kale IDE — Pre-flight Check${NC}"
	echo -e "${CYAN}║${NC}  RAM Available: ${avail} MB (minimum: ${KALE_MIN_MEMORY_MB} MB)"
	echo -e "${CYAN}╚══════════════════════════════════════════════════╝${NC}"

	if [[ "$avail" -lt "$KALE_MIN_MEMORY_MB" ]]; then
		echo -e "${YELLOW}[WARN]${NC} Yetersiz bellek: ${avail} MB < ${KALE_MIN_MEMORY_MB} MB"

		if [[ "$KALE_AUTO_CLEANUP" == "1" ]] && [[ -x "$SERVICE_MANAGER" ]]; then
			echo -e "${CYAN}[INFO]${NC} Ağır servisler durduruluyor..."
			"$SERVICE_MANAGER" stop
			sleep 2
			avail=$(get_mem_available_mb)
			echo -e "${CYAN}[INFO]${NC} Temizlik sonrası: ${avail} MB kullanılabilir"
		fi

		# Re-check after cleanup
		avail=$(get_mem_available_mb)
		if [[ "$avail" -lt "$KALE_MIN_MEMORY_MB" ]]; then
			echo -e "${RED}[CRIT]${NC} Hâlâ yetersiz bellek: ${avail} MB"
			echo -e "${YELLOW}       Firefox sekmelerini kapatmayı veya KALE_SKIP_MEMCHECK=1 ile zorla başlatmayı deneyin.${NC}"
			read -p "Yine de devam edilsin mi? [e/H]: " -r
			if [[ ! "$REPLY" =~ ^[Ee]$ ]]; then
				echo "İptal edildi."
				exit 1
			fi
		fi
	fi

	echo -e "${GREEN}[  OK]${NC} Bellek kontrolü geçti (${avail} MB boş)"
}

kale_setup_oom_protection() {
	# Protect Kale main process from OOM killer after launch
	# Lower oom_score_adj = less likely to be killed
	# -500 is moderate protection (not -1000 which is total immunity)
	if [[ -w /proc/self/oom_score_adj ]]; then
		echo -500 > /proc/self/oom_score_adj 2>/dev/null || true
	fi
}

kale_restore_services() {
	if [[ "$KALE_AUTO_CLEANUP" == "1" ]] && [[ -x "$SERVICE_MANAGER" ]]; then
		echo -e "${CYAN}[INFO]${NC} Servisler geri yükleniyor..."
		"$SERVICE_MANAGER" start || true
	fi
}

# Run pre-flight on Linux
if [[ "$OSTYPE" != "darwin"* ]] && [[ -z "$IN_WSL" ]]; then
	kale_preflight
fi

# =============================================================================

function code() {
	cd "$ROOT"

	if [[ "$OSTYPE" == "darwin"* ]]; then
		NAME=`node -p "require('./product.json').nameLong"`
		EXE_NAME=`node -p "require('./product.json').nameShort"`
		CODE="./.build/electron/$NAME.app/Contents/MacOS/$EXE_NAME"
	else
		NAME=`node -p "require('./product.json').applicationName"`
		CODE=".build/electron/$NAME"
	fi

	# Get electron, compile, built-in extensions
	if [[ -z "${VSCODE_SKIP_PRELAUNCH}" ]]; then
		node build/lib/preLaunch.ts
	fi

	# Manage built-in extensions
	if [[ "$1" == "--builtin" ]]; then
		exec "$CODE" build/builtin
		return
	fi

	# Configuration
	export NODE_ENV=development
	export VSCODE_DEV=1
	export VSCODE_CLI=1
	export ELECTRON_ENABLE_STACK_DUMPING=1
	export ELECTRON_ENABLE_LOGGING=1

	# ---- Kale Memory Limits ----
	# Limit Node.js/V8 heap to prevent unbounded memory growth
	export NODE_OPTIONS="--max-old-space-size=${KALE_NODE_MAX_OLD_SPACE}"
	# Limit shared process and extension host heaps
	export VSCODE_MAIN_NODE_OPTIONS="--max-old-space-size=${KALE_NODE_MAX_OLD_SPACE}"

	DISABLE_TEST_EXTENSION="--disable-extension=vscode.vscode-api-tests"
	if [[ "$@" == *"--extensionTestsPath"* ]]; then
		DISABLE_TEST_EXTENSION=""
	fi

	# OOM protection
	kale_setup_oom_protection

	# Restore services on exit (trap ensures cleanup even on crash)
	trap kale_restore_services EXIT

	# Launch Code
	exec "$CODE" . $DISABLE_TEST_EXTENSION "$@"
}

function code-wsl()
{
	HOST_IP=$(echo "" | powershell.exe -noprofile -Command "& {(Get-NetIPAddress | Where-Object {\$_.InterfaceAlias -like '*WSL*' -and \$_.AddressFamily -eq 'IPv4'}).IPAddress | Write-Host -NoNewline}")
	export DISPLAY="$HOST_IP:0"

	# in a wsl shell
	ELECTRON="$ROOT/.build/electron/Code - OSS.exe"
	if [ -f "$ELECTRON"  ]; then
		local CWD=$(pwd)
		cd $ROOT
		export WSLENV=ELECTRON_RUN_AS_NODE/w:VSCODE_DEV/w:$WSLENV
		local WSL_EXT_ID="ms-vscode-remote.remote-wsl"
		local WSL_EXT_WLOC=$(echo "" | VSCODE_DEV=1 ELECTRON_RUN_AS_NODE=1 "$ROOT/.build/electron/Code - OSS.exe" "out/cli.js" --locate-extension $WSL_EXT_ID)
		cd $CWD
		if [ -n "$WSL_EXT_WLOC" ]; then
			# replace \r\n with \n in WSL_EXT_WLOC
			local WSL_CODE=$(wslpath -u "${WSL_EXT_WLOC%%[[:cntrl:]]}")/scripts/wslCode-dev.sh
			$WSL_CODE "$ROOT" "$@"
			exit $?
		else
			echo "Remote WSL not installed, trying to run VSCode in WSL."
		fi
	fi
}

if [ "$IN_WSL" == "true" ] && [ -z "$DISPLAY" ]; then
	code-wsl "$@"
elif [ -f /mnt/wslg/versions.txt ]; then
	code --disable-gpu "$@"
elif [ -f /.dockerenv ]; then
	# Workaround for https://bugs.chromium.org/p/chromium/issues/detail?id=1263267
	# Chromium does not release shared memory when streaming scripts
	# which might exhaust the available resources in the container environment
	# leading to failed script loading.
	code --disable-dev-shm-usage "$@"
else
	code "$@"
fi

exit $?
