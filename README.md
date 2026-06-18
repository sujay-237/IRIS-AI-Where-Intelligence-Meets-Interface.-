# IRIS AI — Where Intelligence Meets Interface. 🤖⚡

![IRIS AI Showcase](https://img.shields.io/badge/Status-Active-00ff88?style=for-the-badge) ![Electron](https://img.shields.io/badge/Electron-31.7.7-191970?style=for-the-badge&logo=Electron) ![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=React) ![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?style=for-the-badge&logo=TypeScript)

**IRIS AI** is a cutting-edge, high-performance desktop assistant built to seamlessly bridge the gap between artificial intelligence and your local operating system. It features a stunning, cinematic UX inspired by state-of-the-art sci-fi interfaces and operates securely on your local machine.

---

## 🌟 Key Features

*   **Triple-Core AI Architecture**: Instantly switch between the industry's leading models:
    *   🧠 **Gemini 2.5 Pro/Flash**: Google's flagship multimodal AI for complex reasoning.
    *   ⚡ **Groq (Llama 3.3)**: Ultra-fast LPU inference for instantaneous, real-time responses.
    *   🛡️ **Ollama**: 100% offline, private, local inference.
*   **Deep OS Integration (30+ Tools)**: IRIS doesn't just chat; it *acts*. It can open/close apps, read/write files, execute shell commands, take OCR screenshots, control system volume, perform deep web research, and manage your notes.
*   **Cinematic UX & Animations**: A jaw-dropping "Iron Man" style boot sequence, holographic arc-reactor HUDs, living parallax backgrounds, and GSAP/Framer Motion organic breathing animations.
*   **Flawless Voice Control**: A robust, native `MediaRecorder` microphone pipeline that routes directly to Gemini's multimodal audio API for ultra-accurate, timeout-proof voice commands.
*   **Long-Term Vector Memory**: Powered by LanceDB and `all-MiniLM-L6-v2` semantic embeddings, IRIS actively remembers facts across sessions.
*   **Always On Top**: Summon IRIS globally from anywhere using `Ctrl+Shift+Space`.

---

## 🚀 Quick Start & Installation

For full installation instructions, dependency setup, and API key configuration, please refer to the [SETUP.md](./SETUP.md) guide.

---

## ⌨️ Global Hotkeys

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+Shift+Space` | Summon / Hide IRIS globally |
| `Ctrl+Shift+I` | Toggle Developer Tools |
| `Enter` | Send command |
| `↑` / `↓` | Navigate terminal history |

---

## 🛠️ Technology Stack

*   **Framework**: Electron 31 + Electron Vite
*   **Frontend**: React 18 + Framer Motion 11 + GSAP
*   **Language**: TypeScript 5 (Strict Mode)
*   **Styling**: Tailwind CSS v4 (Custom UI Tokens)
*   **State Management**: Zustand 5 + Immer + Persist
*   **Database**: LanceDB (Vector Search)
*   **Automation**: `@nut-tree-fork/nut-js` (Mouse/Keyboard), `screenshot-desktop`, `Tesseract.js`
*   **AI SDKs**: `@google/genai` (Native Gemini Audio), `axios` (Groq/Ollama streaming)
*   **Build System**: `electron-builder`

---

## 🏗️ Architecture

```text
src/
├── main/             ← Electron Main Process (Node.js)
│   ├── index.ts
│   ├── window-manager.ts
│   ├── handlers/     ← IPC Handlers (OS, Web, AI)
│   └── services/     ← AI Core, Tool Executor, Memory DB
├── preload/          ← ContextBridge (window.electron)
├── renderer/         ← React UI (Browser Context)
│   ├── src/
│   │   ├── components/  ← HUD, Boot Sequence, Particle Field
│   │   ├── pages/       ← Home, Settings, Memory View
│   │   └── stores/      ← Zustand State
│   └── index.html
└── shared/           ← IPC Types & Configuration
```

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
