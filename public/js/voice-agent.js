// public/js/voice-agent.js — Premium floating voice agent UI
(() => {
  'use strict';

  const WS_URL = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/voice/ws';
  const BUFFER_SIZE = 2048;
  const BAR_COUNT = 24;
  const MAX_TRANSCRIPT_LINES = 60;

  /* ============================================================
     RUNTIME STATE
     ============================================================ */
  let ws = null;
  let audioCtx = null;
  let micStream = null;
  let processor = null;
  let silentGain = null;
  let sourceNode = null;
  let analyser = null;
  let freqData = null;
  let playAnalyser = null;
  let playFreqData = null;
  let animFrame = null;
  let playbackQueue = [];
  let isPlaying = false;
  let currentSrc = null;
  let active = false;
  let panelOpen = false;

  let currentState = 'idle'; // idle | connecting | listening | speaking | error
  let errorMsg = '';
  let transcripts = [];
  let sessionStartAt = null;
  let timerInterval = null;

  /* ============================================================
     LOCAL PROFILE / DRAFTS (unchanged logic)
     ============================================================ */
  function readProfileLocal() {
    return {
      name:       localStorage.getItem('ref_name')       || '',
      target:     localStorage.getItem('ref_target')     || '',
      about:      localStorage.getItem('ref_about')      || '',
      email:      localStorage.getItem('ref_email')      || '',
      mobile:     localStorage.getItem('ref_mobile')     || '',
      company:    localStorage.getItem('ref_company')    || '',
      experience: localStorage.getItem('ref_experience') || '',
      tone:       localStorage.getItem('ref_tone')       || 'friendly',
      mode:       localStorage.getItem('ref_mode')       || 'referral',
      resumeUrl:  localStorage.getItem('ref_resume_url') || '',
      resumeName: localStorage.getItem('ref_resume_name') || '',
    };
  }
  function readDraftsLocal() {
    try { return JSON.parse(localStorage.getItem('ref_drafts')) || {}; }
    catch { return {}; }
  }
  function sendContext() {
    if (!active || !ws || ws.readyState !== WebSocket.OPEN) return;
    try {
      const profile = readProfileLocal();
      const drafts  = readDraftsLocal();
      ws.send(JSON.stringify({ type: 'context', profile, drafts }));
      console.log('[voice] context sent:', { name: profile.name, target: profile.target, drafts: Object.keys(drafts).length });
    } catch (e) { console.warn('[voice] context send failed:', e); }
  }

  /* ============================================================
     CSS
     ============================================================ */
  document.head.insertAdjacentHTML('beforeend', `<style>
    /* ---------- Floating Action Button (top-right) ---------- */
    .va-fab {
      position: fixed;
      top: 64px;
      right: 16px;
      z-index: 78;
      width: 42px;
      height: 42px;
      border-radius: 50%;
      border: 0;
      background: linear-gradient(135deg, var(--pri, #6366f1), #8b5cf6);
      color: #fff;
      display: grid;
      place-items: center;
      cursor: pointer;
      padding: 0;
      box-shadow:
        0 6px 20px rgba(99, 102, 241, .45),
        0 0 0 1px rgba(255, 255, 255, .15) inset;
      transition: transform .18s cubic-bezier(.2,.7,.3,1), box-shadow .2s ease, opacity .2s ease;
      font-family: Inter, -apple-system, system-ui, "Segoe UI", Roboto, Arial, sans-serif;
    }
    .va-fab:hover {
      transform: translateY(-2px) scale(1.05);
      box-shadow: 0 10px 26px rgba(99, 102, 241, .55), 0 0 0 1px rgba(255,255,255,.2) inset;
    }
    .va-fab:active { transform: scale(.96); }
    .va-fab svg { width: 20px; height: 20px; }
    .va-fab.hidden { opacity: 0; pointer-events: none; transform: scale(.85); }

    /* State indicator dot on FAB */
    .va-fab-dot {
      position: absolute;
      top: 2px;
      right: 2px;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #94a3b8;
      border: 2px solid var(--surface, #0f172a);
      transition: background .2s ease;
    }
    .va-fab[data-state="connecting"] .va-fab-dot { background: #f59e0b; }
    .va-fab[data-state="listening"]  .va-fab-dot { background: #10b981; }
    .va-fab[data-state="speaking"]   .va-fab-dot { background: #f59e0b; }
    .va-fab[data-state="error"]      .va-fab-dot { background: #ef4444; }
    .va-fab[data-state="listening"]  .va-fab-dot,
    .va-fab[data-state="speaking"]   .va-fab-dot,
    .va-fab[data-state="connecting"] .va-fab-dot {
      animation: va-dot-pulse 1.4s ease-in-out infinite;
    }
    @keyframes va-dot-pulse {
      0%,100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.3); opacity: .7; }
    }

    /* Pulsing ring around FAB when active */
    .va-fab::before {
      content: '';
      position: absolute;
      inset: -4px;
      border-radius: 50%;
      border: 2px solid currentColor;
      color: #10b981;
      opacity: 0;
      pointer-events: none;
      transition: opacity .2s ease;
    }
    .va-fab[data-state="listening"]::before,
    .va-fab[data-state="speaking"]::before,
    .va-fab[data-state="connecting"]::before {
      opacity: 1;
      animation: va-fab-ring 1.8s ease-out infinite;
    }
    .va-fab[data-state="speaking"]::before   { color: #f59e0b; }
    .va-fab[data-state="connecting"]::before { color: #f59e0b; }
    @keyframes va-fab-ring {
      0%   { transform: scale(1); opacity: .9; }
      100% { transform: scale(1.6); opacity: 0; }
    }

    /* ---------- Backdrop ---------- */
    .va-backdrop {
      position: fixed;
      inset: 0;
      z-index: 79;
      background: rgba(2, 6, 23, .55);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      opacity: 0;
      pointer-events: none;
      transition: opacity .25s ease;
    }
    .va-backdrop.open { opacity: 1; pointer-events: auto; }

    /* ---------- Panel ---------- */
    .va-panel {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) scale(.92);
      width: 420px;
      max-width: calc(100vw - 32px);
      max-height: calc(100vh - 48px);
      z-index: 80;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background:
        radial-gradient(120% 90% at 0% 0%, rgba(99, 102, 241, .28) 0%, transparent 50%),
        radial-gradient(120% 90% at 100% 100%, rgba(139, 92, 246, .22) 0%, transparent 50%),
        linear-gradient(145deg, #0b1224 0%, #0f172a 45%, #131a35 100%);
      border: 1px solid rgba(139, 92, 246, .38);
      border-radius: 24px;
      box-shadow:
        0 30px 80px rgba(0, 0, 0, .55),
        0 0 0 1px rgba(255, 255, 255, .04) inset,
        0 0 40px rgba(99, 102, 241, .18);
      font-family: Inter, -apple-system, system-ui, "Segoe UI", Roboto, Arial, sans-serif;
      color: #e2e8f0;
      opacity: 0;
      pointer-events: none;
      transition: opacity .25s ease, transform .3s cubic-bezier(.2,.7,.3,1);
    }
    .va-panel.open {
      opacity: 1;
      pointer-events: auto;
      transform: translate(-50%, -50%) scale(1);
    }
    .va-panel::before {
      content: '';
      position: absolute;
      inset: 0 0 auto 0;
      height: 3px;
      background: linear-gradient(90deg, #6366f1, #8b5cf6, #ec4899);
    }

    /* ---------- Header ---------- */
    .va-panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 18px 14px;
      border-bottom: 1px solid rgba(139, 92, 246, .18);
      flex: none;
    }
    .va-panel-title-row {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .va-panel-title {
      font-size: 15px;
      font-weight: 800;
      letter-spacing: -.01em;
      color: #f1f5f9;
    }
    .va-panel-pill {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: .08em;
      text-transform: uppercase;
      padding: 3px 9px;
      border-radius: 999px;
      background: rgba(148, 163, 184, .16);
      color: #94a3b8;
      border: 1px solid rgba(148, 163, 184, .28);
      transition: all .25s ease;
      white-space: nowrap;
    }
    .va-panel[data-state="connecting"] .va-panel-pill { background: rgba(245,158,11,.18); color: #fbbf24; border-color: rgba(245,158,11,.4); }
    .va-panel[data-state="listening"]  .va-panel-pill { background: rgba(16,185,129,.18); color: #34d399; border-color: rgba(16,185,129,.4); }
    .va-panel[data-state="speaking"]   .va-panel-pill { background: rgba(245,158,11,.18); color: #fbbf24; border-color: rgba(245,158,11,.4); }
    .va-panel[data-state="error"]      .va-panel-pill { background: rgba(239,68,68,.18); color: #f87171; border-color: rgba(239,68,68,.4); }

    .va-panel-close {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 0;
      background: rgba(148, 163, 184, .12);
      color: #cbd5e1;
      display: grid;
      place-items: center;
      cursor: pointer;
      padding: 0;
      transition: background .15s ease, color .15s ease, transform .15s ease;
    }
    .va-panel-close:hover { background: rgba(239, 68, 68, .22); color: #f87171; transform: rotate(90deg); }
    .va-panel-close svg { width: 14px; height: 14px; }

    /* ---------- Visualizer area ---------- */
    .va-panel-viz {
      padding: 28px 20px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      flex: none;
      position: relative;
    }

    /* Big central orb with heartbeat rings */
    .va-orb-big {
      position: relative;
      width: 108px;
      height: 108px;
      display: grid;
      place-items: center;
      color: #8b5cf6;
    }
    .va-orb-big .va-orb-ring {
      position: absolute;
      inset: 0;
      border-radius: 50%;
      border: 2px solid currentColor;
      opacity: 0;
      pointer-events: none;
    }
    .va-orb-big .va-orb-ring:nth-child(1) { animation-delay: 0s; }
    .va-orb-big .va-orb-ring:nth-child(2) { animation-delay: .55s; }
    .va-orb-big .va-orb-ring:nth-child(3) { animation-delay: 1.1s; }

    .va-orb-core {
      position: relative;
      width: 76px;
      height: 76px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #ec4899 100%);
      display: grid;
      place-items: center;
      color: #fff;
      box-shadow:
        0 0 30px rgba(139, 92, 246, .7),
        0 0 60px rgba(236, 72, 153, .35),
        0 10px 30px rgba(0, 0, 0, .5);
      transition: background .3s ease, box-shadow .3s ease;
    }
    .va-orb-core svg { width: 32px; height: 32px; }

    /* Orb color + animation by state */
    .va-panel[data-state="listening"] .va-orb-big { color: #10b981; }
    .va-panel[data-state="listening"] .va-orb-core {
      background: linear-gradient(135deg, #059669, #10b981, #34d399);
      box-shadow: 0 0 30px rgba(16, 185, 129, .7), 0 0 60px rgba(52, 211, 153, .35), 0 10px 30px rgba(0, 0, 0, .5);
    }
    .va-panel[data-state="speaking"] .va-orb-big { color: #f59e0b; }
    .va-panel[data-state="speaking"] .va-orb-core {
      background: linear-gradient(135deg, #d97706, #f59e0b, #fbbf24);
      box-shadow: 0 0 30px rgba(245, 158, 11, .7), 0 0 60px rgba(251, 191, 36, .35), 0 10px 30px rgba(0, 0, 0, .5);
    }
    .va-panel[data-state="connecting"] .va-orb-big { color: #f59e0b; }
    .va-panel[data-state="connecting"] .va-orb-core {
      background: linear-gradient(135deg, #d97706, #f59e0b, #fbbf24);
    }
    .va-panel[data-state="error"] .va-orb-big { color: #ef4444; }
    .va-panel[data-state="error"] .va-orb-core {
      background: linear-gradient(135deg, #dc2626, #ef4444, #f87171);
      box-shadow: 0 0 30px rgba(239, 68, 68, .7), 0 0 60px rgba(248, 113, 113, .35), 0 10px 30px rgba(0, 0, 0, .5);
    }

    /* Orb core pulses (heartbeat) when active */
    .va-panel[data-state="listening"] .va-orb-core,
    .va-panel[data-state="speaking"] .va-orb-core,
    .va-panel[data-state="connecting"] .va-orb-core {
      animation: va-heartbeat 1.1s cubic-bezier(.4, 0, .6, 1) infinite;
    }
    @keyframes va-heartbeat {
      0%, 100% { transform: scale(1); }
      15%      { transform: scale(1.12); }
      30%      { transform: scale(1); }
      45%      { transform: scale(1.08); }
      60%      { transform: scale(1); }
    }

    /* Rings expand when active */
    .va-panel[data-state="listening"] .va-orb-ring,
    .va-panel[data-state="speaking"] .va-orb-ring,
    .va-panel[data-state="connecting"] .va-orb-ring {
      animation: va-orb-ripple 1.65s ease-out infinite;
    }
    @keyframes va-orb-ripple {
      0%   { transform: scale(1); opacity: .8; }
      100% { transform: scale(2.2); opacity: 0; }
    }

    /* Status text */
    .va-viz-status {
      font-size: 13px;
      font-weight: 600;
      color: #cbd5e1;
      text-align: center;
      min-height: 18px;
      letter-spacing: .01em;
      line-height: 1.4;
      max-width: 340px;
      overflow-wrap: anywhere;
    }
    .va-panel[data-state="error"] .va-viz-status { color: #f87171; }

    /* Waveform bars */
    .va-waveform {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      height: 44px;
      padding: 0 4px;
      opacity: 0;
      transition: opacity .3s ease;
      color: #8b5cf6;
    }
    .va-panel[data-state="listening"] .va-waveform,
    .va-panel[data-state="speaking"]  .va-waveform {
      opacity: 1;
    }
    .va-panel[data-state="listening"] .va-waveform { color: #10b981; }
    .va-panel[data-state="speaking"]  .va-waveform { color: #f59e0b; }
    .va-waveform span {
      display: block;
      width: 3px;
      height: 100%;
      border-radius: 2px;
      background: currentColor;
      transform-origin: center;
      transform: scaleY(0.12);
      transition: transform 70ms cubic-bezier(.2, .7, .3, 1);
      will-change: transform;
    }

    /* ---------- Transcript ---------- */
    .va-panel-transcript {
      flex: 1 1 auto;
      min-height: 120px;
      max-height: 280px;
      overflow-y: auto;
      padding: 4px 18px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      scroll-behavior: smooth;
    }
    .va-panel-transcript::-webkit-scrollbar { width: 6px; }
    .va-panel-transcript::-webkit-scrollbar-thumb {
      background: rgba(139, 92, 246, .35);
      border-radius: 3px;
    }
    .va-panel-transcript::-webkit-scrollbar-thumb:hover { background: rgba(139, 92, 246, .55); }

    .va-transcript-empty {
      margin: auto;
      text-align: center;
      color: #64748b;
      font-size: 12.5px;
      padding: 24px 12px;
      line-height: 1.5;
    }
    .va-transcript-empty::before {
      content: '🎤';
      display: block;
      font-size: 32px;
      margin-bottom: 10px;
      opacity: .55;
    }

    .va-line {
      font-size: 13px;
      line-height: 1.55;
      padding: 10px 13px;
      border-radius: 14px;
      overflow-wrap: anywhere;
      word-break: break-word;
      max-width: 88%;
      animation: va-line-in .28s cubic-bezier(.2, .7, .3, 1) both;
    }
    .va-line.user {
      background: linear-gradient(135deg, rgba(99, 102, 241, .28), rgba(139, 92, 246, .22));
      color: #e2e8f0;
      align-self: flex-end;
      border-bottom-right-radius: 4px;
      border: 1px solid rgba(99, 102, 241, .3);
    }
    .va-line.assistant {
      background: rgba(30, 41, 59, .78);
      color: #cbd5e1;
      align-self: flex-start;
      border-bottom-left-radius: 4px;
      border: 1px solid rgba(51, 65, 85, .55);
    }
    @keyframes va-line-in {
      from { opacity: 0; transform: translateY(10px); }
      to   { opacity: 1; transform: none; }
    }

    /* ---------- Footer ---------- */
    .va-panel-footer {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px 14px;
      border-top: 1px solid rgba(139, 92, 246, .18);
      flex: none;
      background: rgba(2, 6, 23, .35);
    }
    .va-btn-ghost {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 14px;
      border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, .22);
      background: rgba(148, 163, 184, .08);
      color: #cbd5e1;
      font: inherit;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: background .15s ease, border-color .15s ease, color .15s ease, transform .1s ease;
    }
    .va-btn-ghost:hover:not(:disabled) {
      background: rgba(148, 163, 184, .18);
      border-color: rgba(148, 163, 184, .4);
      color: #f1f5f9;
    }
    .va-btn-ghost:active:not(:disabled) { transform: scale(.96); }
    .va-btn-ghost:disabled { opacity: .5; cursor: not-allowed; }
    .va-btn-ghost svg { width: 13px; height: 13px; }

    .va-panel-timer {
      margin: 0 auto;
      font-size: 12px;
      font-weight: 700;
      color: #94a3b8;
      font-variant-numeric: tabular-nums;
      letter-spacing: .05em;
    }

    .va-btn-primary {
      padding: 9px 18px;
      border-radius: 999px;
      border: 0;
      background: linear-gradient(135deg, #ef4444, #dc2626);
      color: #fff;
      font: inherit;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: filter .15s ease, transform .1s ease, box-shadow .2s ease;
      box-shadow: 0 6px 16px rgba(239, 68, 68, .4);
    }
    .va-btn-primary:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
    .va-btn-primary:active:not(:disabled) { transform: scale(.96); }
    .va-btn-primary:disabled { opacity: .55; cursor: not-allowed; }
    .va-btn-primary svg { width: 12px; height: 12px; }
    .va-btn-primary.start {
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      box-shadow: 0 6px 16px rgba(99, 102, 241, .45);
    }

    /* ---------- Mobile ---------- */
    @media (max-width: 640px) {
      .va-fab { top: 58px; right: 12px; width: 40px; height: 40px; }
      .va-fab svg { width: 18px; height: 18px; }
      .va-panel {
        width: calc(100vw - 16px);
        max-width: none;
        max-height: calc(100vh - 24px);
        border-radius: 20px;
      }
      .va-panel-viz { padding: 20px 16px 14px; gap: 10px; }
      .va-orb-big { width: 92px; height: 92px; }
      .va-orb-core { width: 64px; height: 64px; }
      .va-orb-core svg { width: 26px; height: 26px; }
      .va-viz-status { font-size: 12px; }
      .va-waveform { height: 36px; }
      .va-panel-transcript { max-height: none; }
    }

    @media (prefers-reduced-motion: reduce) {
      .va-orb-core, .va-orb-ring, .va-fab::before, .va-fab-dot, .va-line {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>`);

  /* ============================================================
     UI: Floating FAB + Panel + Backdrop
     ============================================================ */
  function createFab() {
    if (document.getElementById('va-fab')) return;
    const fab = document.createElement('button');
    fab.id = 'va-fab';
    fab.type = 'button';
    fab.className = 'va-fab';
    fab.setAttribute('aria-label', 'Open voice assistant');
    fab.setAttribute('data-state', currentState);
    fab.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
        <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
        <line x1="12" y1="19" x2="12" y2="23"/>
        <line x1="8" y1="23" x2="16" y2="23"/>
      </svg>
      <span class="va-fab-dot"></span>
    `;
    fab.addEventListener('click', handleFabClick);
    document.body.appendChild(fab);
  }

  function createBackdrop() {
    if (document.getElementById('va-backdrop')) return;
    const bd = document.createElement('div');
    bd.id = 'va-backdrop';
    bd.className = 'va-backdrop';
    bd.addEventListener('click', () => {
      // Backdrop click = close panel, keep session running
      closePanel();
    });
    document.body.appendChild(bd);
  }

  function createPanel() {
    if (document.getElementById('va-panel')) return;
    const panel = document.createElement('div');
    panel.id = 'va-panel';
    panel.className = 'va-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'va-panel-title');
    panel.setAttribute('data-state', currentState);
    panel.innerHTML = `
      <div class="va-panel-header">
        <div class="va-panel-title-row">
          <span class="va-panel-title" id="va-panel-title">Voice Assistant</span>
          <span class="va-panel-pill" data-va-pill>Ready</span>
        </div>
        <button type="button" class="va-panel-close" data-va-close aria-label="Close voice assistant" title="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <div class="va-panel-viz">
        <div class="va-orb-big" data-va-orb aria-hidden="true">
          <span class="va-orb-ring"></span>
          <span class="va-orb-ring"></span>
          <span class="va-orb-ring"></span>
          <div class="va-orb-core">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="23"/>
              <line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
          </div>
        </div>
        <div class="va-viz-status" data-va-status aria-live="polite">Tap to start</div>
        <div class="va-waveform" data-va-wave aria-hidden="true">${Array.from({ length: BAR_COUNT }, () => '<span></span>').join('')}</div>
      </div>

      <div class="va-panel-transcript" data-va-transcript></div>

      <div class="va-panel-footer">
        <button type="button" class="va-btn-ghost" data-va-clear title="Clear chat history">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6"/>
            <path d="M14 11v6"/>
            <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>
          </svg>
          Clear chat
        </button>
        <div class="va-panel-timer" data-va-timer></div>
        <button type="button" class="va-btn-primary" data-va-session-toggle>Stop</button>
      </div>
    `;

    panel.querySelector('[data-va-close]').addEventListener('click', () => closePanel());
    panel.querySelector('[data-va-clear]').addEventListener('click', clearChat);
    panel.querySelector('[data-va-session-toggle]').addEventListener('click', () => {
      if (active || currentState === 'connecting') stopSession();
      else startSession();
    });

    document.body.appendChild(panel);

    /* ESC closes panel */
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panelOpen) closePanel();
    });

    updateUI();
  }

  /* ============================================================
     PANEL OPEN/CLOSE
     ============================================================ */
  function openPanel() {
    if (panelOpen) return;
    panelOpen = true;
    const panel = document.getElementById('va-panel');
    const backdrop = document.getElementById('va-backdrop');
    const fab = document.getElementById('va-fab');
    if (panel) panel.classList.add('open');
    if (backdrop) backdrop.classList.add('open');
    if (fab) fab.classList.add('hidden');
    renderTranscript();
  }

  function closePanel() {
    if (!panelOpen) return;
    panelOpen = false;
    const panel = document.getElementById('va-panel');
    const backdrop = document.getElementById('va-backdrop');
    const fab = document.getElementById('va-fab');
    if (panel) panel.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    if (fab) fab.classList.remove('hidden');
  }

  function handleFabClick() {
    if (panelOpen) {
      closePanel();
    } else {
      openPanel();
      if (!active && currentState !== 'connecting') {
        startSession();
      }
    }
  }

  function clearChat() {
    transcripts = [];
    renderTranscript();
    const el = document.querySelector('[data-va-transcript]');
    if (el) el.scrollTop = 0;
  }

  /* ============================================================
     STATE MANAGEMENT
     ============================================================ */
  function setState(s, msg) {
    currentState = s;
    errorMsg = (s === 'error') ? (msg || 'Something went wrong') : '';

    if (s === 'listening' || s === 'speaking') {
      if (!sessionStartAt) startTimer();
    } else if (s === 'idle' || s === 'error') {
      stopTimer();
    }

    updateUI();
  }

  function startTimer() {
    sessionStartAt = Date.now();
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      const el = document.querySelector('[data-va-timer]');
      if (!el || !sessionStartAt) return;
      const sec = Math.floor((Date.now() - sessionStartAt) / 1000);
      el.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
    }, 500);
  }

  function stopTimer() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    sessionStartAt = null;
    const el = document.querySelector('[data-va-timer]');
    if (el) el.textContent = '';
  }

  function addTranscript(role, text) {
    if (!text) return;
    transcripts.push({ role, text, at: Date.now() });
    if (transcripts.length > MAX_TRANSCRIPT_LINES) transcripts.shift();
    renderTranscript();
  }

  function updateUI() {
    const panel = document.getElementById('va-panel');
    const fab = document.getElementById('va-fab');

    if (panel) {
      panel.dataset.state = currentState;
      const pill = panel.querySelector('[data-va-pill]');
      const status = panel.querySelector('[data-va-status]');
      const sessionBtn = panel.querySelector('[data-va-session-toggle]');
      const clearBtn = panel.querySelector('[data-va-clear]');

      const pillMap = { idle: 'Ready', connecting: 'Connecting', listening: 'Listening', speaking: 'Speaking', error: 'Error' };
      if (pill) pill.textContent = pillMap[currentState] || 'Ready';

      const statusMap = {
        idle: 'Tap the button below to start talking',
        connecting: 'Connecting to voice service…',
        listening: 'Listening… speak your request',
        speaking: 'Speaking…',
        error: errorMsg || 'Something went wrong. Tap Stop to retry.',
      };
      if (status) status.textContent = statusMap[currentState] || '';

      if (sessionBtn) {
        if (currentState === 'idle') {
          sessionBtn.textContent = 'Start';
          sessionBtn.classList.add('start');
          sessionBtn.disabled = false;
        } else if (currentState === 'connecting') {
          sessionBtn.textContent = 'Cancel';
          sessionBtn.classList.remove('start');
          sessionBtn.disabled = false;
        } else if (currentState === 'listening' || currentState === 'speaking') {
          sessionBtn.textContent = 'Stop';
          sessionBtn.classList.remove('start');
          sessionBtn.disabled = false;
        } else if (currentState === 'error') {
          sessionBtn.textContent = 'Retry';
          sessionBtn.classList.remove('start');
          sessionBtn.disabled = false;
        }
      }

      if (clearBtn) {
        clearBtn.disabled = transcripts.length === 0;
      }
    }

    if (fab) {
      fab.dataset.state = currentState;
    }

    renderTranscript();
  }

  function renderTranscript() {
    const el = document.querySelector('[data-va-transcript]');
    if (!el) return;

    if (!transcripts.length) {
      el.innerHTML = '<div class="va-transcript-empty">No messages yet.<br>Speak to get started.</div>';
      return;
    }

    const last = transcripts[transcripts.length - 1];
    const key = transcripts.length + '|' + last.role + '|' + last.text;
    if (el.dataset.lastKey === key) return;
    el.dataset.lastKey = key;

    el.innerHTML = transcripts.map(t => {
      const safe = String(t.text).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
      const cls = t.role === 'user' ? 'user' : 'assistant';
      return `<div class="va-line ${cls}">${safe}</div>`;
    }).join('');

    el.scrollTop = el.scrollHeight;
  }

  /* ============================================================
     AUDIO (unchanged logic)
     ============================================================ */
  function downsampleTo16k(float32, inputRate) {
    const targetRate = 16000;
    if (inputRate === targetRate) return float32;
    const ratio = inputRate / targetRate;
    const newLength = Math.round(float32.length / ratio);
    const result = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) result[i] = float32[Math.floor(i * ratio)] || 0;
    return result;
  }

  function pcmToBase64(float32) {
    const buffer = new ArrayBuffer(float32.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < float32.length; i++) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    return btoa(binary);
  }

  function enqueueAudio(base64Pcm) {
    const binary = atob(base64Pcm);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;
    playbackQueue.push(float32);
    if (!isPlaying) playNext();
  }

  function ensurePlayAnalyser() {
    if (!audioCtx) return;
    if (!playAnalyser || playAnalyser.context !== audioCtx) {
      playAnalyser = audioCtx.createAnalyser();
      playAnalyser.fftSize = 128;
      playAnalyser.smoothingTimeConstant = 0.82;
      playFreqData = new Uint8Array(playAnalyser.frequencyBinCount);
      playAnalyser.connect(audioCtx.destination);
    }
  }

  async function playNext() {
    if (!playbackQueue.length) {
      isPlaying = false;
      currentSrc = null;
      if (active) setState('listening');
      return;
    }
    if (!audioCtx || audioCtx.state === 'closed') {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      playAnalyser = null;
    }
    isPlaying = true;
    if (currentState !== 'speaking') setState('speaking');
    const samples = playbackQueue.shift();
    ensurePlayAnalyser();
    const buffer = audioCtx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(playAnalyser);
    currentSrc = src;
    src.onended = () => { if (currentSrc === src) currentSrc = null; playNext(); };
    src.start();
  }

  async function startMic() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone not supported in this browser.');
    }
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') await audioCtx.resume();
    sourceNode = audioCtx.createMediaStreamSource(micStream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.78;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    sourceNode.connect(analyser);
    processor = audioCtx.createScriptProcessor(BUFFER_SIZE, 1, 1);
    processor.onaudioprocess = (e) => {
      if (!active || !ws || ws.readyState !== WebSocket.OPEN) return;
      const input = e.inputBuffer.getChannelData(0);
      const pcm = downsampleTo16k(input, audioCtx.sampleRate);
      ws.send(JSON.stringify({ type: 'audio', data: pcmToBase64(pcm) }));
    };
    silentGain = audioCtx.createGain();
    silentGain.gain.value = 0;
    sourceNode.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(audioCtx.destination);
    if (!animFrame) animateWaveform();
  }

  function computeBarHeights(data) {
    const n = data.length;
    const heights = new Array(BAR_COUNT);
    for (let i = 0; i < BAR_COUNT; i++) {
      const start = Math.floor((i / BAR_COUNT) * n * 0.7);
      const end = Math.max(start + 1, Math.floor(((i + 1) / BAR_COUNT) * n * 0.7));
      let sum = 0, c = 0;
      for (let j = start; j < end && j < n; j++) { sum += data[j]; c++; }
      heights[i] = c ? (sum / c) / 255 : 0;
    }
    return heights;
  }

  function animateWaveform() {
    const wave = document.querySelector('[data-va-wave]');
    if (!wave) { animFrame = null; return; }
    const bars = wave.querySelectorAll('span');
    if (!bars.length) { animFrame = null; return; }

    let heights = null;
    if (currentState === 'speaking' && playAnalyser && playFreqData) {
      playAnalyser.getByteFrequencyData(playFreqData);
      heights = computeBarHeights(playFreqData);
    } else if (currentState === 'listening' && analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      heights = computeBarHeights(freqData);
    }

    const t = performance.now() / 1000;
    for (let i = 0; i < bars.length; i++) {
      let h;
      if (heights) {
        const center = (bars.length - 1) / 2;
        const distFromCenter = Math.abs(i - center) / center;
        const envelope = 1 - distFromCenter * 0.55;
        const raw = Math.pow(heights[i], 1.35) * envelope;
        const breath = 0.5 + 0.5 * Math.sin(t * 3.2 + i * 0.55);
        h = Math.max(0.08, 0.12 + raw * (0.72 + breath * 0.5));
      } else {
        const breath = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 0.6);
        h = 0.10 + breath * 0.12;
      }
      bars[i].style.transform = `scaleY(${h.toFixed(3)})`;
    }

    animFrame = requestAnimationFrame(animateWaveform);
  }

  /* ============================================================
     SESSION LIFECYCLE
     ============================================================ */
  async function startSession() {
    if (active || currentState === 'connecting') return;
    setState('connecting');
    // Note: do NOT clear transcripts — user keeps history across sessions.
    // Use the "Clear chat" button to wipe manually.

    try {
      await startMic();
      ws = new WebSocket(WS_URL);
      ws.binaryType = 'arraybuffer';

      ws.onopen = () => {
        active = true;
        setState('listening');
        sendContext();
      };

      ws.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.type === 'audio' && msg.data) enqueueAudio(msg.data);
        else if (msg.type === 'transcript') addTranscript(msg.role, msg.text);
        else if (msg.type === 'interrupted') {
          playbackQueue = [];
          if (currentSrc) { try { currentSrc.stop(); } catch {} currentSrc = null; }
          isPlaying = false;
          setState('listening');
        }
        else if (msg.type === 'ready') { if (active) setState('listening'); }
        else if (msg.type === 'draft')      window.dispatchEvent(new CustomEvent('voice:draft', { detail: msg }));
        else if (msg.type === 'navigate')   window.dispatchEvent(new CustomEvent('voice:navigate', { detail: msg }));
        else if (msg.type === 'shortlist')  window.dispatchEvent(new CustomEvent('voice:shortlist', { detail: msg }));
        else if (msg.type === 'sent')       window.dispatchEvent(new CustomEvent('voice:sent', { detail: msg }));
        else if (msg.type === 'profile')    window.dispatchEvent(new CustomEvent('voice:profile', { detail: msg }));
        else if (msg.type === 'error')      setState('error', msg.message || 'Voice service error');
      };

      ws.onclose = () => { active = false; if (currentState !== 'error') setState('idle'); cleanupAudio(); };
      ws.onerror = () => { setState('error', 'Connection error. Check your network.'); cleanupAudio(); };
    } catch (err) {
      setState('error', err.message || 'Could not start microphone.');
      cleanupAudio();
    }
  }

  function stopSession() {
    active = false;
    setState('idle');
    if (ws) { try { ws.close(); } catch {} ws = null; }
    cleanupAudio();
  }

  function cleanupAudio() {
    if (processor) { try { processor.disconnect(); } catch {} processor = null; }
    if (silentGain) { try { silentGain.disconnect(); } catch {} silentGain = null; }
    if (sourceNode) { try { sourceNode.disconnect(); } catch {} sourceNode = null; }
    if (analyser) { try { analyser.disconnect(); } catch {} analyser = null; }
    if (playAnalyser) { try { playAnalyser.disconnect(); } catch {} playAnalyser = null; playFreqData = null; }
    if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
    if (audioCtx) { try { audioCtx.close(); } catch {} audioCtx = null; }
    if (animFrame) { cancelAnimationFrame(animFrame); animFrame = null; }
    playbackQueue = [];
    isPlaying = false;
    currentSrc = null;
  }

  /* ============================================================
     PROFILE SYNC (unchanged logic)
     ============================================================ */
  window.addEventListener('voice:profile-saved', () => {
    console.log('[voice] profile saved — re-sending context');
    sendContext();
  });

  window.addEventListener('voice:profile', (e) => {
    const p = (e.detail && e.detail.profile) || {};
    try {
      if (p.name)       localStorage.setItem('ref_name', p.name);
      if (p.target)     localStorage.setItem('ref_target', p.target);
      if (p.about)      localStorage.setItem('ref_about', p.about);
      if (p.email)      localStorage.setItem('ref_email', p.email);
      if (p.mobile)     localStorage.setItem('ref_mobile', p.mobile);
      if (p.company)    localStorage.setItem('ref_company', p.company);
      if (p.experience) localStorage.setItem('ref_experience', p.experience);
      console.log('[voice] profile saved to localStorage from voice input');
    } catch {}
  });

  setInterval(() => { if (active) sendContext(); }, 20000);

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    createFab();
    createBackdrop();
    createPanel();
    updateUI();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();