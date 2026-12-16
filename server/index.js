import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTrackerFetcher } from './trackerService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function loadConfig() {
  const appsScriptUri = process.env.APPS_SCRIPT_URI?.trim();

  if (!appsScriptUri) {
    throw new Error('Missing APPS_SCRIPT_URI in environment.');
  }

  const rawCacheTtl = Number(process.env.CACHE_TTL_MS);
  return {
    port: Number(process.env.PORT) || 3001,
    nodeEnv: process.env.NODE_ENV || 'development',
    appsScriptUri,
    appsScriptApiKey: process.env.APPS_SCRIPT_API_KEY?.trim() || '',
    appsScriptApiKeyParam: process.env.APPS_SCRIPT_API_KEY_PARAM?.trim() || 'apiKey',
    sheetTimeZone: process.env.SHEET_TIMEZONE?.trim() || 'Asia/Kolkata',
    cacheTtlMs: Number.isFinite(rawCacheTtl) && rawCacheTtl >= 0 ? rawCacheTtl : 30000,
  };
}

export function createApp(customConfig) {
  const config = customConfig || loadConfig();
  const getTrackerData = createTrackerFetcher(config);
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Baseline security headers; keep upstream URI completely hidden from client responses
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'admission-call-tracker' });
  });

  app.get('/api/calls', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const payload = await getTrackerData({ forceRefresh });
      return res.json(payload);
    } catch (err) {
      return res.status(502).json({
        error: err.message || 'Unable to load admission call data.',
      });
    }
  });

  // Serve built frontend when dist exists
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  const config = loadConfig();
  const app = createApp(config);
  app.listen(config.port, () => {
    console.log(
      `[Admission Call Tracker] Secure proxy & dashboard listening on http://localhost:${config.port}`,
    );
  });
}
