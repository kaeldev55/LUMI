
<!--
  LUMI | Official Repository README
  Brand: Midnight Navy / Deep Teal / Aqua / Mint
-->

![LUMI Banner](docs/assets/lumi-banner.jpg)

<div align="center">

# L U M I

### YOUR INTELLIGENT COMPANION INSIDE MINECRAFT

An intelligent companion designed to bring AI assistance, world awareness, and useful tools into Minecraft Bedrock.

<br>

![Minecraft Bedrock](https://img.shields.io/badge/Minecraft-Bedrock-38C9A5?style=flat-square&logo=minecraft&logoColor=white)
![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Backend-Node.js-43853D?style=flat-square&logo=nodedotjs&logoColor=white)
![Development](https://img.shields.io/badge/Status-Early%20Development-13B8A6?style=flat-square)

[Overview](#overview) · [Features](#core-experience) · [Architecture](#system-architecture) · [Roadmap](#development-roadmap) · [Getting Started](#getting-started)

</div>

---

<div align="center">

**A NEW WAY TO EXPERIENCE MINECRAFT**

Not just another chatbot. A companion built around the Minecraft experience.

</div>

## ◈ Overview

**LUMI** is an experimental AI companion project for Minecraft Bedrock Edition.

Its goal is to bring conversational AI, contextual assistance, world information, and useful tools into a unified experience.

Rather than treating every interaction as an isolated question, LUMI is being designed around a modular architecture that can process available context, understand supported game information, and respond through an intelligent assistant interface.

### ✦ Our Vision

We believe an in-game assistant should do more than answer questions.

It should be able to understand the information available to it, assist players with practical tasks, and provide useful responses based on the current context.

LUMI aims to explore that possibility through a combination of local addon capabilities and optional cloud-based AI.

### ✦ Design Principles

| Principle | Description |
|---|---|
| Context-aware | Use relevant and available information to improve responses. |
| Modular | Keep features independent and maintainable. |
| Local-first | Support local capabilities independently from cloud AI. |
| Transparent | Clearly distinguish verified information from unavailable data. |
| Player-focused | Prioritize practical assistance and accessibility. |
| Extensible | Allow future modules and explicitly integrated addons. |

---

## ◈ Core Experience

LUMI is organized into eight major modules.

Each module has its own responsibility and can evolve independently.

### 01 · Lumi Core

The foundation of the entire system.

- Module lifecycle management
- Event-driven communication
- Runtime diagnostics
- Configuration management
- Capability detection
- Internal service coordination

### 02 · Lumi Chat

The conversational interface between the player and LUMI.

- AI-assisted conversations
- Session-based interaction
- Context-aware responses
- Structured response handling
- Connection and error feedback

### 03 · World Awareness

The planned world-context layer.

- Player identity and information
- Position and dimension
- Health and hunger
- Inventory information
- Environment and weather
- Time and biome information
- Nearby entities

Actual availability depends on supported Minecraft APIs and verified integrations.

### 04 · Navigator

Navigation-related assistance.

- Structure discovery
- Waypoint support
- Navigation requests
- Position-based assistance
- Navigation state management

### 05 · Knowledge

The Minecraft knowledge layer.

- Vanilla Minecraft knowledge
- Supported game information
- Structured knowledge retrieval
- Explicitly integrated addon information

LUMI does not assume it can automatically inspect every installed addon.

### 06 · Actions

A controlled system for supported interactions.

- Registered actions
- Input validation
- Permission checks
- Execution results
- Error handling
- Controlled action lifecycle

AI may propose an action, but the addon must validate and execute it through the registered action system.

### 07 · Memory

A lightweight conversation context layer.

- Session-only memory
- Context tracking
- Temporary conversation state
- Session lifecycle management

### 08 · Settings & Connect

Configuration and connectivity.

- Assistant preferences
- Runtime configuration
- Connection state
- Cloud integration boundary
- Capability information

---

## ◈ System Architecture

LUMI is divided into three major layers.

| Layer | Responsibility |
|---|---|
| Minecraft Addon | Local runtime, supported game data, modules, and interface. |
| Backend | REST API, sessions, context validation, quotas, and provider management. |
| AI Provider | External language-model processing through the backend adapter. |

### System Flow

```text
                    PLAYER
                       |
                       v
             +-------------------+
             |   LUMI INTERFACE  |
             +-------------------+
                       |
                       v
             +-------------------+
             |     LUMI CORE     |
             +-------------------+
                       |
          +------------+------------+
          |            |            |
          v            v            v
      WORLD DATA    ACTIONS      EVENTS
          |            |            |
          +------------+------------+
                       |
                       :
              CLOUD TRANSPORT
              NOT YET VALIDATED
                       :
                       v
             +-------------------+
             |    BACKEND API    |
             +-------------------+
                       |
          +------------+------------+
          |            |            |
          v            v            v
       SESSION      CONTEXT      PROVIDER
                                    |
                                    v
                              EXTERNAL AI
```

### Platform Boundary

An important technical limitation affects the project's cloud architecture.

`@minecraft/server-net` is not available to ordinary Minecraft Android client addons. Therefore, LUMI cannot assume that its Behavior Pack can directly send HTTP requests to the backend.

A compatible communication method must be established and tested before cloud integration can be considered functional.

---

## ◈ Current Development Status

LUMI is currently focused on building reliable foundations before implementing the complete assistant experience.

| Component | Status |
|---|---|
| Backend Foundation v0.1 | Implemented |
| Addon Core | Implemented |
| Module Registry | Implemented |
| Event Bus | Implemented |
| Platform Detection | Implemented |
| Player Identity | Runtime foundation |
| Player Snapshot | Runtime foundation |
| Player Vitals Service | Implemented, source-injected |
| Player Inventory Service | Implemented, source-injected |
| World Environment Contract | Implemented |
| World Environment Service | Implemented, source-injected |
| World Runtime Adapter | Implemented, source-injected |
| Android Cloud Transport | Not validated |
| Floating Assistant Overlay | Not validated |
| Full Gameplay Testing | Not completed |

### Status Definitions

- **Implemented:** Code and corresponding foundation exist.
- **Source-injected:** The service receives data through an injected source rather than a proven live Minecraft integration.
- **Runtime foundation:** A runtime integration foundation exists, but broader gameplay behavior still requires testing.
- **Not validated:** No successful implementation or test is being claimed.

---

## ◈ Development Roadmap

The development plan is organized into nine major phases.

| Phase | Name | Status |
|---|---|---|
| 15A | Integration Readiness | In Progress |
| 15B | Addon Foundation | Planned |
| 15C | LUMI Interface | Planned |
| 15D | World Awareness | Planned |
| 15E | Local Action System | Planned |
| 15F | Cloud Integration | Planned |
| 15G | AI Knowledge System | Planned |
| 15H | Memory & Settings | Planned |
| 15I | Final Integration & Testing | Planned |

<details>
<summary><strong>View Phase 15A Progress</strong></summary>

### 15A · Integration Readiness

| Subphase | Description | Status |
|---|---|---|
| 15A.1 | Integration Readiness | Complete |
| 15A.2 | Addon Foundation | Complete |
| 15A.3 | Platform Foundation | Complete |
| 15A.4 | Player Data Foundation | Complete |
| 15A.5 | World Data Foundation | In Progress |

Current work focuses on establishing reliable addon foundations, runtime capability detection, and verified data services.

</details>

---

## ◈ Technology Stack

| Technology | Purpose |
|---|---|
| TypeScript | Main development language |
| JavaScript | Behavior Pack runtime output |
| Minecraft Script API | Minecraft integration |
| Node.js | Backend runtime |
| Express | REST API |
| npm Workspaces | Monorepo management |
| GitHub Actions | Automated build and testing |

---

## ◈ Repository Structure

```text
LUMI/
│
├── .github/
│   └── workflows/
│
├── addon/
│   └── behavior_pack/
│       ├── src/
│       │   ├── core/
│       │   ├── player/
│       │   ├── platform/
│       │   └── world/
│       │
│       ├── tests/
│       ├── manifest.json
│       └── package.json
│
├── backend/
│   ├── src/
│   ├── tests/
│   └── package.json
│
├── docs/
│   └── assets/
│       └── lumi-banner.png
│
├── package.json
├── package-lock.json
└── README.md
```

---

## ◈ Getting Started

### Requirements

- Node.js 22 or newer
- npm
- Git

### 01 · Clone the Repository

```bash
git clone https://github.com/kaeldev55/LUMI.git
cd LUMI
```

### 02 · Install Dependencies

```bash
npm install
```

### 03 · Build

```bash
npm run build
```

### 04 · Type Check

```bash
npm run typecheck
```

### 05 · Run Tests

```bash
npm test
```

These commands use the configured npm workspace scripts for the backend and Behavior Pack.

---

## ◈ Security & Privacy

Security is part of LUMI's architecture from the beginning.

Current development principles include:

- No static private API secret embedded in a publicly distributed addon.
- Backend-side provider configuration.
- Request validation and structured error handling.
- Rate limiting and usage quotas.
- Session-based context management.
- Registered actions instead of arbitrary code execution.

### Current Security Limitations

The current backend foundation uses in-memory session, context, and quota storage.

This means:

- Stored records are lost when the backend restarts.
- Data is not shared between multiple backend instances.
- Client-provided identifiers are not authentication credentials.
- Client identifiers can be changed or spoofed.

These limitations must be addressed before a wider public release.

---

## ◈ Platform Compatibility

| Environment | Target |
|---|---|
| Minecraft Bedrock | 1.26.50 minimum target |
| Android | Primary client target |
| Single-player | Primary gameplay target |
| Dedicated Server | Not required by project direction |
| Cloud AI | Pending transport validation |

Platform compatibility does not automatically guarantee that every feature is functional on every supported version.

---

## ◈ Contributing

LUMI is developed around modularity, maintainability, and verified functionality.

Contributions should follow these principles:

1. Keep modules separated by responsibility.
2. Use TypeScript types for public interfaces.
3. Add tests for new services and validation logic.
4. Avoid claiming runtime support without verified testing.
5. Preserve platform capability boundaries.
6. Keep documentation aligned with actual implementation.

### Bug Reports

Useful bug reports should include:

- Minecraft version
- Android version, when relevant
- Reproduction steps
- Expected behavior
- Actual behavior
- Relevant error messages

---

## ◈ Frequently Asked Questions

<details>
<summary><strong>Is LUMI a Minecraft server plugin?</strong></summary>

No. LUMI is being developed as a Minecraft Bedrock addon with a separate backend service.

</details>

<details>
<summary><strong>Does LUMI require a dedicated server?</strong></summary>

No. The primary target is Minecraft Bedrock single-player on Android.

</details>

<details>
<summary><strong>Can LUMI work offline?</strong></summary>

The architecture is designed to support local capabilities independently from cloud AI. Actual offline functionality depends on which local modules have been implemented and integrated.

</details>

<details>
<summary><strong>Can LUMI read every installed addon?</strong></summary>

No. LUMI only intends to access information exposed through supported APIs or explicitly integrated addons.

</details>

<details>
<summary><strong>Is cloud AI already working inside Minecraft Android?</strong></summary>

Not yet validated. A compatible communication method between the addon and backend must be established first.

</details>

---

<div align="center">

## ✦ THE JOURNEY IS JUST BEGINNING

**Built with curiosity. Developed with purpose.**

LUMI is an ongoing experimental project exploring a more contextual and intelligent Minecraft Bedrock experience.

<br>

[![Explore Repository](https://img.shields.io/badge/EXPLORE-LUMI%20REPOSITORY-103B3B?style=for-the-badge&logo=github&logoColor=white)](https://github.com/kaeldev55/LUMI)

<br>

<sub>© 2026 LUMI Project · Open Development</sub>

</div>
