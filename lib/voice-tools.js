// lib/voice-tools.js
'use strict';

const db = require('../db');

/* ================================================================
   GEMINI TOOL DECLARATIONS
   ================================================================ */
const TOOL_DECLARATIONS = [
  {
    name: 'search_people',
    description: "Search the user's LinkedIn connections by name, company, or role keyword. Returns up to 20 matching people with id, name, company, position, band, starred flag.",
    parameters: {
      type: 'OBJECT',
      properties: {
        query:   { type: 'STRING', description: 'Name, company, or role keyword' },
        company: { type: 'STRING', description: 'Company name filter (substring match)' },
        role:    { type: 'STRING', description: 'Job title keyword filter (substring match)' },
        limit:   { type: 'NUMBER', description: 'Max results, default 10, max 20' },
      },
    },
  },
  {
    name: 'shortlist_person',
    description: 'Add a person to the shortlist or remove them from it. The shortlist is the "starred" flag on connections.',
    parameters: {
      type: 'OBJECT',
      properties: {
        personId: { type: 'NUMBER', description: 'Connection id from search_people or get_shortlist' },
        action:   { type: 'STRING', description: '"add" (default) or "remove"' },
      },
      required: ['personId'],
    },
  },
  {
    name: 'get_shortlist',
    description: "List everyone currently on the user's shortlist (starred connections).",
    parameters: { type: 'OBJECT', properties: {} },
  },
  {
    name: 'set_profile',
    description: "Save the user's name, target role, and background. Call this ONLY if generate_drafts/send_messages returns needs_profile:true — ask the user verbally for name and target, then call this, then retry generate_drafts. No sign-in required anywhere.",
    parameters: {
      type: 'OBJECT',
      properties: {
        name:       { type: 'STRING', description: "User's full name" },
        target:     { type: 'STRING', description: 'Target role or goal, e.g. "AI Engineer at Google"' },
        about:      { type: 'STRING', description: '1-3 lines about the user' },
        email:      { type: 'STRING', description: 'User email' },
        mobile:     { type: 'STRING', description: 'User mobile' },
        company:    { type: 'STRING', description: 'Current company' },
        experience: { type: 'STRING', description: 'e.g. "2 years"' },
      },
      required: ['name', 'target'],
    },
  },
  {
    name: 'generate_drafts',
    description: 'Generate personalised referral drafts for shortlisted people. Mode defaults to "referral" (asks connection for a job referral). If personIds is omitted, drafts for all shortlisted people. Requires profile — if missing, returns needs_profile:true. NO sign-in required.',
    parameters: {
      type: 'OBJECT',
      properties: {
        personIds: { type: 'ARRAY', items: { type: 'NUMBER' }, description: 'Person ids; omit to draft all shortlisted' },
        tone:      { type: 'STRING', description: 'friendly | formal | direct. Default: friendly' },
        mode:      { type: 'STRING', description: 'referral | roadmap | guidance | demo. Default: referral' },
      },
    },
  },
  {
    name: 'send_messages',
    description: 'Send drafts to shortlisted people via LinkedIn. Generates any missing drafts first. Requires profile. If personIds is omitted, sends to all shortlisted people. NO sign-in required.',
    parameters: {
      type: 'OBJECT',
      properties: {
        personIds: { type: 'ARRAY', items: { type: 'NUMBER' }, description: 'Person ids; omit to send to all shortlisted' },
      },
    },
  },
  {
    name: 'navigate',
    description: 'Open a page in the app.',
    parameters: {
      type: 'OBJECT',
      properties: { path: { type: 'STRING', description: '#/ dashboard, #/people, #/referral, #/companies' } },
      required: ['path'],
    },
  },
  {
    name: 'get_stats',
    description: 'Get network statistics: total connections, shortlisted count, AI-tagged count, company count.',
    parameters: { type: 'OBJECT', properties: {} },
  },
  {
    name: 'list_companies',
    description: "List top companies in the user's network with contact counts.",
    parameters: { type: 'OBJECT', properties: {} },
  },
  {
    name: 'get_followups_due',
    description: 'List shortlisted people who still need a message sent (no draft yet).',
    parameters: { type: 'OBJECT', properties: {} },
  },
];

/* ================================================================
   HELPERS
   ================================================================ */
