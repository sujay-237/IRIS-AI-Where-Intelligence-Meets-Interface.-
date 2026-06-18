import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';
import type { Channel, IpcChannels } from '../shared/ipc-types';

type InvokeResult<C extends Channel> = C extends keyof IpcChannels
  ? IpcChannels[C] extends { returns: infer R }
    ? R
    : void
  : void;

type StreamEvent = {
  'ai-stream-chunk': { chunk: string; done: boolean; streamId: string };
  'processing': { name: string };
  'processing-done': void;
  'tool-start': { name: string; streamId: string };
  'tool-done': { name: string; result: string; streamId: string };
  'ai-error': { message: string; streamId: string };
};

const api = {
  invoke: <C extends Channel>(channel: C, payload?: any): Promise<InvokeResult<C>> => {
    return ipcRenderer.invoke(channel, payload);
  },
  on: <E extends keyof StreamEvent>(event: E, cb: (data: StreamEvent[E]) => void) => {
    const listener = (_e: IpcRendererEvent, data: StreamEvent[E]) => cb(data);
    ipcRenderer.on(event, listener);
    return () => ipcRenderer.removeListener(event, listener);
  },
  off: <E extends keyof StreamEvent>(event: E) => {
    ipcRenderer.removeAllListeners(event);
  },
  platform: process.platform,
  versions: {
    node: process.versions.node,
    chrome: process.versions.chrome,
    electron: process.versions.electron,
  },
};

contextBridge.exposeInMainWorld('electron', api);

export type ElectronAPI = typeof api;
