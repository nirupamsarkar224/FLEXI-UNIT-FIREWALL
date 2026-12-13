# FLEXI-UNIT-FIREWALL

### Standalone Kotlin Android Firewall

**Dynamic Network Access Management Across Multiple Companies, Properties, and Units.**

---

## Project Founder

**Founder & Architect: MR. NIRUPAM SARKAR**

FLEXI-UNIT-FIREWALL is founded and architected by MR. NIRUPAM SARKAR.

---

## Project Overview

FLEXI-UNIT-FIREWALL is a standalone Kotlin-based Android Firewall project designed to manage dynamic network access rules across multiple companies, properties, and units.

The system is intended to provide structured network access management, policy enforcement, device-level network protection, and centralized security administration.

### Management Structure

```text
Company
 └── Property
      └── Unit
           └── Network Access Rules
```

Each company, property, and unit can have its own configurable network access policies.

## Core Objectives

- Multi-company network management.
- Property-based access control.
- Unit-level dynamic firewall rules.
- Android VPN-based network enforcement.
- Centralized security administration.
- Device and network visibility.
- Policy-based access management.
- Extensible security architecture.

## Technology Stack

| Component | Technology |
|---|---|
| Android Application | Kotlin |
| Android Network Enforcement | Android VPNService |
| Local Database | Room / SQLite |
| Backend Control Plane | Node.js / TypeScript |
| Central Database | PostgreSQL |
| Web Dashboard | HTML / CSS / JavaScript |
| Linux Network Perimeter | eBPF / XDP / nftables |

## Seven-Layer Security Architecture

1. Network & Kernel Perimeter
2. Traffic & WAF Guard
3. Identity & Zero-Trust IAM
4. Cryptographic & Data Privacy
5. Host & Container Isolation
6. Active Deception & Honeypot
7. Threat Telemetry & Legal Forensics

These layers represent the planned security architecture. Individual components will be implemented and validated separately.

## Dynamic Network Access Management

The planned policy engine will support:

- Company-specific network policies.
- Property-specific access rules.
- Unit-level permissions.
- Configurable allow and deny decisions.
- Protocol and port-based policies.
- Centralized policy administration.

## Android Firewall

The Android application is planned to use Android `VpnService` for device-level network traffic handling and policy enforcement.

The Android enforcement engine and Linux eBPF/XDP perimeter are separate components with separate responsibilities.

## Backend & Database

The backend control plane is planned to provide:

- Authentication and authorization.
- Company, property, and unit management.
- Firewall policy management.
- Security event collection.
- Centralized administration.

PostgreSQL is the planned central database, while Room/SQLite is intended for local Android application data.

## Repository Structure

The following is the intended project structure and will be updated as implementation progresses.

```text
FLEXI-UNIT-FIREWALL/
│
├── android/
│   └── Kotlin Firewall Application
│
├── backend/
│   └── Node.js TypeScript Control Plane
│
├── dashboard/
│   └── Web Administration Dashboard
│
├── database/
│   └── PostgreSQL Migrations
│
├── linux/
│   └── eBPF XDP and nftables Components
│
├── docs/
│   └── Architecture and Security Documentation
│
└── README.md
```

## Development Status

**Project Status: In Development**

Planned development milestones:

- [ ] Android application foundation.
- [ ] Kotlin firewall policy engine.
- [ ] Android VPNService integration.
- [ ] Company, Property, and Unit management.
- [ ] Backend API implementation.
- [ ] PostgreSQL integration.
- [ ] Web dashboard integration.
- [ ] Linux network perimeter integration.
- [ ] Seven-layer security implementation.
- [ ] Security testing and validation.

## Security Principles

- Default-deny policy design where appropriate.
- Least-privilege access.
- Secure authentication and authorization.
- Input validation.
- Encrypted communication.
- Auditable security events.
- Separation of enforcement and management components.

## Important Notice

FLEXI-UNIT-FIREWALL is an actively developing project. The architecture and planned features described in this README do not imply that every component is already implemented or production-ready.

Each component must undergo implementation, integration, and security validation before being considered operational.

## Repository

GitHub: https://github.com/nirupamsarkar224/FLEXI-UNIT-FIREWALL

---

**FLEXI-UNIT-FIREWALL**  
*Founded & Architected by MR. NIRUPAM SARKAR*

*Building structured, scalable, and policy-driven network security.*
