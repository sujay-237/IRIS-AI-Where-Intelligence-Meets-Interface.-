import { BrowserWindow, ipcMain, app } from 'electron';
import { GoogleGenAI } from '@google/genai';
import axios from 'axios';
import { buildSystemPrompt } from '../prompts/system-prompt';
import { defaultSettings } from '../../shared/ipc-types';
import type { AppSettings, ChatMessage } from '../../shared/ipc-types';
import { toolExecutor } from './tool-executor';
import { parseLocalCommand } from './local-parser';
import * as fs from 'fs';
import * as path from 'path';

const ACTIVE_STREAMS = new Map<string, AbortController>();

function newStreamId(): string {
  return `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function getSettings(): Promise<AppSettings> {
  try {
    const sp = path.join(app.getPath('userData'), 'iris-settings.json');
    if (fs.existsSync(sp)) {
      const stored = fs.readFileSync(sp, 'utf8');
      return { ...defaultSettings, ...JSON.parse(stored) };
    }
  } catch {}
  return defaultSettings;
}

// ============================================================
// GEMINI PROVIDER
// ============================================================

async function streamGemini(
  message: string,
  history: ChatMessage[],
  settings: AppSettings,
  win: BrowserWindow,
  streamId: string,
  signal: AbortSignal
): Promise<string> {
  if (!settings.geminiApiKey) throw new Error('Gemini API key not set. Open Settings.');

  const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey });
  const modelName = settings.geminiModel || 'gemini-2.5-flash';

  const contents = history
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  contents.push({ role: 'user', parts: [{ text: message }] });

  const result: any = await ai.models.generateContentStream({
    model: modelName,
    config: {
      systemInstruction: buildSystemPrompt('gemini'),
      temperature: 0.7,
      maxOutputTokens: 2048,
    },
    contents,
  });

  let full = '';
  for await (const chunk of result) {
    if (signal.aborted) break;
    const text = chunk.text || chunk.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (text) {
      full += text;
      win.webContents.send('ai-stream-chunk', { chunk: text, done: false, streamId });
    }
  }
  win.webContents.send('ai-stream-chunk', { chunk: '', done: true, streamId });
  return full;
}

// ============================================================
// GROQ PROVIDER
// ============================================================

interface GroqMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_call_id?: string;
}

async function streamGroq(
  message: string,
  history: ChatMessage[],
  settings: AppSettings,
  win: BrowserWindow,
  streamId: string,
  signal: AbortSignal
): Promise<string> {
  if (!settings.groqApiKey) throw new Error('Groq API key not set. Open Settings.');

  const model = settings.groqModel || 'llama-3.3-70b-versatile';
  const baseURL = 'https://api.groq.com/openai/v1/chat/completions';

  const messages: GroqMessage[] = [
    { role: 'system', content: buildSystemPrompt('groq') },
    ...history
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    { role: 'user', content: message },
  ];

  const response = await axios.post(
    baseURL,
    {
      model,
      messages,
      stream: true,
      temperature: 0.7,
      max_tokens: 2048,
    },
    {
      headers: {
        Authorization: `Bearer ${settings.groqApiKey}`,
        'Content-Type': 'application/json',
      },
      responseType: 'stream',
      timeout: 60000,
    }
  );

  return new Promise((resolve, reject) => {
    let full = '';
    let buffer = '';

    const onAbort = () => {
      try {
        (response.data as any).destroy?.();
      } catch {}
      resolve(full);
    };
    signal.addEventListener('abort', onAbort);

    response.data.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === '[DONE]') {
          win.webContents.send('ai-stream-chunk', { chunk: '', done: true, streamId });
          signal.removeEventListener('abort', onAbort);
          resolve(full);
          return;
        }
        try {
          const parsed = JSON.parse(payload);
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) {
            full += delta;
            win.webContents.send('ai-stream-chunk', { chunk: delta, done: false, streamId });
          }
        } catch {}
      }
    });

    response.data.on('end', () => {
      signal.removeEventListener('abort', onAbort);
      win.webContents.send('ai-stream-chunk', { chunk: '', done: true, streamId });
      resolve(full);
    });

    response.data.on('error', (err: Error) => {
      signal.removeEventListener('abort', onAbort);
      reject(err);
    });
  });
}

// ============================================================
// OLLAMA PROVIDER
// ============================================================

async function streamOllama(
  message: string,
  history: ChatMessage[],
  settings: AppSettings,
  win: BrowserWindow,
  streamId: string,
  signal: AbortSignal
): Promise<string> {
  const baseUrl = settings.ollamaBaseUrl || 'http://localhost:11434';
  const model = settings.ollamaModel || 'llama3.2';

  const messages = [
    { role: 'system', content: buildSystemPrompt('ollama') },
    ...history
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    { role: 'user', content: message },
  ];

  const response = await axios.post(
    `${baseUrl}/api/chat`,
    { model, messages, stream: true },
    { responseType: 'stream', timeout: 60000 }
  );

  return new Promise((resolve, reject) => {
    let full = '';
    let buffer = '';

    const onAbort = () => {
      try {
        (response.data as any).destroy?.();
      } catch {}
      resolve(full);
    };
    signal.addEventListener('abort', onAbort);

    response.data.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const parsed = JSON.parse(trimmed);
          const delta = parsed.message?.content;
          if (delta) {
            full += delta;
            win.webContents.send('ai-stream-chunk', { chunk: delta, done: false, streamId });
          }
          if (parsed.done) {
            win.webContents.send('ai-stream-chunk', { chunk: '', done: true, streamId });
            signal.removeEventListener('abort', onAbort);
            resolve(full);
            return;
          }
        } catch {}
      }
    });

    response.data.on('end', () => {
      signal.removeEventListener('abort', onAbort);
      win.webContents.send('ai-stream-chunk', { chunk: '', done: true, streamId });
      resolve(full);
    });

    response.data.on('error', (err: Error) => {
      signal.removeEventListener('abort', onAbort);
      reject(err);
    });
  });
}

// ============================================================
// TOOL CALL EXTRACTION
// ============================================================

interface ToolCall {
  name: string;
  args: Record<string, any>;
}

function extractToolCall(text: string): ToolCall | null {
  // Match ```tool ... ``` blocks
  const regex = /```(?:tool|json)?\s*([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    const inner = m[1].trim();
    try {
      const parsed = JSON.parse(inner);
      if (parsed && parsed.name && typeof parsed.name === 'string') {
        return { name: parsed.name, args: parsed.args || {} };
      }
    } catch {
      // Try to find "name" pattern inside malformed JSON
      const nameMatch = inner.match(/"name"\s*:\s*"([^"]+)"/);
      if (nameMatch) {
        const name = nameMatch[1];
        const argsMatch = inner.match(/"args"\s*:\s*(\{[\s\S]*\})/);
        if (argsMatch) {
          try {
            return { name, args: JSON.parse(argsMatch[1]) };
          } catch {}
        }
        return { name, args: {} };
      }
    }
  }
  return null;
}

