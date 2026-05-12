# LocalDoc AI: Private, Offline, Professional AI Workstation

LocalDoc AI is a professional, production-grade desktop workstation designed for AI-driven development and research. Unlike cloud-based assistants, LocalDoc runs **100% locally** on your machine. It is filesystem-aware, retrieval-aware, and memory-aware—providing high-performance AI intelligence while keeping your data strictly private.

> [!NOTE]
> If screenshots do not appear, ensure the `assets` folder exists in the repository root.

---

<h2>Workspace Intelligence</h2>

<p align="center">
  <img src="./assets/workspace.png" width="100%" />
</p>

---

<h2>Documents & Semantic Indexing</h2>

<p align="center">
  <img src="./assets/documents.png" width="100%" />
</p>

---

<h2>Model Station</h2>

<p align="center">
  <img src="./assets/models.png" width="100%" />
</p>

---

## Core Capabilities

- **Offline-First Intelligence**: Fully functional without an internet connection.
- **Project Architecture Reasoning**: Understands complex codebases, recurring patterns, and architectural decisions.
- **Semantic Memory**: Persistent "coding memory" that remembers past decisions and workspace context.
- **Hybrid Retrieval**: Combines semantic vector search with keyword-based retrieval for precise knowledge extraction.
- **Native Hardware Acceleration**: Optimized for local GPUs via WebGPU and GGUF backends.
- **Zero-Data Leakage**: Your files never leave your device. No telemetry, no cloud logging.

## Tech Stack

- **Core**: React + TypeScript
- **Desktop Runtime**: [Tauri v2](https://tauri.app/) (Rust-based security and performance)
- **AI Engine**: `@runanywhere/web` (High-performance WASM/WebGPU inference)
- **Persistence**: IndexedDB (Dexie) for high-speed local vector storage
- **UI**: Modern dark aesthetic with Framer Motion animations

## Quick Start (Desktop)

```bash
# Install dependencies
npm install

# Run in development mode (Browser)
npm run dev

# Run as Desktop App (Tauri)
npm run tauri dev
```

## Architecture

LocalDoc is built on a strict **Platform Abstraction Layer** (`src/platform/`), ensuring that all filesystem and model management logic works seamlessly across both browser and native desktop environments.

```
src/
├── platform/         # Platform abstraction (Browser vs Tauri)
├── services/
│   ├── background/   # Indexing and FS Watchers
│   ├── models/       # GGUF Registry & Management
│   └── retrieval/    # Hybrid RAG Pipeline
└── features/         # UI Components (Chat, Docs, Models)
```

## Hardware Requirements

- **Browser**: Chrome/Edge (with WebGPU support)
- **Desktop**: Windows/macOS/Linux
- **Memory**: 8GB+ RAM recommended (depending on model size)
- **Storage**: ~500MB for application + space for local GGUF models

## Release Status

Current Version: **1.0.0-beta.1**

LocalDoc AI is currently in beta. We are actively hardening the platform for production-grade desktop workflows.

## License

MIT
