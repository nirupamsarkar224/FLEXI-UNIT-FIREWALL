
#!/usr/bin/env bash

set -Eeuo pipefail

echo "FLEXI-UNIT-FIREWALL Audit Status"

if ! command -v auditctl >/dev/null 2>&1; then
    echo "auditd tools are not installed."
    exit 0
fi

if auditctl -s; then
    echo
    echo "Audit status retrieved."
else
    echo "Audit status unavailable."
    exit 1
fi
