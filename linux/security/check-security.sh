
#!/usr/bin/env bash

set -Eeuo pipefail

echo "======================================"
echo " FLEXI-UNIT-FIREWALL"
echo " Linux Security Inspector"
echo " Founder: MR. NIRUPAM SARKAR"
echo "======================================"

check_command() {
    local command_name="$1"

    if command -v "$command_name" >/dev/null 2>&1; then
        echo "[AVAILABLE] $command_name"
    else
        echo "[NOT FOUND] $command_name"
    fi
}

check_service() {
    local service_name="$1"

    if ! command -v systemctl >/dev/null 2>&1; then
        echo "[UNKNOWN] systemctl unavailable"
        return
    fi

    if systemctl is-active --quiet "$service_name"; then
        echo "[ACTIVE] $service_name"
    else
        echo "[INACTIVE] $service_name"
    fi
}

echo
echo "[1] Operating System"

if [ -r /etc/os-release ]; then
    . /etc/os-release
    echo "OS: ${PRETTY_NAME:-Unknown}"
else
    echo "OS information unavailable"
fi

echo
echo "[2] Security Tools"

check_command nft
check_command aa-status
check_command auditctl
check_command systemctl

echo
echo "[3] Security Services"

check_service nftables
check_service apparmor
check_service auditd

echo
echo "[4] Kernel"

uname -r

echo
echo "[5] Firewall Information"

if command -v nft >/dev/null 2>&1; then
    nft --version
else
    echo "nftables unavailable"
fi

echo
echo "======================================"
echo "Inspection completed."
echo "No system configuration was changed."
echo "======================================"
