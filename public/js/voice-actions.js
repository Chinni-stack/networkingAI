// public/js/voice-actions.js
(function () {
  'use strict';

  const PREFIX = 'ref_';
  function readJSON(k, fb) { try { return JSON.parse(localStorage.getItem(PREFIX + k)) || fb; } catch { return fb; } }
  function writeJSON(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch {} }

  function toast(msg, kind) {
    try { if (typeof window.toast === 'function') return window.toast(msg, kind); } catch {}
    let el = document.getElementById('va-action-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'va-action-toast';
      el.style.cssText = 'position:fixed;left:50%;bottom:100px;transform:translateX(-50%);background:#0f1b2b;color:#f1f5f9;border:1px solid #38bdf8;padding:10px 16px;border-radius:10px;font:600 13px Inter,system-ui,sans-serif;z-index:9999;box-shadow:0 8px 22px rgba(0,0,0,.4);opacity:0;transition:opacity .25s;';
      document.body.appendChild(el);
    }
    el.textContent = msg; el.style.opacity = '1';
    clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; }, 2400);
  }

  function refreshIfOn(page) {
    if (location.hash !== '#/' + page) return;
    if (window.pages && typeof window.pages[page] === 'function') {
      try { window.pages[page](); return; } catch {}
    }
  }

  let refreshTimer = null;
  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => { refreshIfOn('people'); refreshIfOn('referral'); }, 400);
  }

  window.addEventListener('voice:shortlist', (e) => {
    const d = e.detail || {};
    const name = (d.result && d.result.person && d.result.person.name) || 'person';
    toast(d.action === 'remove' ? `Removed ${name} from shortlist` : `Shortlisted ${name}`, 'success');
    scheduleRefresh();
  });

  window.addEventListener('voice:draft', (e) => {
    const d = e.detail || {};
    const drafts = d.drafts || [];
    if (!drafts.length) return;
    const cur = readJSON('drafts', {});
    for (const item of drafts) if (item && item.id != null && typeof item.message === 'string') cur[item.id] = item.message;
    writeJSON('drafts', cur);
    toast(`${drafts.length} draft${drafts.length === 1 ? '' : 's'} ready`, 'success');
    if (location.hash !== '#/referral') location.hash = '#/referral';
    else refreshIfOn('referral');
  });

  window.addEventListener('voice:sent', (e) => {
    const d = e.detail || {};
    const result = d.result || {};
    const sent = Array.isArray(result.sent) ? result.sent : [];
    const failed = Array.isArray(result.failed) ? result.failed : [];
    const count = d.count || sent.length;
    const cur = readJSON('sent', {});
    const now = Date.now();
    for (const item of sent) if (item && item.id != null) cur[item.id] = { chatId: item.chatId || '', at: now, name: item.name || '' };
    writeJSON('sent', cur);
    if (count > 0) toast(`Sent ${count} message${count === 1 ? '' : 's'}${failed.length ? `, ${failed.length} failed` : ''}`, failed.length ? 'error' : 'success');
    else if (failed.length) toast(`Could not send: ${failed[0].error || 'unknown error'}`, 'error');
    refreshIfOn('referral');
  });

  window.addEventListener('voice:navigate', (e) => {
    const d = e.detail || {};
    let p = String(d.path || d.route || '#/').trim();
    if (!p.startsWith('#') && !p.startsWith('/')) p = '/' + p;
    if (p.startsWith('/')) p = '#' + p;
    if (p.startsWith('#')) location.hash = p;
  });

  window.VoiceActions = {
    readProfile() {
      return {
        name: localStorage.getItem('ref_name') || '',
        target: localStorage.getItem('ref_target') || '',
        about: localStorage.getItem('ref_about') || '',
        email: localStorage.getItem('ref_email') || '',
        mobile: localStorage.getItem('ref_mobile') || '',
        company: localStorage.getItem('ref_company') || '',
        experience: localStorage.getItem('ref_experience') || '',
        tone: localStorage.getItem('ref_tone') || 'friendly',
        mode: localStorage.getItem('ref_mode') || 'referral',
        resumeUrl: localStorage.getItem('ref_resume_url') || '',
        resumeName: localStorage.getItem('ref_resume_name') || '',
      };
    },
    readDrafts() { return readJSON('drafts', {}); },
  };
})();