const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const int = (v, lo, hi, d) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return d;
  return Math.round(Math.min(hi, Math.max(lo, n)));
};
const PORT = () => process.env.PORT || 3000;

/* ================================================================
   INTERNAL API CALL — forwards cookie + internal token so auth
   middleware does NOT block localhost voice-agent calls.
   ================================================================ */
async function postInternal(path, body, cookie = '') {
  const url = `http://127.0.0.1:${PORT()}${path}`;
  const headers = { 'content-type': 'application/json' };
  if (cookie) headers.cookie = cookie;
  if (process.env.INTERNAL_VOICE_TOKEN) {
    headers['x-internal-voice-token'] = process.env.INTERNAL_VOICE_TOKEN;
  }
  let r;
  try {
    r = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120000),
    });
  } catch (e) {
    throw new Error(`Internal API call failed (${path}): ${e.message}. This is a server networking problem, not a sign-in issue.`);
  }
  let data = null;
  try { data = await r.json(); } catch {}
  if (!r.ok) {
    const errMsg = (data && data.error) || `HTTP ${r.status}`;
    if (r.status === 401 || r.status === 403) {
      throw new Error(
        `Internal API blocked ${path} with HTTP ${r.status}. ` +
        `The user does NOT need to sign in — this is auth middleware rejecting localhost. ` +
        `Fix: set INTERNAL_VOICE_TOKEN in .env and restart. Underlying message: ${errMsg}`
      );
    }
    if (r.status === 429) throw new Error(`Rate limited: ${errMsg}. Wait 60 seconds and retry.`);
    throw new Error(errMsg);
  }
  return data || {};
}

/* ================================================================
   TOOL IMPLEMENTATIONS
   ================================================================ */

async function searchPeople(args = {}) {
  const q = clip(args.query, 80);
  const company = clip(args.company, 80);
  const role = clip(args.role, 80);
  const limit = int(args.limit, 1, 20, 10);

  const w = [], p = [];
  const add = (sql, v) => { p.push(v); w.push(sql.replace('?', () => '$' + p.length)); };

  if (q) {
    p.push('%' + q + '%');
    const n = p.length;
    w.push(`(name ILIKE $${n} OR company ILIKE $${n} OR position ILIKE $${n})`);
  }
  if (company) add('company ILIKE ?', '%' + company + '%');
  if (role)    add('position ILIKE ?', '%' + role + '%');

  const where = w.length ? 'WHERE ' + w.join(' AND ') : '';
  const rows = (await db.query(
    `SELECT id, name, url, company, position, band, starred
       FROM connections ${where}
      ORDER BY starred DESC, yoe DESC NULLS LAST, id
      LIMIT $${p.length + 1}`,
    [...p, limit]
  )).rows;

  return {
    items: rows.map(r => ({
      id: r.id, name: r.name, company: r.company, position: r.position,
      band: r.band, starred: !!r.starred, url: r.url,
    })),
    count: rows.length,
  };
}

async function shortlistPerson(args = {}) {
  const id = Number(args.personId);
  if (!Number.isInteger(id)) throw new Error('personId must be an integer.');
  const action = String(args.action || 'add').toLowerCase() === 'remove' ? 'remove' : 'add';
  const starred = action === 'add';
  const r = await db.query(
    'UPDATE connections SET starred = $1 WHERE id = $2 RETURNING id, name, company, position, starred',
    [starred, id]
  );
  if (!r.rows.length) throw new Error(`No connection found with id ${id}.`);
  return { person: r.rows[0], action };
}

async function getShortlist() {
  const rows = (await db.query(
    'SELECT id, name, company, position, band FROM connections WHERE starred ORDER BY yoe DESC NULLS LAST, id'
  )).rows;
  return { items: rows, count: rows.length };
}

