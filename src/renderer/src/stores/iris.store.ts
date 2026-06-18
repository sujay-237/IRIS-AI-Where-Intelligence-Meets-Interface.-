import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import type { AppSettings, ChatMessage } from '../../../shared/ipc-types';
import { defaultSettings } from '../../../shared/ipc-types';

export type Page = 'home' | 'settings' | 'memory';

export interface Notification {
  id: string;
  text: string;
  type: 'info' | 'success' | 'error';
  timestamp: number;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

interface IrisState {
  sessions: ChatSession[];
  activeSessionId: string | null;
  messages: ChatMessage[];
  isProcessing: boolean;
  streamText: string;
  streamId: string;
  settings: AppSettings;
  currentPage: Page;
  commandHistory: string[];
  historyIdx: number;
  isListening: boolean;
  voiceEnabled: boolean;
  notifications: Notification[];
  bootDone: boolean;
  interimTranscript: string;

  addMessage: (msg: ChatMessage) => void;
  updateMessage: (id: string, patch: Partial<ChatMessage>) => void;
  setProcessing: (v: boolean) => void;
  appendStream: (chunk: string, streamId: string) => void;
  finalizeStream: (streamId: string) => void;
  clearStream: () => void;
  clearMessages: () => void;
  updateSettings: (s: Partial<AppSettings>) => void;
  hydrateSettings: (s: AppSettings) => void;
  setPage: (p: Page) => void;
  pushCommand: (cmd: string) => void;
  prevCommand: () => string | null;
  nextCommand: () => string | null;
  addNotification: (text: string, type?: 'info' | 'success' | 'error') => void;
  removeNotification: (id: string) => void;
  setBootDone: (v: boolean) => void;
  setListening: (v: boolean) => void;
  setInterimTranscript: (text: string) => void;
  setVoiceEnabled: (v: boolean) => void;
  createNewSession: () => void;
  switchSession: (id: string) => void;
  deleteSession: (id: string) => void;
}

export const useIrisStore = create<IrisState>()(
  persist(
    immer((set, get) => ({
      sessions: [],
      activeSessionId: null,
      messages: [],
      isProcessing: false,
      streamText: '',
      streamId: '',
      settings: defaultSettings,
      currentPage: 'home',
      commandHistory: [],
      historyIdx: -1,
      isListening: false,
      voiceEnabled: true,
      notifications: [],
      bootDone: false,
      interimTranscript: '',

      addMessage: (msg) =>
        set((s) => {
          if (!s.activeSessionId) {
             const newId = 'session_' + Date.now();
             s.activeSessionId = newId;
             s.sessions.unshift({ id: newId, title: msg.content.slice(0, 30) + '...', messages: [], updatedAt: Date.now() });
          } else {
             const session = s.sessions.find(x => x.id === s.activeSessionId);
             if (session && (session.title === 'New Chat' || !session.title) && msg.role === 'user') {
                session.title = msg.content.slice(0, 30) + '...';
             }
          }
          s.messages.push(msg);
          const session = s.sessions.find(x => x.id === s.activeSessionId);
          if (session) {
             session.messages = s.messages;
             session.updatedAt = Date.now();
          }
        }),

      updateMessage: (id, patch) =>
        set((s) => {
          const idx = s.messages.findIndex((m) => m.id === id);
          if (idx >= 0) {
             Object.assign(s.messages[idx], patch);
             const session = s.sessions.find(x => x.id === s.activeSessionId);
             if (session) {
                session.messages = s.messages;
                session.updatedAt = Date.now();
             }
          }
        }),

      setProcessing: (v) =>
        set((s) => {
          s.isProcessing = v;
        }),

      appendStream: (chunk, streamId) =>
        set((s) => {
          // If streamId differs from current, replace (new turn)
          if (s.streamId !== streamId) {
            s.streamId = streamId;
            s.streamText = '';
          }
          s.streamText += chunk;
        }),

      finalizeStream: (streamId) =>
        set((s) => {
          if (s.streamText && s.streamId === streamId) {
            s.messages.push({
              id: streamId + '_final',
              role: 'assistant',
              content: s.streamText,
              timestamp: Date.now(),
            });
            const session = s.sessions.find(x => x.id === s.activeSessionId);
            if (session) {
               session.messages = s.messages;
               session.updatedAt = Date.now();
            }
          }
          s.streamText = '';
          s.streamId = '';
          s.isProcessing = false;
        }),

      clearStream: () =>
        set((s) => {
          s.streamText = '';
          s.streamId = '';
        }),

      clearMessages: () =>
        set((s) => {
          s.messages = [];
          s.streamText = '';
          s.streamId = '';
          const session = s.sessions.find(x => x.id === s.activeSessionId);
          if (session) {
             session.messages = s.messages;
             session.updatedAt = Date.now();
          }
        }),

      updateSettings: (patch) =>
        set((s) => {
          s.settings = { ...s.settings, ...patch };
          // Auto-save to backend
          if (window.electron) {
            window.electron.invoke('save-settings', { settings: s.settings }).catch(() => {});
          }
        }),

      hydrateSettings: (settings) =>
        set((s) => {
          s.settings = { ...defaultSettings, ...settings };
        }),

      setPage: (p) =>
        set((s) => {
          s.currentPage = p;
        }),

      pushCommand: (cmd) =>
        set((s) => {
          if (cmd.trim() && s.commandHistory[s.commandHistory.length - 1] !== cmd) {
            s.commandHistory.push(cmd);
            if (s.commandHistory.length > 100) s.commandHistory.shift();
          }
          s.historyIdx = s.commandHistory.length;
        }),

      prevCommand: () => {
        const { commandHistory, historyIdx } = get();
        if (historyIdx > 0) {
          const newIdx = historyIdx - 1;
          set((s) => {
            s.historyIdx = newIdx;
          });
          return commandHistory[newIdx];
        }
        return null;
      },

      nextCommand: () => {
        const { commandHistory, historyIdx } = get();
        if (historyIdx < commandHistory.length) {
          const newIdx = historyIdx + 1;
          set((s) => {
            s.historyIdx = newIdx;
          });
          return commandHistory[newIdx] ?? '';
        }
        return null;
      },

      addNotification: (text, type = 'info') =>
        set((s) => {
          const id = `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          s.notifications.push({ id, text, type, timestamp: Date.now() });
          // Auto-remove after 4 seconds
          setTimeout(() => {
            set((st) => {
              st.notifications = st.notifications.filter((n) => n.id !== id);
            });
          }, 4000);
        }),

      removeNotification: (id) =>
        set((s) => {
          s.notifications = s.notifications.filter((n) => n.id !== id);
        }),

      setBootDone: (v) =>
        set((s) => {
          s.bootDone = v;
        }),

      setListening: (v) =>
        set((s) => {
          s.isListening = v;
          if (!v) s.interimTranscript = '';
        }),

      setInterimTranscript: (text) =>
        set((s) => {
          s.interimTranscript = text;
        }),

      setVoiceEnabled: (v) =>
        set((s) => {
          s.voiceEnabled = v;
        }),

      createNewSession: () => set((s) => {
        const newId = 'session_' + Date.now();
        s.sessions.unshift({ id: newId, title: 'New Chat', messages: [], updatedAt: Date.now() });
        s.activeSessionId = newId;
        s.messages = [];
        s.streamText = '';
        s.streamId = '';
      }),

      switchSession: (id) => set((s) => {
        const next = s.sessions.find((x) => x.id === id);
        if (next) {
          s.activeSessionId = id;
          s.messages = next.messages;
          s.streamText = '';
          s.streamId = '';
        }
      }),

      deleteSession: (id) => set((s) => {
        s.sessions = s.sessions.filter((x) => x.id !== id);
        if (s.activeSessionId === id) {
          const first = s.sessions[0];
          s.activeSessionId = first?.id || null;
          s.messages = first?.messages || [];
          s.streamText = '';
          s.streamId = '';
        }
      }),
    })),
    {
      name: 'iris-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        sessions: state.sessions,
        activeSessionId: state.activeSessionId,
        messages: state.messages,
        settings: state.settings,
        commandHistory: state.commandHistory,
      }),
    }
  )
);
