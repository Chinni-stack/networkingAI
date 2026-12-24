// routes/auth.js. Phone OTP login with Twilio Verify and a signed cookie.
const express = require('express'), crypto = require('crypto'), path = require('path');

const { TWILIO_ACCOUNT_SID: SID, TWILIO_AUTH_TOKEN: TOKEN, TWILIO_VERIFY_SID: SERVICE, SESSION_SECRET: SECRET, ALLOWED_PHONES = '' } = process.env;
const allowed = ALLOWED_PHONES.split(',').map(x => x.trim()).filter(Boolean);
const missing = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_VERIFY_SID', 'SESSION_SECRET', 'ALLOWED_PHONES'].filter(k => !process.env[k]);
if (missing.length) throw new Error('Missing in .env: ' + missing.join(', '));
if (SECRET.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters.');
if (!allowed.length) throw new Error('ALLOWED_PHONES has no phone number.');

const WEEK = 7 * 864e5;
const sign = v => crypto.createHmac('sha256', SECRET).update(v).digest('base64url');
const session = req => {
  const [phone, exp, mac] = ((/(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie || '') || [])[1] || '').split('.');
  if (!mac || !allowed.includes(phone) || !(Number(exp) > Date.now())) return false;
  const a = Buffer.from(mac), b = Buffer.from(sign(`${phone}.${exp}`));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// At most 5 tries per 10 minutes for each key.
const hits = new Map();
const limited = key => {
  const now = Date.now(), list = (hits.get(key) || []).filter(t => now - t < 600000);
  if (list.length >= 5) return true;
  hits.set(key, [...list, now]);
  return false;
};

const twilio = (endpoint, body) => fetch(`https://verify.twilio.com/v2/Services/${SERVICE}/${endpoint}`, {
  method: 'POST',
  signal: AbortSignal.timeout(15000),
  headers: {
    authorization: 'Basic ' + Buffer.from(`${SID}:${TOKEN}`).toString('base64'),
    'content-type': 'application/x-www-form-urlencoded',
  },
  body: new URLSearchParams(body),
});

const router = express.Router();
router.use('/auth', express.json({ limit: '2kb' })); // small limit for the login routes only

// The login page and its styles are open to everyone.
const file = name => path.join(__dirname, '..', 'public', name);
router.get('/login', (req, res) => res.sendFile(file('login.html')));
router.get('/login.css', (req, res) => res.sendFile(file('login.css')));

router.post('/auth/send', async (req, res) => {
  const phone = String(req.body?.phone || '');
  if (limited('send|' + req.ip)) return res.status(429).json({ error: 'Too many tries. Wait 10 minutes.' });
  try {
    if (allowed.includes(phone)) {
      const r = await twilio('Verifications', { To: phone, Channel: 'sms' });
      if (!r.ok) console.error('Twilio send failed:', r.status, await r.text());
    }
  } catch (e) { console.error('Twilio send failed:', e.message); }
  res.json({ ok: true }); // same answer for every number
});

router.post('/auth/verify', async (req, res) => {
  const phone = String(req.body?.phone || ''), code = String(req.body?.code || '');
  if (limited('check|' + req.ip)) return res.status(429).json({ error: 'Too many tries. Wait 10 minutes.' });
  const wrong = () => res.status(401).json({ error: 'Wrong or expired code.' });
  if (!allowed.includes(phone) || !/^\d{4,10}$/.test(code)) return wrong();
  try {
    const r = await twilio('VerificationCheck', { To: phone, Code: code });
    if (!r.ok || (await r.json()).status !== 'approved') return wrong();
  } catch {
    return res.status(502).json({ error: 'Could not reach Twilio. Try again.' });
  }
  const value = `${phone}.${Date.now() + WEEK}`;
  res.cookie('sid', `${value}.${sign(value)}`, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: WEEK, encode: String });
  res.json({ ok: true });
});

router.get('/logout', (req, res) => {
  res.clearCookie('sid');
  res.redirect('/login');
});

// Everything below this line needs a signed-in user.
router.use((req, res, next) => {
  if (req.path === '/api/health' || session(req)) return next();
  if (req.path.startsWith('/api')) return res.status(401).json({ error: 'Sign in again.' });
  res.redirect('/login');
});

module.exports = router;