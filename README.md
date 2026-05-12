# LocalDoc AI: Private, Offline, Professional AI Workstation

LocalDoc AI is a professional, production-grade desktop workstation designed for AI-driven development and research. It combines local LLMs, semantic retrieval, architecture-aware indexing, and persistent workspace memory into a single developer-focused platform.

Unlike cloud-based assistants, LocalDoc runs **100% locally** on your machine. It is filesystem-aware, retrieval-aware, and memory-aware—providing high-performance AI intelligence while keeping your data strictly private.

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

## ✨ Features

### 🧠 Local-First AI
- Fully offline AI inference
- WebGPU + WASM acceleration
- GGUF model support
- Browser + Desktop (Tauri) support
- No API keys required

### 📂 Workspace Intelligence
- Semantic code search
- Architecture-aware retrieval
- Dependency tracking
- Workspace maps
- Incremental indexing
- Real-time filesystem watchers

### 🧬 Persistent Semantic Memory
- Persistent indexing of documents, code, and architectural decisions.
- Remembers previous conversations and historical decisions for context injection.

### ⚡ Developer Tools
- Ctrl + K global command palette
- Architecture inspector
- Prompt library
- Workspace recovery tools

---

## 🏗 Core Architecture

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

## 🛠 Tech Stack

- **Frontend**: React, TypeScript, TailwindCSS v4, shadcn/ui, Framer Motion
- **AI & Retrieval**: @runanywhere/web, Xenova Transformers, ONNX Runtime Web, Local GGUF Models
- **Storage**: IndexedDB (Dexie), Binary Float32 Embeddings, OPFS Cache
- **Desktop**: Tauri v2, Native Filesystem APIs, Filesystem Watchers

---

## 🚀 Key Capabilities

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

## ⚙ Installation

### Requirements
- Node.js 18+
- Rust (for Desktop Version)
- Tauri CLI (for Desktop Version)

### Quick Start

```bash
# Install dependencies
npm install

# Run in development mode (Browser)
npm run dev

# Run as Desktop App (Tauri)
npm run tauri dev
```

---

## 🖥 Platform Support

- **Browser**: Chrome/Edge (with WebGPU support)
- **Desktop**: Windows/macOS/Linux via Tauri

---

## 📂 Project Structure

```txt
src/
├── app/              # Root entry & Layout
├── features/         # Modular features (Chat, Docs, Models, etc.)
├── services/         # Core logic (Retrieval, Background, Indexing)
├── shared/           # Common components & hooks
├── platform/         # Platform Abstraction Layer (Browser vs Tauri)
├── store/            # State Management
└── workers/          # Web Workers for AI inference
```

---

## 🛣 Roadmap

- [ ] Multi-agent workflows
- [ ] Native GPU acceleration improvements
- [ ] Graph-based architecture visualization
- [ ] Plugin ecosystem
- [ ] Fine-tuning support

---

## 🔒 Privacy Philosophy

> Your AI workspace should belong entirely to you.

Your code, documents, conversations, and architectural decisions remain local and private. No telemetry, no cloud logging.

---

## 🤝 Contributing

Contributions are welcome.

```bash
git clone https://github.com/harshhatela/localdoc.git
cd localdoc
npm install
npm run dev
```

---

## 📄 License

MIT

---

## 🙌 Acknowledgements

Built with: [RunAnywhere SDK](https://runanywhere.ai), llama.cpp, whisper.cpp, sherpa-onnx, Xenova Transformers, Tauri, React, TailwindCSS, shadcn/ui.