async function setProfile(args = {}, ctx = {}) {
  const name = clip(args.name, 80);
  const target = clip(args.target, 200);
  if (!name || !target) throw new Error('Both name and target are required to save the profile.');

  const prev = (ctx.sessionState && ctx.sessionState.profile) || {};
  ctx.sessionState.profile = {
    ...prev,
    name,
    target,
    about:      clip(args.about, 600)      || prev.about      || '',
    email:      clip(args.email, 120)      || prev.email      || '',
    mobile:     clip(args.mobile, 40)      || prev.mobile     || '',
    company:    clip(args.company, 120)    || prev.company    || '',
    experience: clip(args.experience, 40)  || prev.experience || '',
    tone:       clip(args.tone, 20)        || prev.tone       || 'friendly',
    mode:       clip(args.mode, 20)        || prev.mode       || 'referral',
    resumeUrl:  prev.resumeUrl  || '',
    resumeName: prev.resumeName || '',
  };

  return { saved: true, profile: { name, target } };
}

async function generateDrafts(args = {}, ctx = {}) {
  const profile = (ctx.sessionState && ctx.sessionState.profile) || {};
  const name = clip(profile.name, 80);
  const target = clip(profile.target, 200);
  if (!name || !target) {
    return {
      error: 'profile_incomplete',
      needs_profile: true,
      message: 'The user has not saved their name and target. Ask them verbally: "What is your full name and the role you are targeting?" Then call set_profile with those values, then retry generate_drafts with the SAME arguments.',
    };
  }

  let ids = Array.isArray(args.personIds)
    ? args.personIds.map(Number).filter(Number.isInteger)
    : [];
  if (!ids.length) {
    const r = await db.query(
      'SELECT id FROM connections WHERE starred ORDER BY yoe DESC NULLS LAST, id LIMIT 10'
    );
    ids = r.rows.map(x => x.id);
  }
  if (!ids.length) {
    return {
      error: 'no_shortlist',
      message: 'No one is on the shortlist yet. Ask the user which person or company to shortlist first.',
    };
  }

  const mode = clip(args.mode, 20) || clip(profile.mode, 20) || 'referral';
  const data = await postInternal('/api/messages/draft', {
    ids: ids.slice(0, 10),
    tone: clip(args.tone, 20) || clip(profile.tone, 20) || 'friendly',
    mode,
    resumeUrl: profile.resumeUrl || '',
    resumeName: profile.resumeName || '',
    sender: {
      name, target,
      about:      clip(profile.about, 600),
      email:      clip(profile.email, 120),
      mobile:     clip(profile.mobile, 40),
      company:    clip(profile.company, 120),
      experience: clip(profile.experience, 40),
    },
  }, ctx.cookie);

  const drafts = Array.isArray(data.drafts) ? data.drafts : [];
  if (!drafts.length) throw new Error('The AI returned no drafts. Check your profile and try again.');

  ctx.sessionState.drafts = ctx.sessionState.drafts || {};
  for (const d of drafts) ctx.sessionState.drafts[d.id] = d.message;

  return { drafts, count: drafts.length, mode };
}

