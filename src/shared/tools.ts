// Tool definitions for AI - what IRIS can actually do
// The AI brain reads user messages and returns tool calls in this format.

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, { type: string; description: string; required?: boolean }>;
  category: 'system' | 'file' | 'terminal' | 'automation' | 'web' | 'memory' | 'info';
}

export const TOOLS: ToolDefinition[] = [
  // System
  {
    name: 'open-app',
    description: 'Open an application by name (e.g. notepad, chrome, calculator, vscode)',
    parameters: { name: { type: 'string', description: 'App name', required: true } },
    category: 'system',
  },
  {
    name: 'close-app',
    description: 'Close a running application by name',
    parameters: { name: { type: 'string', description: 'App name', required: true } },
    category: 'system',
  },
  {
    name: 'lock-screen',
    description: 'Lock the Windows workstation',
    parameters: {},
    category: 'system',
  },
  // Files
  {
    name: 'read-directory',
    description: 'List contents of a folder',
    parameters: { path: { type: 'string', description: 'Folder path', required: true } },
    category: 'file',
  },
  {
    name: 'read-file',
    description: 'Read text content of a file',
    parameters: { path: { type: 'string', description: 'File path', required: true } },
    category: 'file',
  },
  {
    name: 'write-file',
    description: 'Write content to a file (creates or overwrites)',
    parameters: {
      path: { type: 'string', description: 'File path', required: true },
      content: { type: 'string', description: 'Content to write', required: true },
    },
    category: 'file',
  },
  // Terminal
  {
    name: 'run-command',
    description: 'Run a shell command (Windows cmd)',
    parameters: {
      command: { type: 'string', description: 'Shell command', required: true },
      cwd: { type: 'string', description: 'Working directory' },
    },
    category: 'terminal',
  },
  {
    name: 'open-in-vscode',
    description: 'Open a path in VS Code',
    parameters: { path: { type: 'string', description: 'Path', required: true } },
    category: 'terminal',
  },
  // Automation
  {
    name: 'take-screenshot',
    description: 'Capture the screen and return as base64 PNG',
    parameters: {},
    category: 'automation',
  },
  {
    name: 'click-screen',
    description: 'Click at specific screen coordinates',
    parameters: {
      x: { type: 'number', description: 'X coordinate', required: true },
      y: { type: 'number', description: 'Y coordinate', required: true },
    },
    category: 'automation',
  },
  {
    name: 'type-text',
    description: 'Type text at current cursor position',
    parameters: { text: { type: 'string', description: 'Text to type', required: true } },
    category: 'automation',
  },
  {
    name: 'press-keys',
    description: 'Press keyboard shortcut (e.g. ["ctrl", "c"])',
    parameters: {
      keys: { type: 'array', description: 'Key names', required: true },
    },
    category: 'automation',
  },
  {
    name: 'scroll-screen',
    description: 'Scroll the screen',
    parameters: {
      direction: { type: 'string', description: 'up or down', required: true },
      amount: { type: 'number', description: 'Scroll amount', required: true },
    },
    category: 'automation',
  },
  {
    name: 'set-volume',
    description: 'Set system volume (0-100)',
    parameters: { level: { type: 'number', description: 'Volume 0-100', required: true } },
    category: 'automation',
  },
  // Web
  {
    name: 'web-search',
    description: 'Search the web and return snippets',
    parameters: { query: { type: 'string', description: 'Search query', required: true } },
    category: 'web',
  },
  {
    name: 'get-weather',
    description: 'Get current weather for a city',
    parameters: { city: { type: 'string', description: 'City name', required: true } },
    category: 'web',
  },
  {
    name: 'get-stock',
    description: 'Get current stock price',
    parameters: { ticker: { type: 'string', description: 'Ticker symbol', required: true } },
    category: 'web',
  },
  {
    name: 'open-url',
    description: 'Open URL in default browser',
    parameters: { url: { type: 'string', description: 'URL', required: true } },
    category: 'web',
  },
  {
    name: 'deep-research',
    description: 'Research a topic thoroughly with multiple sources',
    parameters: { topic: { type: 'string', description: 'Research topic', required: true } },
    category: 'web',
  },
  // Memory
  {
    name: 'save-memory',
    description: 'Save a fact to long-term memory for future recall',
    parameters: {
      key: { type: 'string', description: 'Short key/category', required: true },
      value: { type: 'string', description: 'The fact to remember', required: true },
    },
    category: 'memory',
  },
  {
    name: 'get-memory',
    description: 'Recall saved memories (optionally filtered by query)',
    parameters: { query: { type: 'string', description: 'Search query' } },
    category: 'memory',
  },
  {
    name: 'save-note',
    description: 'Save a note as a markdown file',
    parameters: {
      title: { type: 'string', description: 'Note title', required: true },
      content: { type: 'string', description: 'Note content', required: true },
    },
    category: 'memory',
  },
  {
    name: 'get-notes',
    description: 'List all saved notes',
    parameters: {},
    category: 'memory',
  },
];

export const TOOL_NAMES = TOOLS.map((t) => t.name);

export function buildToolsPrompt(): string {
  const list = TOOLS.map((t) => {
    const params = Object.entries(t.parameters)
      .map(([k, v]) => `    ${k}: ${v.type} // ${v.description}${v.required ? ' (required)' : ''}`)
      .join('\n');
    return `  "${t.name}":\n${params}`;
  }).join('\n\n');
  return `When you want to call a tool, output ONLY a JSON code block like this (no prose around it):
\`\`\`tool
{
  "name": "tool-name",
  "args": { ... }
}
\`\`\`

Available tools:
${list}

Rules:
- Output the JSON block ALONE, no other text in that block.
- After the tool runs you will receive a result block with [TOOL_RESULT name=...] and you must describe it to the user in plain prose.
- If no tool is needed, just respond normally.`;
}
