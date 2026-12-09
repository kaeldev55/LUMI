# ✦ LUMI

### Your Intelligent Companion Inside Minecraft.

<p align="center">
  An AI-powered companion built for Minecraft Bedrock Edition.
  <br>
  Understand your world. Get assistance. Play smarter.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/STATUS-EARLY_DEVELOPMENT-d6a77a?style=for-the-badge" />
  <img src="https://img.shields.io/badge/PLATFORM-BEDROCK-4c9b83?style=for-the-badge" />
  <img src="https://img.shields.io/badge/LANGUAGE-TYPESCRIPT-3178C6?style=for-the-badge" />
</p>

---

## ✦ Overview

**LUMI** is an AI-powered companion designed for Minecraft Bedrock Edition.

More than just a chatbot, LUMI aims to understand available world context, provide intelligent assistance, help players navigate their worlds, and interact with approved in-game systems.

## ✦ Our Vision

> Make AI a natural part of the Minecraft experience.

LUMI is designed to become an intelligent companion that helps players understand, explore, and interact with their Minecraft worlds.

## ✦ Core Modules

| Module | Description |
|:--|:--|
| Lumi Chat | AI-powered conversations |
| Lumi World | Player and world awareness |
| Lumi Knowledge | Minecraft knowledge engine |
| Lumi Navigator | Navigation and waypoint assistance |
| Lumi Actions | Approved in-game actions |
| Lumi Memory | Session-based memory |
| Lumi Settings | Assistant configuration |
| Lumi Connect | Compatible addon integration |

## ✦ Technology Stack

| Technology | Purpose |
|:--|:--|
| TypeScript | Main development language |
| Minecraft Bedrock Script API | In-game functionality |
| Node.js | Backend runtime |
| REST API | Client-backend communication |
| GitHub Actions | Automated workflows |

## ✦ Architecture

```text
┌──────────────────────────┐
│    Minecraft Bedrock     │
└────────────┬─────────────┘
             │
┌────────────▼─────────────┐
│       LUMI Addon         │
│   Behavior + Resource    │
└────────────┬─────────────┘
             │
┌────────────▼─────────────┐
│    Connection Layer      │
└────────────┬─────────────┘
             │
┌────────────▼─────────────┐
│      LUMI Backend        │
└────────────┬─────────────┘
             │
┌────────────▼─────────────┐
│      AI Provider         │
└──────────────────────────┘
