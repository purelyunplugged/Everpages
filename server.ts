import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Public Spotify configuration endpoint (PKCE uses only the public Client ID; no Client Secret is used)
  app.get('/api/spotify/config', (_req, res) => {
    const clientId =
      (process.env.SPOTIFY_CLIENT_ID || process.env.VITE_SPOTIFY_CLIENT_ID || '').trim();
    const appUrl = (process.env.APP_URL || '').trim();
    res.json({
      configured: clientId.length > 0,
      clientId,
      appUrl,
    });
  });

  // Lightweight OAuth callback handler for popup-based Spotify PKCE inside the AI Studio iframe
  // Intentionally renders a minimal static HTML page (never loads the full SPA inside the popup)
  app.get(['/spotify-callback', '/spotify-callback/'], (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Everpages Radio — Spotify Authorization</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #FBF4EC;
        color: #633F34;
        font-family: Georgia, serif;
        text-align: center;
        padding: 24px;
      }
      .card {
        max-width: 380px;
        background: #F5E6D4;
        border: 1px solid rgba(99, 63, 52, 0.25);
        border-radius: 16px;
        padding: 28px 24px;
      }
      h1 {
        margin: 0 0 8px;
        font-size: 20px;
        color: #5B0435;
      }
      p {
        margin: 0;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 13px;
        line-height: 1.5;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Everpages Radio</h1>
      <p id="status">Completing Spotify connection...</p>
    </div>
    <script>
      (function () {
        var params = new URLSearchParams(window.location.search);
        var payload = {
          type: 'EVERPAGES_SPOTIFY_CALLBACK',
          code: params.get('code'),
          state: params.get('state'),
          error: params.get('error')
        };
        var statusEl = document.getElementById('status');
        if (window.opener && !window.opener.closed) {
          try {
            window.opener.postMessage(payload, window.location.origin);
          } catch (e) {
            window.opener.postMessage(payload, '*');
          }
          if (statusEl) {
            statusEl.textContent = payload.error
              ? 'Spotify authorization was cancelled or declined. You can close this window.'
              : 'Connected! Returning to Everpages Radio...';
          }
          setTimeout(function () {
            window.close();
          }, 350);
        } else {
          try {
            sessionStorage.setItem('everpages_spotify_pending_callback', JSON.stringify(payload));
          } catch (e) {}
          window.location.replace('/');
        }
      })();
    </script>
  </body>
</html>`);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Everpages server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
