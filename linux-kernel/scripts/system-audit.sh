
#!/usr/bin/env bash

# =====================================================
# FLEXI-UNIT-FIREWALL
# Linux Security Audit
# FILE 001
# =====================================================

set -Eeuo pipefail

readonly APP_NAME="FLEXI-UNIT-FIREWALL"
readonly VERSION="1.0.0"

log() {
    printf '[%s] %s\n' "$APP_NAME" "$1"
}

check_command() {
    if command -v "$1" >/dev/null 2>&1; then
        log "PASS: $1 is installed"
    else
        log "INFO: $1 is not installed"
    fi
}

check_root() {
    if [[ "$EUID" -eq 0 ]]; then
        log "PASS: Running with root privileges"
    else
        log "INFO: Running without root privileges"
    fi
}

check_os() {
    if [[ -r /etc/os-release ]]; then
        # shellcheck disable=SC1091
        source /etc/os-release
        log "Operating System: ${PRETTY_NAME:-Unknown}"
    else
        log "INFO: OS information unavailable"
    fi
}

check_kernel() {
    log "Kernel: $(uname -r)"
    log "Architecture: $(uname -m)"
}

check_firewall_tools() {
    check_command nft
    check_command iptables
    check_command ufw
}

check_network_tools() {
    check_command ip
    check_command ss
    check_command systemctl
}

check_updates() {
    if command -v apt-get >/dev/null 2>&1; then
        log "Package manager: APT"
    elif command -v dnf >/dev/null 2>&1; then
        log "Package manager: DNF"
    elif command -v pacman >/dev/null 2>&1; then
        log "Package manager: Pacman"
    else
        log "INFO: Unknown package manager"
    fi
}

main() {
    log "Starting Linux security audit"
    log "Version: $VERSION"

    check_root
    check_os
    check_kernel

    log "Checking firewall tools"
    check_firewall_tools

    log "Checking network tools"
    check_network_tools

    log "Checking package manager"
    check_updates

    log "Linux security audit completed"
}

main "$@"
