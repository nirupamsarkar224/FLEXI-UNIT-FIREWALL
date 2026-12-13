
#!/usr/bin/env bash

set -Eeuo pipefail

echo "FLEXI-UNIT-FIREWALL Linux Health Monitor"

timestamp="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

echo "Timestamp: $timestamp"

if command -v systemctl >/dev/null 2>&1; then
    echo
    echo "Service Health"

    for service in nftables apparmor auditd; do
        if systemctl is-active --quiet "$service"; then
            printf '%s: ACTIVE\n' "$service"
        else
            printf '%s: NOT ACTIVE\n' "$service"
        fi
    done
else
    echo "systemd unavailable"
fi

echo
echo "Kernel: $(uname -r)"
echo "Health inspection completed."
