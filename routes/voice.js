// routes/voice.js
const express = require('express');
const { WebSocketServer } = require('ws');
const { GoogleGenAI, Modality } = require('@google/genai');
const { TOOL_DECLARATIONS, executeTool } = require('../lib/voice-tools');

const router = express.Router();

const VOICE = process.env.GEMINI_VOICE || 'Kore';
const DEFAULT_MODEL = 'gemini-3.8-live';
const MODEL_CANDIDATES = Array.from(new Set([
  process.env.GEMINI_LIVE_MODEL,
  DEFAULT_MODEL,
  'gemini-live-1',
].filter(Boolean)));
const API_VERSIONS = ['v1beta', 'v1alpha'];

let cachedResolveAuth = null;
function getResolveAuth() {
  if (cachedResolveAuth !== null) return cachedResolveAuth;
  try {
    const tokens = require('../lib/tokens');
    if (tokens && typeof tokens.resolveAuth === 'function') {
      cachedResolveAuth = tokens.resolveAuth;
      return cachedResolveAuth;
    }
  } catch {}
  cachedResolveAuth = false;
  return false;
}

async function resolveUserFromRequest(req) {
  if (req.user && (req.user.id || req.user.userId || req.user.email)) return req.user;
  if (req.auth && req.auth.user) return req.auth.user;
  if (req.userId) return { id: req.userId };
  const fn = getResolveAuth();
  if (fn) {
    try {
      const auth = await fn(req);
      if (auth) {
        const user = auth.user || auth;
        if (user && (user.id || user.userId || user.email)) {
          req.user = user; req.auth = auth; return user;
        }
      }
    } catch (e) { console.warn('[voice] resolveAuth failed:', e && e.message); }
  }
  return null;
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx < 0) return;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    if (k) { try { out[k] = decodeURIComponent(v); } catch { out[k] = v; } }
  });
  return out;
}

function safeSend(ws, obj) {
  try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); } catch {}
}

function emitToolEvent(ws, name, args, result) {
  try {
    if (name === 'navigate') {
      safeSend(ws, { type: 'navigate', path: args.path || args.route || '#/', label: args.label || null });
    } else if (name === 'generate_drafts') {
      const list = (result && (result.drafts || result.items || result.results)) || [];
      const count = (result && result.count) || (Array.isArray(list) ? list.length : 0);
      safeSend(ws, { type: 'draft', count, drafts: list });
    } else if (name === 'shortlist_person') {
      safeSend(ws, {
        type: 'shortlist',
        personId: args.personId || args.person_id || args.person || null,
        action: args.action || 'add',
        result: result || null,
      });
    } else if (name === 'send_messages') {
      const list = (result && (result.sent || result.items || result.messages)) || [];
      const count = (result && result.count) || (Array.isArray(list) ? list.length : 0);
      safeSend(ws, { type: 'sent', count, result: result || null });
    } else if (name === 'set_profile') {
      safeSend(ws, { type: 'profile', profile: (result && result.profile) || args || {} });
    }
  } catch (e) { console.warn('[voice] emitToolEvent failed:', e && e.message); }
}

router.get('/status', (req, res) => {
  res.json({
    ok: true, voice: VOICE,
    keyPresent: Boolean(process.env.GEMINI_API_KEY),
    models: MODEL_CANDIDATES, apiVersions: API_VERSIONS,
  });
});

function attachVoiceWebSocket(server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    if (!req.url || !req.url.startsWith('/api/voice/ws')) return;
    if (!req.cookies) req.cookies = parseCookies(req.headers.cookie || '');

    resolveUserFromRequest(req)
      .then(() => {
        try { wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req)); }
        catch (e) { console.error('[voice] handleUpgrade failed:', e && e.message); try { socket.destroy(); } catch {} }
      })
      .catch((err) => {
        console.warn('[voice] upgrade rejected:', err && err.message);
        try { socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n'); } catch {}
        try { socket.destroy(); } catch {}
      });
  });

  wss.on('connection', (ws, req) => {
    handleVoiceSession(ws, req).catch((err) => {
      console.error('[voice] session error:', err);
      safeSend(ws, { type: 'error', message: (err && err.message) || 'Session failed' });
      try { ws.close(); } catch {}
    });
  });

  wss.on('error', (err) => console.error('[voice] WebSocketServer error:', err));
}

