import { toolExecutor } from './tool-executor';

interface LocalMatch {
  matched: boolean;
  toolName?: string;
  toolArgs?: Record<string, any>;
  responseMessage?: string;
}

export async function parseLocalCommand(text: string): Promise<LocalMatch> {
  const normalized = text.toLowerCase().trim();

  // 0a. YouTube Music Custom Matches
  const ytMusicMatch = normalized.match(/^(?:open|play|launch)\s+(.+?)\s+(?:in|on)\s+(?:yt|youtube)\s+music/);
  if (ytMusicMatch) {
    const query = ytMusicMatch[1].trim();
    return {
      matched: true,
      toolName: 'open-url',
      toolArgs: { url: `https://music.youtube.com/search?q=${encodeURIComponent(query)}` },
      responseMessage: `Searching ${query} on YouTube Music.`,
    };
  }
  const ytMusicDirect = normalized.match(/^(?:open|launch|start)\s+(?:youtube|yt)\s+music/);
  if (ytMusicDirect) {
    return {
      matched: true,
      toolName: 'open-url',
      toolArgs: { url: `https://music.youtube.com/` },
      responseMessage: `Opening YouTube Music.`,
    };
  }

  // 0b. Timers
  const timerMatch = normalized.match(/^(?:start|set)\s+a?\s*timer\s+(?:for\s+)?(\d+)\s*(minute|minutes|min|second|seconds|sec|hour|hours|hr|hrs)?/);
  if (timerMatch) {
    let amount = parseInt(timerMatch[1], 10);
    let unit = timerMatch[2] || 'minute';
    let multiplier = 60000;
    if (unit.startsWith('sec')) multiplier = 1000;
    else if (unit.startsWith('hour') || unit.startsWith('hr')) multiplier = 3600000;
    
    return {
      matched: true,
      toolName: 'start-timer',
      toolArgs: { durationMs: amount * multiplier, label: `${amount} ${unit}` },
      responseMessage: `Timer started for ${amount} ${unit}.`,
    };
  }

  // 1. Open App
  const openMatch = normalized.match(/^(?:open|launch|start)\s+(.+)$/);
  if (openMatch) {
    let appStr = openMatch[1].replace(/[.!?]+$/, '');
    // Split by "and" or ","
    const appNames = appStr.split(/\s+and\s+|,\s*/).map(s => s.trim()).filter(s => s);
    return {
      matched: true,
      toolName: 'open-app',
      toolArgs: { name: appNames.join(',') },
      responseMessage: `I'll open ${appNames.join(' and ')} for you.`,
    };
  }

  // 2. Close App
  const closeMatch = normalized.match(/^(?:close|quit|kill)\s+(.+)$/);
  if (closeMatch) {
    let appName = closeMatch[1].replace(/[.!?]+$/, '');
    return {
      matched: true,
      toolName: 'close-app',
      toolArgs: { name: appName },
      responseMessage: `Closing ${appName}.`,
    };
  }

  // 3. Lock Screen
  if (normalized.match(/^(?:lock|lock screen|lock my screen|lock pc)/)) {
    return {
      matched: true,
      toolName: 'lock-screen',
      toolArgs: {},
      responseMessage: 'Locking your screen now.',
    };
  }

  // 4. Take Screenshot
  if (normalized.match(/^(?:take a screenshot|screenshot|capture screen)/)) {
    return {
      matched: true,
      toolName: 'take-screenshot',
      toolArgs: {},
      responseMessage: 'Taking a screenshot.',
    };
  }

  // 5. Volume Control
  const volMatch = normalized.match(/^(?:set volume to|volume|set volume)\s+(\d+)/);
  if (volMatch) {
    return {
      matched: true,
      toolName: 'set-volume',
      toolArgs: { level: parseInt(volMatch[1], 10) },
      responseMessage: `Setting volume to ${volMatch[1]}%.`,
    };
  }

  // 6. Read Directory / File (basic)
  const dirMatch = normalized.match(/^(?:list|read|show)\s+(?:dir|directory|folder)\s+"?([^"]+)"?/);
  if (dirMatch) {
    return {
      matched: true,
      toolName: 'read-directory',
      toolArgs: { path: dirMatch[1] },
      responseMessage: `Listing directory ${dirMatch[1]}.`,
    };
  }

  return { matched: false };
}
