# Zeno AI — Setup & Installation Guide

Follow these instructions to configure, build, and run Zeno AI on your local machine.

## Prerequisites
Before you begin, ensure you have the following installed on your system:
- **Node.js** (v18 or higher)
- **npm** (comes with Node.js)
- **Git** (for version control)

---

## 1. Installation

Clone the repository and install the required dependencies. The initial installation may take a few minutes as it compiles native dependencies for LanceDB and screenshot tools.

```bash
git clone https://github.com/sujay-237/Zeno-AI-Powered-by-Curiosity-Driven-by-Infinity.git
cd "Zeno-AI-Powered-by-Curiosity-Driven-by-Infinity"
npm install
```

---

## 2. API Key Configuration (Free)

IRIS is incredibly powerful but requires an API key to communicate with the AI models. **No credit card is required for any of these.**

1. **Gemini 2.5 Pro/Flash** (Primary & Voice Control)
   - Go to [Google AI Studio](https://aistudio.google.com)
   - Click **"Get API Key"**
2. **Groq Llama 3.3** (Ultra-Fast Alternative)
   - Go to [Groq Console](https://console.groq.com)
   - Navigate to **"API Keys"** and create a new key.
3. *(Optional)* **Tavily** (For Deep Web Research tool)
   - Go to [Tavily](https://tavily.com) and sign up for a free search API key.

*Note: You do **not** need to put these keys in a `.env` file. You can paste them directly into the IRIS UI once the app is running!*

---

## 3. Running in Development Mode

To start the application in development mode with hot-reloading:

```bash
npm run dev
```

1. Once IRIS boots up, click the **Settings** (cog icon) in the sidebar.
2. Paste your API keys into the respective fields.
3. **Your settings auto-save instantly!**

---

## 4. Offline Mode via Ollama (Optional)

If you want to run IRIS completely offline without an internet connection:
1. Download and install [Ollama](https://ollama.com).
2. Open your terminal and pull a model (e.g., Llama 3.2):
   ```bash
   ollama pull llama3.2
   ```
3. Inside IRIS Settings, toggle **Ollama Offline Mode** ON.

---

## 5. Visual OCR Setup (Optional)

To enable IRIS to physically "see" and read text on your screen, you need the Tesseract language data.
1. Download the `eng.traineddata` file from [Tesseract's GitHub](https://github.com/tesseract-ocr/tessdata_fast/raw/main/eng.traineddata).
2. Place the `eng.traineddata` file directly into the **root folder** of the project.

---

## 6. Building the Executable

To compile Zeno AI into a standalone installer for Windows:

```bash
npm run build:win
```

*This will generate a `.exe` installer inside the `dist/` directory.*
