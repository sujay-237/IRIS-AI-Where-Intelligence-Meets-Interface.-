// Shared IPC type definitions - all command "channels" between renderer and main
// Each channel has a strictly typed payload and return shape.

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
  timestamp: number;
  toolName?: string;
  toolResult?: string;
  streaming?: boolean;
}

export interface MemoryItem {
  id: string;
  key: string;
  value: string;
  timestamp: number;
  score?: number;
}

export interface NoteItem {
  id: string;
  title: string;
  preview: string;
  content?: string;
  path: string;
  created: number;
}

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface WeatherInfo {
  city: string;
  temp: number;
  condition: string;
  humidity: number;
  wind: number;
}

export interface StockInfo {
  ticker: string;
  price: number;
  change: number;
  name: string;
}

export interface FileEntry {
  name: string;
  path: string;
  type: 'file' | 'folder';
  size: number;
  modified: string;
  extension?: string;
}

export type AIProvider = 'gemini' | 'groq' | 'ollama';

export interface AppSettings {
  geminiApiKey: string;
  groqApiKey: string;
  tavilyApiKey: string;
  ollamaEnabled: boolean;
  ollamaBaseUrl: string;
  ollamaModel: string;
  voiceEnabled: boolean;
  theme: 'neon' | 'minimal';
  activeProvider: AIProvider;
  groqModel: string;
  geminiModel: string;
  particlesEnabled: boolean;
  bootAnimationEnabled: boolean;
  operatorName: string;
  location: string;
}

export interface IpcChannels {
  // Window control
  'window-minimize': { payload: void; returns: void };
  'window-maximize': { payload: void; returns: void };
  'window-close': { payload: void; returns: void };
  'window-hide': { payload: void; returns: void };

  // System
  'open-app': { payload: { name: string }; returns: { success: boolean } };
  'close-app': { payload: { name: string }; returns: { success: boolean } };
  'open-file': { payload: { path: string }; returns: { success: boolean } };
  'lock-screen': { payload: void; returns: { success: boolean } };

  // Files
  'read-directory': {
    payload: { path: string };
    returns: { files: FileEntry[]; error?: string };
  };
  'create-folder': { payload: { path: string; name: string }; returns: { success: boolean } };
  'read-file': {
    payload: { path: string };
    returns: { content: string; error?: string };
  };
  'write-file': {
    payload: { path: string; content: string };
    returns: { success: boolean; error?: string };
  };
  'delete-file': { payload: { path: string }; returns: { success: boolean } };
  'copy-file': {
    payload: { src: string; dest: string };
    returns: { success: boolean };
  };

  // Terminal
  'run-command': {
    payload: { command: string; cwd?: string };
    returns: { output: string; error?: string };
  };
  'open-in-vscode': { payload: { path: string }; returns: { success: boolean } };

  // Automation
  'click-screen': { payload: { x: number; y: number }; returns: { success: boolean } };
  'scroll-screen': {
    payload: { direction: 'up' | 'down'; amount: number };
    returns: { success: boolean };
  };
  'press-keys': { payload: { keys: string[] }; returns: { success: boolean } };
  'type-text': { payload: { text: string }; returns: { success: boolean } };
  'take-screenshot': {
    payload: { savePath?: string };
    returns: { base64: string; error?: string };
  };
  'read-screen-text': {
    payload: { region?: { x: number; y: number; w: number; h: number } };
    returns: { text: string };
  };
  'move-window': {
    payload: { appName: string; x: number; y: number; w?: number; h?: number };
    returns: { success: boolean };
  };
  'set-volume': { payload: { level: number }; returns: { success: boolean } };

  // Widgets
  'create-widget': {
    payload: { type: string; data: Record<string, unknown>; x: number; y: number };
    returns: { id: string };
  };
  'close-all-widgets': { payload: void; returns: { success: boolean } };

  // AI
  'ai-chat': {
    payload: { message: string; history: ChatMessage[]; streamId: string };
    returns: { done: boolean };
  };
  'ai-cancel': { payload: { streamId: string }; returns: { success: boolean } };
  'ai-clear': { payload: void; returns: { success: boolean } };

  // Memory
  'save-memory': { payload: { key: string; value: string }; returns: { success: boolean } };
  'get-memory': { payload: { query?: string }; returns: { items: MemoryItem[] } };
  'save-note': {
    payload: { title: string; content: string };
    returns: { path: string };
  };
  'get-notes': { payload: void; returns: { notes: NoteItem[] } };
  'index-folder': { payload: { path: string }; returns: { count: number } };
  'ask-oracle': {
    payload: { question: string };
    returns: { answer: string; sources: string[] };
  };

  // Web
  'web-search': {
    payload: { query: string };
    returns: { results: SearchResult[] };
  };
  'get-weather': {
    payload: { city: string };
    returns: { weather: WeatherInfo | null };
  };
  'get-stock': {
    payload: { ticker: string };
    returns: { stock: StockInfo | null };
  };
  'open-url': { payload: { url: string }; returns: { success: boolean } };
  'deep-research': {
    payload: { topic: string };
    returns: { report: string; sources: string[] };
  };

  // Settings
  'get-settings': { payload: void; returns: AppSettings };
  'save-settings': { payload: { settings: AppSettings }; returns: { success: boolean } };
  'dialog-open-folder': { payload: void; returns: { path: string | null } };

  // Events from main to renderer
  'processing': { name: string };
  'processing-done': void;
  'ai-stream-chunk': { chunk: string; done: boolean; streamId: string };
  'tool-start': { name: string; streamId: string };
  'tool-done': { name: string; result: string; streamId: string };
  'ai-error': { message: string; streamId: string };
}

export type Channel = keyof IpcChannels;

export const defaultSettings: AppSettings = {
  geminiApiKey: '',
  groqApiKey: '',
  tavilyApiKey: '',
  ollamaEnabled: false,
  ollamaBaseUrl: 'http://localhost:11434',
  ollamaModel: 'llama3.2',
  voiceEnabled: true,
  theme: 'neon',
  activeProvider: 'gemini',
  groqModel: 'llama-3.3-70b-versatile',
  geminiModel: 'gemini-2.5-flash',
  particlesEnabled: true,
  bootAnimationEnabled: true,
  operatorName: 'Operator',
  location: 'New York',
};
