import { createTrackerFetcher, loadTrackerConfig } from '../server/trackerService.js';

let cachedFetcher = null;
let cachedSignature = '';

function getFetcher() {
  const config = loadTrackerConfig(process.env);
  const signature = `${config.appsScriptUri}|${config.appsScriptApiKey}|${config.appsScriptApiKeyParam}|${config.sheetTimeZone}|${config.cacheTtlMs}`;
  if (!cachedFetcher || cachedSignature !== signature) {
    cachedFetcher = createTrackerFetcher(config);
    cachedSignature = signature;
  }
  return cachedFetcher;
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
}

export default async function handler(req, res) {
  setSecurityHeaders(res);

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  let getTrackerData;
  try {
    getTrackerData = getFetcher();
  } catch (err) {
    return res.status(500).json({
      error: err.message || 'Server configuration error.',
    });
  }

  try {
    const refreshParam = req.query?.refresh;
    const forceRefresh = refreshParam === '1' || refreshParam === 'true';
    const payload = await getTrackerData({ forceRefresh });
    return res.status(200).json(payload);
  } catch (err) {
    return res.status(502).json({
      error: err.message || 'Unable to load admission call data.',
    });
  }
}
