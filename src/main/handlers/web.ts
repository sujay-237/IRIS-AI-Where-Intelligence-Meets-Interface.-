import { ipcMain, shell } from 'electron';
import axios from 'axios';

async function duckDuckGo(query: string) {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const { data } = await axios.get(url, { timeout: 8000 });
    const results: { title: string; url: string; snippet: string }[] = [];
    if (data.AbstractText && data.AbstractURL) {
      results.push({ title: data.Heading || query, url: data.AbstractURL, snippet: data.AbstractText });
    }
    if (Array.isArray(data.RelatedTopics)) {
      for (const t of data.RelatedTopics.slice(0, 8)) {
        if (t.Text && t.FirstURL) {
          results.push({
            title: t.Text.split(' - ')[0] || t.Text.slice(0, 80),
            url: t.FirstURL,
            snippet: t.Text,
          });
        }
      }
    }
    return results;
  } catch {
    return [];
  }
}

async function tavilySearch(query: string, apiKey: string) {
  try {
    const { tavily } = await import('@tavily/core');
    const tv = tavily({ apiKey });
    const res = await tv.search(query, { searchDepth: 'basic', maxResults: 8 });
    return (res.results || []).map((r: any) => ({
      title: r.title,
      url: r.url,
      snippet: r.content || '',
    }));
  } catch {
    return [];
  }
}

export function registerWebHandlers(): void {
  ipcMain.handle('web-search', async (_e, { query }: { query: string }) => {
    const results = await duckDuckGo(query);
    return { results };
  });

  ipcMain.handle('get-weather', async (_e, { city }: { city: string }) => {
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
      const geoRes = await axios.get(geoUrl, { timeout: 6000 });
      const loc = geoRes.data.results?.[0];
      if (!loc) return { weather: null };
      const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
      const wxRes = await axios.get(wxUrl, { timeout: 6000 });
      const c = wxRes.data.current;
      const codeMap: Record<number, string> = {
        0: 'Clear', 1: 'Mostly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
        45: 'Foggy', 48: 'Rime Fog', 51: 'Light Drizzle', 53: 'Drizzle',
        55: 'Heavy Drizzle', 61: 'Light Rain', 63: 'Rain', 65: 'Heavy Rain',
        71: 'Light Snow', 73: 'Snow', 75: 'Heavy Snow', 80: 'Rain Showers',
        81: 'Heavy Showers', 95: 'Thunderstorm', 96: 'Thunderstorm + Hail',
        99: 'Severe Thunderstorm',
      };
      return {
        weather: {
          city: loc.name,
          temp: Math.round(c.temperature_2m),
          condition: codeMap[c.weather_code] || 'Unknown',
          humidity: c.relative_humidity_2m,
          wind: c.wind_speed_10m,
        },
      };
    } catch {
      return { weather: null };
    }
  });

  ipcMain.handle('get-stock', async (_e, { ticker }: { ticker: string }) => {
    try {
      const symbol = ticker.toUpperCase();
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=5d`;
      const { data } = await axios.get(url, {
        timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      });
      const meta = data?.chart?.result?.[0]?.meta;
      if (!meta) return { stock: null };
      const price = meta.regularMarketPrice || meta.previousClose;
      const prev = meta.chartPreviousClose || meta.previousClose;
      const change = price - prev;
      return {
        stock: {
          ticker: symbol,
          price: Number(price.toFixed(2)),
          change: Number(change.toFixed(2)),
          name: meta.longName || meta.shortName || symbol,
        },
      };
    } catch {
      return { stock: null };
    }
  });

  ipcMain.handle('open-url', async (_e, { url }: { url: string }) => {
    try {
      await shell.openExternal(url);
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('deep-research', async (_e, { topic }: { topic: string }) => {
    try {
      let apiKey = '';
      try {
        const fs = require('fs');
        const path = require('path');
        const sp = path.join(require('electron').app.getPath('userData'), 'iris-settings.json');
        if (fs.existsSync(sp)) {
          const settings = JSON.parse(fs.readFileSync(sp, 'utf8'));
          apiKey = settings.tavilyApiKey || '';
        }
      } catch {}

      let results: { title: string; url: string; snippet: string }[] = [];
      if (apiKey) {
        results = await tavilySearch(topic, apiKey);
      }
      if (results.length === 0) {
        const variants = [topic, `${topic} explained`, `${topic} guide`];
        const all: { title: string; url: string; snippet: string }[] = [];
        for (const v of variants) {
          const r = await duckDuckGo(v);
          all.push(...r);
        }
        // Dedup by URL
        const seen = new Set();
        results = all.filter((r) => {
          if (seen.has(r.url)) return false;
          seen.add(r.url);
          return true;
        });
      }

      const report = results.map((r, i) => `[${i + 1}] ${r.title}\n${r.snippet}\nSource: ${r.url}`).join('\n\n');
      const sources = results.map((r) => r.url);
      return { report: report || 'No results found.', sources };
    } catch (e) {
      return { report: `Research failed: ${(e as Error).message}`, sources: [] };
    }
  });
}
