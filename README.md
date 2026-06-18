# Zeno AI — Powered by Curiosity. Driven by Infinity. 🤖⚡

![Zeno AI Showcase](https://img.shields.io/badge/Status-Active-00ff88?style=for-the-badge) ![Electron](https://img.shields.io/badge/Electron-31.7.7-191970?style=for-the-badge&logo=Electron) ![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=React) ![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?style=for-the-badge&logo=TypeScript) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css)

**Zeno AI** is a cutting-edge, high-performance desktop assistant built to seamlessly bridge the gap between artificial intelligence and your local operating system. It features a stunning, cinematic UX inspired by state-of-the-art sci-fi interfaces and operates securely on your local machine. 

With deep OS-level integration, Zeno doesn't just chat—it *acts*. It can control your computer, analyze your screen, manage your files, and execute complex workflows entirely on your behalf.

---

## 🌟 Key Capabilities & Features

### 1. Triple-Core AI Architecture
Zeno AI supports multiple inference engines, allowing you to instantly switch between the industry's leading models depending on your needs:

| Provider | Supported Models | Best Used For | Speed |
| :--- | :--- | :--- | :--- |
| **Gemini (Google)** | `gemini-2.5-pro`, `gemini-2.5-flash` | Deep reasoning, complex coding, multimodal audio | Normal |
| **Groq (LPU)** | `llama-3.3-70b-versatile`, `mixtral-8x7b` | Lightning-fast responses, real-time natural conversation | Ultra-Fast |
| **Ollama (Local)** | `llama3.2`, `phi3`, `mistral` | 100% offline, private inference, local document analysis | Hardware Dependent |

### 2. Deep OS Integration (30+ Tools)
Zeno is equipped with a vast arsenal of system-level tools, turning it into a true autonomous agent.

| Category | Available Tools |
| :--- | :--- |
| **App Management** | Open/Close applications, get list of running processes. |
| **File System** | Read/Write/Delete files, list directories, search files. |
| **System Control** | Control system volume, move/resize active windows, get battery status. |
| **Web & Research** | Deep web search (via Tavily), fetch URL contents, read HTML DOM. |
| **Vision & UI** | Take desktop screenshots, perform OCR (text extraction), click & type via Nut.js. |
| **Memory** | Save long-term facts, manage persistent notes via LanceDB vector search. |

### 3. Cinematic User Experience
*   **Sci-Fi Aesthetics**: A jaw-dropping "Iron Man" style boot sequence, holographic arc-reactor HUDs, and living parallax backgrounds.
*   **Organic Animations**: Liquid-smooth transitions powered by GSAP and Framer Motion.
*   **Always On Top**: Summon Zeno globally from anywhere on your PC using a simple hotkey shortcut.

### 4. Flawless Voice Control
A robust, native `MediaRecorder` microphone pipeline routes your voice directly to Gemini's multimodal audio API, providing ultra-accurate, timeout-proof voice commands without traditional speech-to-text latency.

---

## 🚀 Quick Start & Installation

Getting started with Zeno AI is simple. For detailed installation instructions, dependency setup, and API key configuration, please refer to our comprehensive setup guide.

👉 **[Read the Full Setup & Installation Guide](./SETUP.md)**

---

## ⌨️ Global Hotkeys & Shortcuts

Maximize your productivity with Zeno's global shortcuts:

| Shortcut | Action | Context |
| :--- | :--- | :--- |
| `Ctrl+Shift+Space` | Summon / Hide Zeno | Global (Anywhere in OS) |
| `Ctrl+Shift+I` | Toggle Developer Tools | Inside Zeno App |
| `Enter` | Send text command | Command Bar |
| `↑` / `↓` | Navigate terminal history | Command Bar |

---

## 🛠️ Technology Stack

Zeno AI is built using modern, highly-optimized web technologies packaged into a desktop executable.

| Layer | Technologies Used |
| :--- | :--- |
| **Framework** | Electron 31 + Electron Vite |
| **Frontend UI** | React 18, Tailwind CSS v4, Framer Motion 11, GSAP |
| **Language** | TypeScript 5 (Strict Mode) |
| **State Management**| Zustand 5 + Immer + Persist |
| **Vector Database** | LanceDB (with `all-MiniLM-L6-v2` embeddings) |
| **Automation** | `@nut-tree-fork/nut-js` (Mouse/KB), `screenshot-desktop`, `Tesseract.js` |
| **AI SDKs** | `@google/genai` (Native Audio), `axios` (Groq/Ollama streaming) |

---

## 🏗️ Architecture Overview

```text
src/
├── main/             ← Electron Main Process (Node.js)
│   ├── index.ts      ← Entry point, window lifecycle
│   ├── window-manager.ts
│   ├── handlers/     ← IPC Handlers (OS integrations, Web, AI tools)
│   └── services/     ← AI Core engine, Tool Executor, Memory DB
├── preload/          ← ContextBridge (window.electron secure bridge)
├── renderer/         ← React UI (Browser Context)
│   ├── src/
│   │   ├── components/  ← HUDs, Boot Sequence, Particle Fields
│   │   ├── pages/       ← Home, Settings, Memory View
│   │   └── stores/      ← Zustand State Management
│   └── index.html
└── shared/           ← IPC Types & Shared Configuration
```

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
