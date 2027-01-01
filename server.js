// server.js
const express = require('express');
const path = require('path');

require('./db'); // loads .env — keep this BEFORE any route file that reads process.env

const app = express();

app.set('trust proxy', 1);

app.use(express.json({ limit: '300mb' }));
app.use(express.urlencoded({ extended: true, limit: '300mb' }));

/* ────────────────────────────────────────────────────────────────
   INTERNAL VOICE BYPASS
   Allows lib/voice-tools.js to call /api/messages/* from localhost
   without a session cookie. Set INTERNAL_VOICE_TOKEN in .env.
   Must run BEFORE routes/auth.js.
   ──────────────────────────────────────────────────────────────── */
app.use((req, res, next) => {
  const bypass = process.env.INTERNAL_VOICE_TOKEN;
  if (!bypass) return next();
  const sent = req.headers['x-internal-voice-token'];
  const remote = req.ip || req.socket.remoteAddress || '';
  const isLocal = /^(::ffff:)?127\.0\.0\.1$|^::1$/.test(remote);
  if (isLocal && sent === bypass) {
    req.user = req.user || { id: 'voice-agent', email: 'voice@internal' };
    req.auth = req.auth || { user: req.user, internal: true };
  }
  next();
});
/* ──────────────────────────────────────────────────────────────── */

app.use(require('./routes/auth'));

app.use('/api/messages', require('./routes/messages'));

/* ---------- VOICE: router + WebSocket attach ---------- */
const { router: voiceRouter, attachVoiceWebSocket } = require('./routes/voice');
app.use('/api/voice', voiceRouter);
/* ------------------------------------------------------ */
app.use('/api/data', require('./routes/data'));

app.use('/api', require('./routes/api'));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.get('/healthz', (req, res) => res.json({ ok: true, uptime: process.uptime() }));

app.use(express.static(path.join(__dirname, 'public')));

const indexFile = path.join(__dirname, 'public', 'index.html');
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(indexFile, (err) => { if (err) next(err); });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error('[server error]', err);
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload too large. Compress the file and try again.' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON in request body.' });
  }
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

const port = process.env.PORT || 3000;

const server = app.listen(port, () => console.log(`Running on port ${port}`));
attachVoiceWebSocket(server);