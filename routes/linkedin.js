// routes/linkedin.js
// Mounted in routes/messages.js: require('./linkedin')(router, { ai, obj, clip, wrap, bad });
module.exports = (router, { ai, obj, clip, wrap, bad }) => {
  const cfg = () => {
    const raw = String(process.env.UNIPILE_DSN || '').trim();
    const dsn = raw ? (raw.startsWith('http') ? raw.replace(/\/+$/, '') : 'https://' + raw.replace(/\/+$/, '')) : '';
    return {
      dsn,
      key: String(process.env.UNIPILE_ACCESS_TOKEN || '').trim(),
      acc: String(process.env.UNIPILE_ACCOUNT_ID || '').trim(),
    };
  };
  const on = () => { const c = cfg(); return !!(c.dsn && c.key && c.acc); };

  setTimeout(() => {
    const c = cfg();
    console.log('[linkedin] Unipile config:', {
      configured: !!(c.dsn && c.key && c.acc),
      dsn: c.dsn || '(missing)',
      hasToken: !!c.key,
      hasAccountId: !!c.acc,
    });
  }, 0);

  async function call(path, method = 'GET', body) {
    const c = cfg();
    const r = await fetch(c.dsn + path, {
      method,
      headers: { 'X-API-KEY': c.key, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    const raw = await r.text();
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch {}
    if (!r.ok) {
      const msg = (data && (data.detail || data.message || data.title)) || `Unipile HTTP ${r.status}`;
      const e = new Error(msg);
      e.status = r.status;
      e.code = (data && (data.code || data.type)) || '';
      throw e;
    }
    return data;
  }

  const slugOf = u => {
    const m = /linkedin\.com\/in\/([^/?#\s]+)/i.exec(String(u || ''));
    return m ? decodeURIComponent(m[1]) : '';
  };

  async function providerIdFor(url) {
    const c = cfg();
    const slug = slugOf(url);
    if (!slug) throw new Error('Not a LinkedIn profile URL.');
    const p = await call(`/api/v1/users/${encodeURIComponent(slug)}?account_id=${encodeURIComponent(c.acc)}`);
    const id = p && (p.provider_id || p.providerId || p.id);
    if (!id) throw new Error('Could not resolve the LinkedIn member id for this profile.');
    return id;
  }

  /* ================================================================
     STATUS + DIAGNOSE
     ================================================================ */
  router.get('/linkedin/status', wrap(async (q, s) => {
    const c = cfg();
    s.json({
      configured: on(),
      dsn: c.dsn ? c.dsn.replace(/:\/\/[^@]+@/, '://***@') : '',
      hasToken: !!c.key,
      hasAccountId: !!c.acc,
    });
  }));

  /* NEW — full diagnostic: config + account + optional URL probe */
  router.post('/linkedin/diagnose', wrap(async (q, s) => {
    const c = cfg();
    const out = {
      env: {
        dsn: c.dsn ? c.dsn.replace(/:\/\/[^@]+@/, '://***@') : 'MISSING',
        token: c.key ? 'set (' + c.key.length + ' chars)' : 'MISSING',
        accountId: c.acc ? 'set' : 'MISSING',
        configured: on(),
      },
      checks: [],
    };
    if (!on()) {
      out.error = 'Unipile not configured. Set UNIPILE_DSN, UNIPILE_ACCESS_TOKEN, UNIPILE_ACCOUNT_ID in .env and restart.';
      return s.json(out);
    }

    /* Check 1: list accounts */
    try {
      const accs = await call('/api/v1/accounts');
      const list = Array.isArray(accs) ? accs : (accs && (accs.items || accs.accounts)) || [];
      out.checks.push({ name: 'list accounts', ok: true, count: list.length });

      const mine = list.find(a =>
        String(a.id) === c.acc ||
        String(a.account_id) === c.acc ||
        String(a.provider_id) === c.acc
      );
      if (mine) {
        const state = mine.status || mine.state || mine.connection_status || 'unknown';
        const type  = mine.type  || mine.provider || 'unknown';
        out.checks.push({
          name: 'account found',
          ok: true,
          account: { id: mine.id || mine.account_id, type, state },
        });
        if (String(type).toLowerCase().indexOf('linkedin') === -1) {
          out.checks.push({
            name: 'linkedin check',
            ok: false,
            error: `Account type is "${type}" — not LinkedIn. Send will fail.`,
          });
        }
        const badStates = ['error', 'disconnected', 'credentials_expired', 'challenge', 'restricted', 'not_connected'];
        if (badStates.includes(String(state).toLowerCase())) {
          out.checks.push({
            name: 'linkedin state',
            ok: false,
            error: `Account state is "${state}". Reconnect LinkedIn in the Unipile dashboard.`,
          });
        }
      } else {
        out.checks.push({
          name: 'account found',
          ok: false,
          error: `UNIPILE_ACCOUNT_ID "${c.acc}" not in account list. IDs: ${list.map(a => a.id || a.account_id).join(', ')}`,
        });
      }
    } catch (e) {
      out.checks.push({ name: 'list accounts', ok: false, error: e.message });
    }

    /* Check 2: optional URL probe */
    const testUrl = String(q.body && q.body.url || '').trim();
    if (testUrl) {
      try {
        const pid = await providerIdFor(testUrl);
        out.checks.push({ name: 'resolve profile', ok: true, providerId: pid, url: testUrl });
      } catch (e) {
        out.checks.push({ name: 'resolve profile', ok: false, error: e.message, url: testUrl });
      }
    }

    out.ok = out.checks.every(x => x.ok);
    s.json(out);
  }));

  /* ================================================================
     SEND — with full error classification
     ================================================================ */
  router.post('/linkedin/send', wrap(async (q, s) => {
    if (!on()) return bad(s, 'LinkedIn sending is not configured. Set UNIPILE_DSN, UNIPILE_ACCESS_TOKEN and UNIPILE_ACCOUNT_ID in .env and restart the server.', 501);

    const c = cfg();
    const url = String((q.body && q.body.url) || '').trim();
    const text = clip(q.body && q.body.message, 1800);
    const name = clip(q.body && q.body.name, 100);
    if (!slugOf(url)) return bad(s, 'A valid LinkedIn profile URL is required.', 400);
    if (text.length < 10) return bad(s, 'The message is empty.', 400);

    /* FIX 1: wrap providerIdFor so failures return 422, not 500 */
    let providerId;
    try {
      providerId = await providerIdFor(url);
    } catch (e) {
      console.error('[linkedin/send] providerIdFor failed:', { url, error: e.message, status: e.status });
      return bad(s, `Could not find this person on LinkedIn (${e.message}). The profile URL may be invalid or the member is not visible to your account.`, 422);
    }

    const chatIdIn = clip(q.body && q.body.chatId, 200) || '';
    let chatId = chatIdIn;

    try {
      if (chatId) {
        await call(`/api/v1/chats/${encodeURIComponent(chatId)}/messages`, 'POST', { text });
        console.log(`[linkedin/send] sent via existing chat ${chatId} to ${name || url}`);
      } else {
        const chat = await call('/api/v1/chats', 'POST', {
          account_id: c.acc,
          attendees_ids: [providerId],
          text,
        });
        chatId = (chat && (chat.chat_id || chat.id || chat.chatId)) || '';
        console.log(`[linkedin/send] new chat ${chatId || '(empty)'} for ${name || url} (providerId=${providerId})`);
      }
    } catch (e) {
      const msg = String(e.message || '');
      console.error('[linkedin/send] Unipile error:', { status: e.status, code: e.code, msg, name, url });
      if (e.status === 403 || /subscription_required/i.test(msg)) {
        return bad(s, 'This person is not a 1st-degree LinkedIn connection. Send a connection request first, then retry.', 409);
      }
      if (/insufficient_permissions/i.test(msg)) {
        return bad(s, 'Your Unipile account does not have the LinkedIn Messaging product enabled. Enable it in the Unipile dashboard (Accounts → Products).', 403);
      }
      if (e.status === 404) {
        return bad(s, 'LinkedIn user not found via Unipile. The profile URL may be stale.', 404);
      }
      if (e.status === 401) {
        return bad(s, 'Unipile rejected the API token. Check UNIPILE_ACCESS_TOKEN in .env.', 401);
      }
      return bad(s, `Unipile send failed: ${msg}`, 502);
    }

    /* FIX 2: empty chatId is a failure, not success */
    if (!chatId) {
      return bad(s, 'Unipile returned no chat id — the message may not have been sent. Check Unipile dashboard.', 502);
    }

    s.json({ ok: true, chatId, providerId });
  }));

  /* ================================================================
     CHECK / REPLY / AI HELPERS (unchanged)
     ================================================================ */
  router.post('/linkedin/check', wrap(async (q, s) => {
    if (!on()) return bad(s, 'LinkedIn is not configured.', 501);
    const c = cfg();
    const chatId = clip(q.body && q.body.chatId, 200);
    const since = Number(q.body && q.body.since) || 0;
    if (!chatId) return bad(s, 'chatId is required.');

    try {
      const data = await call(`/api/v1/chats/${encodeURIComponent(chatId)}/messages?account_id=${encodeURIComponent(c.acc)}&limit=20`);
      const items = Array.isArray(data && data.items) ? data.items : Array.isArray(data) ? data : [];
      const messages = items
        .map(m => ({
          id: String(m.id || m.message_id || ''),
          text: String(m.text || m.body || ''),
          fromMe: !!(m.is_sender || m.from_me || m.sender_id === c.acc),
          at: Date.parse(m.created_at || m.timestamp || m.date || 0) || 0,
        }))
        .filter(m => m.text && m.at > since)
        .sort((a, b) => a.at - b.at);
      s.json({ messages, latest: messages.length ? messages[messages.length - 1].at : since });
    } catch (e) {
      /* Unipile 404 → return 200 + notFound so client stops polling */
      const msg = String(e.message || '');
      if (e.status === 404 || /not\s*found|chat\s*not\s*found/i.test(msg)) {
        return s.json({ messages: [], latest: since, notFound: true });
      }
      throw e;
    }
  }));

  router.post('/linkedin/reply', wrap(async (q, s) => {
    if (!on()) return bad(s, 'LinkedIn is not configured.', 501);
    const chatId = clip(q.body && q.body.chatId, 200);
    const history = Array.isArray(q.body && q.body.history) ? q.body.history.slice(-12) : [];
    if (!chatId) return bad(s, 'chatId is required.');
    if (!history.length) return bad(s, 'No conversation to reply to.');

    const transcript = history.map(m => `${m.fromMe ? 'You' : 'Them'}: ${clip(m.text, 500)}`).join('\n');
    const out = obj(await ai(
`You are helping the user follow up on a referral request sent over LinkedIn.
Write the next short, polite LinkedIn reply (max 45 words) that moves the conversation forward.
If the conversation is clearly finished (they said no, or the user already thanked them and nothing is pending), reply with {"reply":"","stop":true}.
Never invent facts about the user. Do not promise anything the user did not offer. No emojis. No links.
Reply with JSON only: {"reply":"","stop":false}`,
      transcript, 600, true));

    const reply = clip(out && out.reply, 900);
    if ((out && out.stop) || reply.length < 2) return s.json({ sent: false, stop: true });
    await call(`/api/v1/chats/${encodeURIComponent(chatId)}/messages`, 'POST', { text: reply });
    s.json({ sent: true, reply });
  }));

  router.post('/linkedin/ai-shorten', wrap(async (q, s) => {
    const text = clip(q.body && q.body.text, 1500);
    if (text.length < 20) return bad(s, 'Draft too short to shorten.');
    const out = obj(await ai(
`Rewrite this LinkedIn referral message to at most 45 words.
Keep the ask (referral for the role) and every fact the user stated. Do not invent facts.
Reply with JSON only: {"text":""}`,
      text, 400, true));
    const result = clip(out && out.text, 1500);
    if (!result) return bad(s, 'Could not shorten the draft.');
    s.json({ text: result });
  }));

  router.post('/linkedin/ai-improve', wrap(async (q, s) => {
    const text = clip(q.body && q.body.text, 1500);
    const person = clip(q.body && q.body.person, 300);
    if (text.length < 20) return bad(s, 'Draft too short to improve.');
    const out = obj(await ai(
`Improve this LinkedIn referral message for clarity, politeness and a natural tone. Do not add any facts the user did not state. Keep it under 60 words.
Context: the recipient is ${person || 'a hiring contact'}.
Reply with JSON only: {"text":""}`,
      text, 600, true));
    const result = clip(out && out.text, 1500);
    if (!result) return bad(s, 'Could not improve the draft.');
    s.json({ text: result });
  }));

  router.post('/linkedin/ai-check', wrap(async (q, s) => {
    const text = clip(q.body && q.body.text, 1500);
    const person = clip(q.body && q.body.person, 300);
    if (text.length < 20) return bad(s, 'Draft too short to check.');
    const out = obj(await ai(
`Check this LinkedIn referral draft for issues. Look for: false or unverifiable claims about the user, missing ask, overly formal or spammy tone, anything that should be changed.
Context: the recipient is ${person || 'a hiring contact'}.
Reply with JSON only: {"ok":true,"issues":["short issue text"]}`,
      text, 500, true));
    const ok = !!(out && out.ok);
    const issues = Array.isArray(out && out.issues) ? out.issues.slice(0, 5).map(x => clip(x, 200)).filter(Boolean) : [];
    s.json({ ok, issues });
  }));
};