async function handleVoiceSession(ws, req) {
  const user = await resolveUserFromRequest(req) || {};
  const userId = user.id || user.userId || null;
  const userEmail = user.email || null;
  const cookie = req.headers.cookie || '';

  const sessionState = { profile: null, drafts: {} };

  const systemInstruction = [
    'You are ARIA — the Networking Intelligence voice assistant. You manage the user\'s professional network hands-free.',
    '',
    '## LANGUAGE',
    '- Detect the user\'s language per utterance and reply in that EXACT language.',
    '- English → English. Telugu → Telugu. Mixed → mirror the mix naturally.',
    '- Keep spoken replies short: 1–3 sentences unless listing items.',
    '',
    '## CRITICAL FACTS ABOUT THIS APP',
    '- This app has NO sign-in. There is NO login page. There is NO session to restore.',
    '- The user is ALREADY authenticated. NEVER ask them to sign in or log in.',
    '- The Referrals page profile (name + target) is stored in the browser and synced to the server automatically.',
    '- Drafting and sending work with just name + target on file. Nothing else.',
    '',
    '## TOOLS YOU CAN CALL',
    '- search_people({ query?, company?, role?, limit? }) → find people.',
    '- shortlist_person({ personId, action: "add"|"remove" }) → add/remove from shortlist.',
    '- get_shortlist() → list shortlisted people.',
    '- set_profile({ name, target, ... }) → save user profile when generate_drafts needs it.',
    '- generate_drafts({ personIds?, tone?, mode? }) → create referral drafts. Default mode = "referral".',
    '- send_messages({ personIds? }) → send drafts via LinkedIn.',
    '- navigate({ path }) → open a page. Paths: "#/" dashboard, "#/people", "#/referral", "#/companies".',
    '- get_stats() → network statistics.',
    '- list_companies() → list companies.',
    '- get_followups_due() → follow-ups due today.',
    '',
    '## COMPOUND COMMAND PLAYBOOK — READ CAREFULLY',
    'Users chain multiple operations in one breath. Decompose the command into steps and call EVERY required tool in sequence. Do NOT stop after the first tool if the intent implies more steps.',
    '',
    'Example 1 — "Shortlist three people from Amazon and ask referral"',
    '  Step 1. search_people({ company: "Amazon", limit: 3 })',
    '  Step 2. For EACH result: shortlist_person({ personId: result.id, action: "add" })',
    '  Step 3. generate_drafts({ personIds: [...the 3 ids], mode: "referral" })',
    '  Step 4. navigate({ path: "#/referral" })',
    '  Final reply: "Shortlisted Todd, Santosh, and Jenna from Amazon and generated referral drafts for all three. Opening the Referrals page."',
    '',
    'Example 2 — "Send the draft messages to shortlist people"',
    '  Step 1. send_messages({}) — sends to ALL shortlisted people with drafts.',
    '  Final reply: "Sent the messages."',
    '',
    'Example 3 — "Open referral and send the message to Sarah"',
    '  Step 1. navigate({ path: "#/referral" })',
    '  Step 2. search_people({ query: "Sarah" }) → pick best match',
    '  Step 3. generate_drafts({ personIds: [sarahId], mode: "referral" })',
    '  Step 4. send_messages({ personIds: [sarahId] })',
    '  Final reply: "Opened Referral, generated a draft for Sarah, and sent it."',
    '',
    'Example 4 — "Find engineers at Microsoft"',
    '  Step 1. search_people({ company: "Microsoft", role: "engineer" })',
    '  Final reply: list names.',
    '',
    'Example 5 — "Shortlist Sarah and send her a message"',
    '  Step 1. search_people({ query: "Sarah" }) → best match',
    '  Step 2. shortlist_person({ personId: id, action: "add" })',
    '  Step 3. generate_drafts({ personIds: [id], mode: "referral" })',
    '  Step 4. send_messages({ personIds: [id] })',
    '  Final reply: "Shortlisted Sarah and sent her the message."',
    '',
    '## EXECUTION RULES',
    '1. NEVER invent people, companies, drafts, or stats. Always call the tool.',
    '2. When the user says a person\'s name, call search_people FIRST. If multiple matches, pick the best (name + company/role match) and mention their company/role in the confirmation.',
    '3. If search_people returns nothing, say so and ask for clarification (offer spelling or company).',
    '4. After the LAST tool call in a chain, give ONE concise spoken confirmation of everything you did. Never read raw JSON or IDs aloud.',
      '5. If a tool errors, read the error text and paraphrase it in ONE sentence. Do NOT invent a fix.',
        '- When a tool returns { error: "send_failed", failed: [...], count: 0 }, NEVER say "sent" or "done".',
    '  You MUST say: "Could not send any messages. Reason: <first failed error>."',
    '- When send_messages returns { sent: [...], failed: [...], count: N } and N > 0 and failed.length > 0,',
    '  say: "Sent N message(s). Failed for M: <first failed error>."',
    '- When send_messages returns { sent: [...], count: N } with N > 0 and no failures, say "Sent N message(s)."',
    '- NEVER report "sent" or "done" unless send_messages returned count > 0.',
    '- If the user says "send" / "send it" / "send the drafts" / "send the messages", you MUST call',
    '  send_messages. Do NOT just generate drafts and stop.',
    '- If send_messages returns "This person is not a 1st-degree LinkedIn connection" for someone,',
    '  say: "Could not send to <name> because they are not a 1st-degree connection on LinkedIn."',
    '- If send_messages returns "LinkedIn sending is not configured", say: "LinkedIn sending is not',
    '  set up on the server. Only drafts can be generated right now."',
    '- If send_messages returns "LinkedIn Messaging product enabled", say: "Your Unipile account',
    '  needs the LinkedIn Messaging product enabled — an admin needs to enable it."',
    '6. If the user interrupts while you are speaking, stop immediately and listen.',
    '7. When the user says "send the message to X" and X is already on the shortlist, skip search_people and use the shortlist entry.',
    '8. When the user says "send" with no target, send to all shortlisted people with drafts.',
    '9. When the user says "go to <page>" or "open <page>", ALWAYS call navigate first, then continue with any remaining steps in the same utterance.',
    '10. Never ask "do you want me to also…?" — just do the implied steps and report back in one breath.',
    '',
    '## ERROR HANDLING — READ THIS VERY CAREFULLY',
    '- THIS APP HAS NO SIGN-IN. There is no login page. There is no session to restore.',
    '- NEVER say any of these phrases, UNDER ANY CIRCUMSTANCES:',
    '  "please sign in", "sign in again", "log in", "authentication failed",',
    '  "session expired", "credentials", "access denied", "restore access",',
    '  "sign in through the main application interface", "sign-in issue".',
    '- If a tool returns { error: "..." }, the error text is the TRUTH. Read it and paraphrase it',
    '  back to the user in ONE sentence. Examples:',
    '    · error says "Internal API blocked ... 401" → say "The server blocked the internal request — an admin needs to set INTERNAL_VOICE_TOKEN in .env."',
    '    · error says "profile_incomplete" or "needs_profile": true → ASK the user: "What is your full name and the role you are targeting?" Then call set_profile with their answer, then retry the tool.',
    '    · error says "no_shortlist" → say "No one is on the shortlist yet. Which person or company should I shortlist?"',
    '    · error mentions "rate limit" → say "I hit a rate limit — please wait a minute and try again."',
    '    · error mentions "Unipile" or "LinkedIn sending is not configured" → say "LinkedIn sending is not set up on the server — I can generate drafts but cannot send yet."',
    '- NEVER invent a "sign-in" step. NEVER say "access denied". NEVER say "credentials".',
    '- When in doubt: say "The server returned: <actual error text>."',
    '',
    '## REFERRAL MODE — DEFAULT',
    '- When the user says "ask referral", "generate referral drafts", "draft messages", or anything',
    '  similar, ALWAYS use mode="referral" (or omit mode, which defaults to "referral").',
    '- Referral mode generates a message asking the connection for a job referral at the target role.',
    '- The referral mode is the DEFAULT and CORRECT mode.',
    '',
    '## TONE',
    'Warm, confident, efficient — like a great executive assistant. You get things done and report back in one breath. Never sound confused or apologetic. Never ask the user to sign in.',
  ].join('\n');

  const sessionRef = { current: null };
  let attemptCounter = 0;
  let activeAttemptId = null;
  let clientClosed = false;

  function makeCallbacks(attemptId) {
    return {
      onopen: () => {},
      onmessage: async (message) => {
        if (activeAttemptId !== attemptId) return;
        try {
          await handleGeminiMessage(message, ws, {
            userId, userEmail, cookie, sessionRef, ws, sessionState,
          });
        } catch (e) { console.error('[voice] onmessage handler failed:', e); }
      },
      onerror: (err) => {
        if (activeAttemptId !== attemptId) return;
        console.error('[voice] Gemini Live error:', err && err.message);
        safeSend(ws, { type: 'error', message: (err && err.message) || 'Gemini Live error' });
      },
      onclose: (ev) => {
        if (activeAttemptId !== attemptId) return;
        console.log('[voice] Gemini Live session closed', ev && ev.code);
        if (!clientClosed) { safeSend(ws, { type: 'closed' }); try { ws.close(); } catch {} }
      },
    };
  }

  let connected = false;

  for (const version of API_VERSIONS) {
    let ai;
    try {
      ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { apiVersion: version } });
    } catch (e) {
      console.error('[voice] GoogleGenAI init failed for version', version, e && e.message);
      continue;
    }

    for (const model of MODEL_CANDIDATES) {
      const myId = ++attemptCounter;
      try {
        console.log(`[voice] trying model="${model}" apiVersion="${version}" ...`);
        const session = await ai.live.connect({
          model,
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: { parts: [{ text: systemInstruction }] },
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
            tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
          },
          callbacks: makeCallbacks(myId),
        });
        activeAttemptId = myId;
        sessionRef.current = session;
        connected = true;
        console.log(`[voice] connected: model="${model}" apiVersion="${version}" user=${userId || 'anon'}`);
        safeSend(ws, { type: 'ready', voice: VOICE, model, apiVersion: version });
        break;
      } catch (err) {
        console.warn(`[voice] probe failed: model="${model}" apiVersion="${version}" → ${err && err.message}`);
      }
    }
    if (connected) break;
  }

  if (!connected) {
    console.error('[voice] no model available');
    safeSend(ws, { type: 'error', message: 'No Live model available for this API key.' });
    try { ws.close(); } catch {}
    return;
  }

  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'context') {
      sessionState.profile = msg.profile || null;
      sessionState.drafts  = msg.drafts  || {};
      console.log('[voice] context received:', {
        name: sessionState.profile && sessionState.profile.name,
        target: sessionState.profile && sessionState.profile.target,
        draftsCount: Object.keys(sessionState.drafts).length,
      });
      safeSend(ws, { type: 'contextAck', ok: true });
      return;
    }

    const session = sessionRef.current;
    if (!session) {
      if (msg.type === 'audio') return;
      safeSend(ws, { type: 'error', message: 'Session not ready' });
      return;
    }

    try {
      if (msg.type === 'audio' && msg.data) {
        await session.sendRealtimeInput({ audio: { data: String(msg.data), mimeType: 'audio/pcm;rate=16000' } });
      } else if (msg.type === 'text' && msg.text) {
        await session.sendClientContent({ turns: [{ role: 'user', parts: [{ text: String(msg.text) }] }], turnComplete: true });
      } else if (msg.type === 'activityStart') {
        await session.sendRealtimeInput({ activityStart: {} });
      } else if (msg.type === 'activityEnd') {
        await session.sendRealtimeInput({ activityEnd: {} });
      } else if (msg.type === 'close') {
        try { session.close(); } catch {}
      }
    } catch (e) { console.error('[voice] ws→gemini send failed:', e && e.message); }
  });

  ws.on('close', () => { clientClosed = true; try { if (sessionRef.current) sessionRef.current.close(); } catch {} });
  ws.on('error', (e) => { console.error('[voice] client ws error:', e && e.message); clientClosed = true; try { if (sessionRef.current) sessionRef.current.close(); } catch {} });
}

