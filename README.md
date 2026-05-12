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

```bash
npm install
npm run dev
```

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