// ============================================================
// MAIN AI HANDLER
// ============================================================

export function setupAIHandler(mainWindow: BrowserWindow): void {
  ipcMain.handle(
    'ai-chat',
    async (
      _e,
      payload: { message: string; history: ChatMessage[]; streamId?: string }
    ): Promise<{ done: boolean }> => {
      const streamId = payload.streamId || newStreamId();
      const controller = new AbortController();
      ACTIVE_STREAMS.set(streamId, controller);

      try {
        const settings = await getSettings();
        mainWindow.webContents.send('processing', { name: 'AI thinking' });

        // 1. Check for offline local commands first
        const localMatch = await parseLocalCommand(payload.message);
        if (localMatch.matched && localMatch.toolName) {
          mainWindow.webContents.send('tool-start', { name: localMatch.toolName, streamId });
          let toolRes = '';
          try {
            toolRes = await toolExecutor.execute(localMatch.toolName, localMatch.toolArgs || {});
          } catch (e) {
            toolRes = `Error: ${(e as Error).message}`;
          }
          mainWindow.webContents.send('tool-done', { name: localMatch.toolName, result: toolRes, streamId });
          
          const finalOutput = localMatch.responseMessage + `\n\nResult: ${toolRes}`;
          mainWindow.webContents.send('ai-stream-chunk', { chunk: finalOutput, done: true, streamId });
          mainWindow.webContents.send('processing-done');
          return { done: true };
        }

        let fullText = '';
        try {
          if (settings.ollamaEnabled) {
            fullText = await streamOllama(
              payload.message,
              payload.history,
              settings,
              mainWindow,
              streamId,
              controller.signal
            );
          } else if (settings.activeProvider === 'groq' && settings.groqApiKey) {
            fullText = await streamGroq(
              payload.message,
              payload.history,
              settings,
              mainWindow,
              streamId,
              controller.signal
            );
          } else {
            fullText = await streamGemini(
              payload.message,
              payload.history,
              settings,
              mainWindow,
              streamId,
              controller.signal
            );
          }
        } catch (err) {
          const msg = (err as Error).message || 'AI provider error';
          mainWindow.webContents.send('ai-error', { message: msg, streamId });
          mainWindow.webContents.send('processing-done');
          return { done: false };
        }

        // Tool execution loop
        let iterations = 0;
        const MAX_ITER = 4;
        const updatedHistory: ChatMessage[] = [
          ...payload.history,
          { id: streamId, role: 'user', content: payload.message, timestamp: Date.now() },
          { id: streamId + '_a1', role: 'assistant', content: fullText, timestamp: Date.now() + 1 },
        ];

        while (iterations < MAX_ITER) {
          iterations++;
          const toolCall = extractToolCall(fullText);
          if (!toolCall) break;

          // Notify tool start
          mainWindow.webContents.send('tool-start', { name: toolCall.name, streamId });
          let result: string;
          try {
            result = await toolExecutor.execute(toolCall.name, toolCall.args);
          } catch (e) {
            result = `Error: ${(e as Error).message}`;
          }
          mainWindow.webContents.send('tool-done', {
            name: toolCall.name,
            result,
            streamId,
          });

          // Feed result back to AI for follow-up
          const followUpContext = `${payload.message}\n\n[TOOL_RESULT name=${toolCall.name}]\n${result}\n\nNow describe to the user what you did, concisely. Do not call another tool unless absolutely needed.`;
          try {
            const followupStream = newStreamId();
            const followupCtrl = new AbortController();
            ACTIVE_STREAMS.set(followupStream, followupCtrl);

            let followupText = '';
            if (settings.ollamaEnabled) {
              followupText = await streamOllama(
                followUpContext,
                updatedHistory,
                settings,
                mainWindow,
                followupStream,
                followupCtrl.signal
              );
            } else if (settings.activeProvider === 'groq' && settings.groqApiKey) {
              followupText = await streamGroq(
                followUpContext,
                updatedHistory,
                settings,
                mainWindow,
                followupStream,
                followupCtrl.signal
              );
            } else {
              followupText = await streamGemini(
                followUpContext,
                updatedHistory,
                settings,
                mainWindow,
                followupStream,
                followupCtrl.signal
              );
            }
            fullText += '\n\n' + followupText;
            // No more recursive tool calls for simplicity
            break;
          } catch (e) {
            mainWindow.webContents.send('ai-stream-chunk', {
              chunk: `\n\n_${(e as Error).message}_`,
              done: false,
              streamId,
            });
            break;
          }
        }

        mainWindow.webContents.send('processing-done');
        return { done: true };
      } finally {
        ACTIVE_STREAMS.delete(streamId);
      }
    }
  );

  ipcMain.handle('ai-cancel', async (_e, { streamId }: { streamId: string }) => {
    const ctrl = ACTIVE_STREAMS.get(streamId);
    if (ctrl) {
      ctrl.abort();
      ACTIVE_STREAMS.delete(streamId);
    }
    return { success: true };
  });

  ipcMain.handle('transcribe-audio', async (_e, { base64, mimeType }: { base64: string, mimeType: string }) => {
    try {
      const settings = await getSettings();
      if (!settings.geminiApiKey) throw new Error('Gemini API key not set');
      
      const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey });
      const response = await ai.models.generateContent({
        model: settings.geminiModel || 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType, data: base64 } },
              { text: 'Transcribe this audio precisely. Return ONLY the transcribed text and nothing else. Do not add formatting.' }
            ]
          }
        ]
      });
      return { text: response.text || '' };
    } catch (e) {
      return { error: (e as Error).message };
    }
  });

  ipcMain.handle('ai-clear', async () => {
    for (const ctrl of ACTIVE_STREAMS.values()) ctrl.abort();
    ACTIVE_STREAMS.clear();
    return { success: true };
  });
}
