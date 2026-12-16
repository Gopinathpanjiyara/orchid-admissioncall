# Admission Call Tracker

**Admission Call Tracker** dashboard backed by a secure Node.js/Express API proxy that keeps your Google Apps Script URI hidden on the server and allows direct access to the dashboard.

## How the URI Is Secured

- **Server-side URI isolation**: `APPS_SCRIPT_URI` lives exclusively in server-side `.env` and is never shipped in the frontend bundle or returned in API responses.
- **Direct dashboard entry**: Opening the app loads `GET /api/calls` directly without any login or lock screen.
- **Optional upstream API key**: Set `APPS_SCRIPT_API_KEY` in `.env` so the server automatically attaches `?apiKey=<key>` and an `x-api-key` header when fetching your Google Apps Script URL.

## Quick Start

1. Run in development (API proxy + Vite dev server):
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.

2. Or build and run in production:
   ```bash
   npm run build
   npm start
   ```
   Open `http://localhost:3001`.

3. Run tests:
   ```bash
   npm test
   ```

## Optional: Enforce API Key Inside Google Apps Script

In your Google Apps Script `Code.gs`, store a secret in **Project Settings → Script Properties** (e.g. `API_KEY`) and validate `e.parameter.apiKey` in `doGet(e)`:

```javascript
function doGet(e) {
  const expectedKey = PropertiesService.getScriptProperties().getProperty('API_KEY');
  const providedKey = e?.parameter?.apiKey || '';
  if (expectedKey && providedKey !== expectedKey) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: 'Unauthorized' }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  // ...return your Daily Tracker JSON
}
```

Then set `APPS_SCRIPT_API_KEY=<same-key>` in `.env`.

# orchid-admissioncall