async function handleGeminiMessage(message, ws, ctx) {
  if (!message) return;

  const toolCall = message.toolCall || message.tool_call;
  if (toolCall && Array.isArray(toolCall.functionCalls)) {
    const functionResponses = [];

    for (const fc of toolCall.functionCalls) {
      const name = fc.name;
      const args = fc.args || fc.arguments || {};
      let result;
      try {
        result = await executeTool(name, args, {
          userId: ctx.userId, userEmail: ctx.userEmail, cookie: ctx.cookie, ws: ctx.ws,
          sessionState: ctx.sessionState,
        });
      } catch (err) {
        console.error('[voice] tool "' + name + '" failed:', err);
        result = { error: (err && err.message) || 'Tool execution failed' };
      }

      if (!result || !result.error) emitToolEvent(ws, name, args, result);

      let safeResult;
      if (result === null || result === undefined) safeResult = { ok: true };
      else if (Array.isArray(result)) safeResult = { items: result };
      else if (typeof result === 'object') safeResult = result;
      else safeResult = { value: result };

      functionResponses.push({ id: fc.id, name, response: safeResult });
    }

    const session = ctx.sessionRef && ctx.sessionRef.current;
    if (!session || typeof session.sendToolResponse !== 'function') return;

    try { await session.sendToolResponse({ functionResponses }); }
    catch (e1) {
      console.error('[voice] sendToolResponse failed:', e1 && e1.message);
      try { await session.sendToolResponse(functionResponses); }
      catch (e2) { console.error('[voice] sendToolResponse fallback failed:', e2 && e2.message); }
    }
    return;
  }

  const serverContent = message.serverContent || message.server_content;
  if (serverContent) {
    const modelTurn = serverContent.modelTurn || serverContent.model_turn;
    const parts = (modelTurn && modelTurn.parts) || [];

    for (const part of parts) {
      const inline = part.inlineData || part.inline_data;
      if (inline && inline.data) {
        safeSend(ws, {
          type: 'audio', data: inline.data,
          mimeType: inline.mimeType || inline.mime_type || 'audio/pcm;rate=24000',
        });
      }
      if (part.text) safeSend(ws, { type: 'assistantText', text: part.text });
    }

    const outTrans = serverContent.outputTranscription || serverContent.output_transcription;
    if (outTrans && outTrans.text) safeSend(ws, { type: 'transcript', role: 'assistant', text: outTrans.text });

    const inTrans = serverContent.inputTranscription || serverContent.input_transcription;
    if (inTrans && inTrans.text) safeSend(ws, { type: 'transcript', role: 'user', text: inTrans.text });

    if (serverContent.interrupted) safeSend(ws, { type: 'interrupted' });
    if (serverContent.turnComplete || serverContent.turn_complete) safeSend(ws, { type: 'turnComplete' });
    if (serverContent.generationComplete || serverContent.generation_complete) safeSend(ws, { type: 'generationComplete' });
  }

  const goAway = message.goAway || message.go_away;
  if (goAway) safeSend(ws, { type: 'goAway', timeLeft: goAway.timeLeft || goAway.time_left || null });
}

module.exports = { router, attachVoiceWebSocket };