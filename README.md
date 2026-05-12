<<<<<<< HEAD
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
=======
# LocalDoc AI

> Offline-first AI Workspace for Code, Knowledge, and Semantic Memory.

LocalDoc AI is a privacy-first AI workstation that runs entirely on your device.  
It combines local LLMs, semantic retrieval, architecture-aware indexing, and persistent workspace memory into a single developer-focused platform.

No cloud inference.  
No external APIs.  
Your files never leave your machine.

---

## ✨ Features

### 🧠 Local-First AI
- Fully offline AI inference
- WebGPU + WASM acceleration
- GGUF model support
- Browser + Desktop (Tauri) support
- No API keys required

---

### 📂 Workspace Intelligence
Index entire codebases and knowledge folders locally.

- Semantic code search
- Architecture-aware retrieval
- Dependency tracking
- Workspace maps
- Incremental indexing
- Real-time filesystem watchers

---

### 🧬 Persistent Semantic Memory
LocalDoc remembers your:
- documents
- code
- architectural decisions
- notes
- previous conversations

Everything becomes searchable semantic memory.

---

### 🔎 Hybrid RAG Engine
Advanced retrieval pipeline combining:
- Dense vector similarity
- TF-IDF sparse search
- Symbol-aware boosting
- Filepath-aware ranking
- Semantic conversation memory

All fully local.

---

### ⚡ Developer Workstation Features
- Ctrl + K global command palette
- Architecture inspector
- Prompt library
- Knowledge assets
- Workspace recovery tools
- Background indexing
- Diagnostics panel
- Native filesystem integration

---

# 📸 Screenshots

## Workspace Intelligence

![Workspace](./assets/workspace.png)

---

## Documents & Semantic Indexing

![Documents](./assets/documents.png)

---

## Model Station

![Models](./assets/models.png)

---

# 🏗 Core Architecture

```txt
Local Filesystem
      ↓
Incremental Indexing
      ↓
Code & Document Chunking
      ↓
Local Embeddings (ONNX)
      ↓
Hybrid Retrieval Engine
      ↓
Workspace Semantic Memory
      ↓
Local LLM Context Injection
      ↓
Streaming AI Responses
```

---

# 🛠 Tech Stack

## Frontend
- React
- TypeScript
- Vite
- TailwindCSS v4
- shadcn/ui
- Framer Motion

## AI & Retrieval
- @runanywhere/web
- Xenova Transformers
- ONNX Runtime Web
- Local GGUF Models
- Hybrid RAG Pipeline

## Storage
- IndexedDB (Dexie)
- Binary Float32 Embeddings
- OPFS Cache

## Desktop
- Tauri v2
- Native Filesystem APIs
- Native Notifications
- Filesystem Watchers

---

# 🚀 Key Capabilities

| Feature | Status |
|---|---|
| Offline LLM Chat | ✅ |
| Vision AI | ✅ |
| Voice Pipeline | ✅ |
| Semantic RAG | ✅ |
| Persistent Memory | ✅ |
| Codebase Indexing | ✅ |
| Architecture Mapping | ✅ |
| Local GGUF Support | ✅ |
| Desktop App (Tauri) | ✅ |
| Filesystem Watchers | ✅ |

---

# ⚙ Installation

## Web Version
>>>>>>> a5bdf1ae7af9c9b0a1ca0a1f866a831a8bea7ac7

```bash
# Install dependencies
npm install

# Run in development mode (Browser)
npm run dev

# Run as Desktop App (Tauri)
npm run tauri dev
```

<<<<<<< HEAD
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
=======
Open:

```bash
http://localhost:5173
```

---

## 🖥 Desktop Version (Tauri)

### Requirements
- Rust
- Node.js 18+
- Tauri CLI

### Run

```bash
npm install
npm run tauri dev
```

---

# 🧩 Local Model Support

LocalDoc AI supports:
- GGUF models
- Ollama model folders
- LM Studio model directories
- ONNX embedding models

Supported workloads:
- LLM
- Vision
- STT
- TTS
- VAD

---

# 🧠 What Makes LocalDoc Different?

Unlike cloud AI tools, LocalDoc creates a fully local semantic workspace.

It understands:
- your files
- your architecture
- your conversations
- your project structure
- your historical decisions

Everything stays private and runs on your machine.

---

# 📂 Project Structure

```txt
src/
├── app/
├── features/
│   ├── chat/
│   ├── documents/
│   ├── prompts/
│   ├── models/
│   ├── settings/
│   └── onboarding/
├── services/
├── shared/
├── platform/
├── workers/
├── store/
└── styles/

src-tauri/
├── capabilities/
├── src/
└── tauri.conf.json
```

---

# 🔥 Example Workflows

### Semantic Code Search
Ask:
```txt
Where is the authentication flow implemented?
```

LocalDoc:
- indexes your codebase
- retrieves relevant files
- understands dependencies
- explains architecture locally

---

### Workspace Intelligence
Ask:
```txt
Explain the architecture of this project.
```

LocalDoc:
- analyzes indexed files
- identifies hotspots
- summarizes structure
- references semantic memory

---

### Knowledge Workspace
Upload:
- PDFs
- Markdown notes
- TXT files
- Entire folders

Then ask questions naturally across all your documents.

---

# 🧪 Development

```bash
npm run dev
npm run build
```

---

# 📦 Build Desktop App

```bash
npm run tauri build
```

---

# 🛣 Roadmap

## Planned
- Multi-agent workflows
- Native GPU acceleration
- Graph-based architecture visualization
- Plugin ecosystem
- Fine-tuning support
- Collaborative local workspaces

---

# 🔒 Privacy Philosophy

LocalDoc AI is designed around one principle:

> Your AI workspace should belong entirely to you.

Your:
- code
- documents
- conversations
- architecture decisions
- semantic memory

remain local and private.

---

# 🤝 Contributing

Contributions are welcome.

```bash
git clone https://github.com/harshhatela/localdoc.git
cd localdoc
npm install
npm run dev
```

---

# 📄 License
>>>>>>> a5bdf1ae7af9c9b0a1ca0a1f866a831a8bea7ac7

MIT

---

# 🙌 Acknowledgements

Built with:
- RunAnywhere SDK
- llama.cpp
- whisper.cpp
- sherpa-onnx
- Xenova Transformers
- Tauri
- React
- TailwindCSS
- shadcn/ui