async function sendMessages(args = {}, ctx = {}) {
  const profile = (ctx.sessionState && ctx.sessionState.profile) || {};
  const name = clip(profile.name, 80);
  const target = clip(profile.target, 200);
  if (!name || !target) {
    return {
      error: 'profile_incomplete',
      needs_profile: true,
      message: 'The user has not saved their name and target. Ask them verbally for both, call set_profile, then retry send_messages with the SAME arguments.',
    };
  }

  let ids = Array.isArray(args.personIds)
    ? args.personIds.map(Number).filter(Number.isInteger)
    : [];
  if (!ids.length) {
    const r = await db.query(
      'SELECT id FROM connections WHERE starred ORDER BY yoe DESC NULLS LAST, id LIMIT 10'
    );
    ids = r.rows.map(x => x.id);
  }
  if (!ids.length) return { error: 'no_shortlist', message: 'No one is on the shortlist.' };

  ctx.sessionState.drafts = ctx.sessionState.drafts || {};
  const missing = ids.filter(id => !ctx.sessionState.drafts[id]);
  if (missing.length) {
    const genResult = await generateDrafts({ personIds: missing }, ctx);
    if (genResult && genResult.needs_profile) return genResult;
  }

  const people = (await db.query(
    'SELECT id, name, url FROM connections WHERE id = ANY($1)',
    [ids]
  )).rows;

  console.log('[voice-tools/sendMessages] starting', {
    requestedIds: ids.length,
    peopleCount: people.length,
    draftsAvailable: Object.keys(ctx.sessionState.drafts).length,
  });

  const sent = [], failed = [];
  for (const p of people) {
    const message = ctx.sessionState.drafts[p.id];
    if (!message) {
      failed.push({ id: p.id, name: p.name, error: 'No draft generated' });
      console.warn(`[voice-tools/sendMessages] no draft for ${p.name} (id=${p.id})`);
      continue;
    }
    if (!p.url) {
      failed.push({ id: p.id, name: p.name, error: 'LinkedIn URL missing in database' });
      console.warn(`[voice-tools/sendMessages] ${p.name} has no LinkedIn URL`);
      continue;
    }
    try {
      console.log(`[voice-tools/sendMessages] sending to ${p.name} → ${p.url}`);
      const data = await postInternal('/api/messages/linkedin/send', {
        url: p.url,
        message,
        name: p.name,
        profile: {
          name: profile.name,
          email: profile.email || '',
          mobile: profile.mobile || '',
          company: profile.company || '',
          experience: profile.experience || '',
          resumeName: profile.resumeName || '',
          resumeUrl: profile.resumeUrl || '',
          includeContact: true,
        },
        attachments: [],
      }, ctx.cookie);
      sent.push({ id: p.id, name: p.name, chatId: data.chatId || null });
      console.log(`[voice-tools/sendMessages] ✓ sent to ${p.name}, chatId=${data.chatId || 'none'}`);
      await new Promise(r => setTimeout(r, 1500));
    } catch (e) {
      failed.push({ id: p.id, name: p.name, error: e.message || 'Send failed' });
      console.error(`[voice-tools/sendMessages] ✗ failed for ${p.name}: ${e.message}`);
    }
  }

  console.log('[voice-tools/sendMessages] done', { sent: sent.length, failed: failed.length });

  /* If NOTHING was sent, return an explicit error so voice agent reports it clearly */
  if (sent.length === 0 && failed.length > 0) {
    return {
      error: 'send_failed',
      message: `Could not send to any of ${failed.length} people. First error: ${failed[0].error}`,
      sent: [],
      failed,
      count: 0,
    };
  }

  return { sent, failed, count: sent.length };
}

async function getStats() {
  const r = (await db.query(`
    SELECT count(*)::int AS total,
           count(*) FILTER (WHERE starred)::int AS shortlisted,
           count(*) FILTER (WHERE is_ai)::int AS ai_tagged,
           count(DISTINCT NULLIF(company, ''))::int AS companies
      FROM connections
  `)).rows[0];
  return r || { total: 0, shortlisted: 0, ai_tagged: 0, companies: 0 };
}

async function listCompanies() {
  const rows = (await db.query(
    "SELECT company, count(*)::int AS n FROM connections WHERE coalesce(company,'')<>'' GROUP BY company ORDER BY n DESC, company LIMIT 30"
  )).rows;
  return { items: rows, count: rows.length };
}

async function getFollowupsDue(ctx = {}) {
  const draftIds = Object.keys((ctx.sessionState && ctx.sessionState.drafts) || {})
    .map(Number).filter(Number.isInteger);
  const rows = (await db.query(
    'SELECT id, name, company, position, band FROM connections WHERE starred ORDER BY yoe DESC NULLS LAST, id LIMIT 20'
  )).rows;
  const pending = rows.filter(r => !draftIds.includes(r.id));
  return { items: pending, count: pending.length };
}

/* ================================================================
   DISPATCHER
   ================================================================ */
async function executeTool(name, args, ctx = {}) {
  switch (name) {
    case 'search_people':     return searchPeople(args || {}, ctx);
    case 'shortlist_person':  return shortlistPerson(args || {}, ctx);
    case 'get_shortlist':     return getShortlist(args || {}, ctx);
    case 'set_profile':       return setProfile(args || {}, ctx);
    case 'generate_drafts':   return generateDrafts(args || {}, ctx);
    case 'send_messages':     return sendMessages(args || {}, ctx);
    case 'navigate':          return { path: String((args && args.path) || '#/'), label: (args && args.label) || null };
    case 'get_stats':         return getStats(args || {}, ctx);
    case 'list_companies':    return listCompanies(args || {}, ctx);
    case 'get_followups_due': return getFollowupsDue(args || {}, ctx);
    default: throw new Error(`Unknown tool: ${name}`);
  }
}

module.exports = { TOOL_DECLARATIONS, executeTool };