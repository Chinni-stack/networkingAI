// server.js
const express = require('express');
const path = require('path');

require('./db'); // loads .env — keep this BEFORE any route file that reads process.env

const app = express();

// Render (and most PaaS) run behind a reverse proxy; trust it so req.ip / req.protocol are correct.
app.set('trust proxy', 1);

// ─────────────────────────────────────────────────────────────────────────────
// Body parsers
//   Must come BEFORE every route that reads req.body (including the auth OTP
//   endpoints). 300mb is intentionally huge so base64-encoded resume PDFs
//   can be sent through /api/messages/linkedin/send without a 413.
// ─────────────────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '300mb' }));
app.use(express.urlencoded({ extended: true, limit: '300mb' }));

// ─────────────────────────────────────────────────────────────────────────────
// Phone OTP login
//   Registered before other routes and before the SPA catch-all, per the
//   original requirement. Because express.json() is above, req.body is
//   already populated for OTP POST endpoints.
// ─────────────────────────────────────────────────────────────────────────────
app.use(require('./routes/auth'));

// ─────────────────────────────────────────────────────────────────────────────
// API routers
//   Mount the MORE-SPECIFIC path first so /api does not swallow /api/messages/*.
// ─────────────────────────────────────────────────────────────────────────────
app.use('/api/messages', require('./routes/messages'));
app.use('/api', require('./routes/api'));

// Unknown /api paths must return JSON 404, never the SPA index.html.
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// ─────────────────────────────────────────────────────────────────────────────
// Health check (Render / uptime monitors)
// ─────────────────────────────────────────────────────────────────────────────
app.get('/healthz', (req, res) => res.json({ ok: true, uptime: process.uptime() }));

// ─────────────────────────────────────────────────────────────────────────────
// Static assets (index.html, JS, CSS, images)
// ─────────────────────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ─────────────────────────────────────────────────────────────────────────────
// SPA catch-all for non-API GET requests.
//   Using app.use() + method check works on both Express 4 and Express 5.
//   (The old app.get('*', ...) throws "Missing parameter name" on Express 5.)
// ─────────────────────────────────────────────────────────────────────────────
const indexFile = path.join(__dirname, 'public', 'index.html');
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(indexFile, (err) => { if (err) next(err); });
});

// ─────────────────────────────────────────────────────────────────────────────
// Central error handler — must be LAST and take 4 arguments.
//   Turns body-parser and route errors into the JSON shape the frontend
//   already expects ({ error: "..." }).
// ─────────────────────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────────────────────
// Listen
// ─────────────────────────────────────────────────────────────────────────────
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Running on port ${port}`));