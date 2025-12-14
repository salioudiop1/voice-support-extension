// widget.js (ES module) — Wave Front Assist (3 FABs: Templates + Assistant + Formations, exclusifs)

/* =========================================================
   1) Localisation de la Shadow Root
   ========================================================= */
const shadow =
  window.__WAVE_ASSIST_SHADOW__ ||
  document.getElementById('wave-assist-host')?.shadowRoot;

if (!shadow) {
  console.warn('[Assist] Shadow root introuvable. Vérifie content.js / le host.');
}

/* =========================================================
   3) Styles de base du widget (conteneur + panneaux)
   ========================================================= */
if (shadow) {
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; font:14px/1.45 Inter,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif; color:#0f172a; }

    /* --- FAB rond bleu (commun) --- */
    .assist-fab{
      position: fixed; left: 16px;
      display: inline-grid; place-items: center;
      width: 48px; height: 48px;
      border: none; border-radius: 9999px;
      background: #1a73e8; color: #fff; cursor: pointer;
      box-shadow: 0 9px 26px rgba(2,8,23,.24);
      z-index: 2147483002;
      transition: filter .15s ease, transform .05s ease;
    }
    .assist-fab:hover{ filter: brightness(1.06); }
    .assist-fab:active{ transform: translateY(1px); }
    .assist-fab:focus-visible{ outline: 3px solid rgba(26,115,232,.35); outline-offset: 2px; }
    .assist-fab svg{ width: 20px; height: 20px; display:block; }

    /* Position verticale des FABs */
    .fab-templates{ bottom: 76px; } /* au-dessus du FAB assistant */
    .fab-b2w{
      bottom: 140px;
      background: rgba(255,255,255,0.8);
      color:#1363df;
      border:1px solid #dbeafe;
      box-shadow:0 9px 26px rgba(2,8,23,.18);
      backdrop-filter: blur(6px);
    }
    .fab-b2w svg{ width:22px; height:22px; }
    .fab-refund{
      bottom: 204px;
      background: rgba(255,255,255,0.9);
      color:#0f172a;
      border:1px solid #e2e8f0;
      box-shadow:0 9px 26px rgba(2,8,23,.2);
      backdrop-filter: blur(6px);
    }
    .fab-refund svg{ width:22px; height:22px; }
    .fab-assistant{ bottom: 12px; }
    .fab-formation{
      left: auto; right: 16px; bottom: 12px;
      background:#fff; color:#1a73e8;
      border:1px solid #dbeafe;
      box-shadow:0 9px 26px rgba(2,8,23,.18);
    }
    .fab-formation svg{ stroke:#1a73e8; }

    .assist-wrap{ position: fixed; z-index: 2147483001; background: transparent; }
    .assist-card{
      width: 720px; height: 460px;
      background:#fff; border:1px solid #e9edf4; border-radius:16px;
      box-shadow:0 24px 70px rgba(2,8,23,.35);
      display:flex; flex-direction:column; overflow:hidden;
    }
    .assist-hd{
      display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px;
      background:linear-gradient(180deg,#ffffff 0%,#fafbff 100%); border-bottom:1px solid #eef1f6;
      cursor:move; user-select:none;
    }
    .assist-title{ font-weight:700; }
    .rvf-mode-hd{ flex:1; display:flex; justify-content:flex-start; cursor:default; }
    .rvf-mode-hd .rvf-mode{ margin:0; }
    .assist-actions{ display:flex; gap:6px; }
    .assist-btn{
      width:28px; height:28px; border-radius:8px; border:1px solid #e7ebf3; background:#fff; cursor:pointer;
      display:grid; place-items:center; font-size:13px;
    }
    .assist-btn:hover{ background:#f6f8fc; }
    .assist-bd{
      flex:1; min-height:0; background:#fff; display:flex; flex-direction:column;
      overflow:visible;
    }

    /* --- B2W modal form --- */
    .b2w-wrap{
      padding:16px 18px 14px; display:flex; flex-direction:column; gap:12px; background:#fff;
    }
    .b2w-wrap, .b2w-wrap *{ box-sizing:border-box; }
    .b2w-subtitle{ margin:0; color:#475569; font-size:13px; }
    .b2w-card{
      border:1px solid #e6ebf5; border-radius:12px; padding:14px; background:linear-gradient(180deg,#fff 0%,#f9fbff 100%);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.6);
      display:flex; flex-direction:column; gap:14px;
    }
    .b2w-grid{
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      column-gap:14px; row-gap:14px;
    }
    .b2w-field{ display:flex; flex-direction:column; gap:6px; font-size:13px; color:#0f172a; }
    .b2w-label{ font-weight:600; color:#0f172a; }
    .b2w-field input{
      border:1px solid #d7deeb; border-radius:10px; padding:10px 12px;
      font-size:14px; color:#0f172a; background:#fff; width:100%;
      box-shadow:0 1px 2px rgba(15,23,42,.05);
    }
    .b2w-field input:focus{ outline:2px solid rgba(19,99,223,.18); border-color:#bcd1f8; }
    .b2w-actions{ display:flex; justify-content:flex-end; gap:10px; margin-top:2px; }
    .b2w-btn{
      border-radius:10px; padding:10px 14px; border:1px solid #e7ebf3;
      background:#f8fafc; cursor:pointer; font-weight:700; font-size:14px; color:#0f172a;
      transition: filter .12s ease, transform .05s ease, box-shadow .12s ease;
    }
    .b2w-btn:hover{ filter: brightness(1.03); box-shadow:0 8px 18px rgba(15,23,42,.08); }
    .b2w-btn:active{ transform: translateY(1px); }
    .b2w-btn.primary{ background:#1363df; color:#fff; border-color:#0f4cb0; }
    .b2w-status{ font-size:13px; min-height:18px; color:#334155; padding-left:2px; }
    .b2w-status.ok{ color:#166534; }
    .b2w-status.err{ color:#b91c1c; }
    @media (max-width: 680px){
      .b2w-grid{ grid-template-columns:1fr; }
      .b2w-actions{ justify-content:flex-start; }
    }

    /* --- Refund Verification Follow Up form --- */
    .rvf-wrap{
      padding:16px 18px 8px; display:flex; flex-direction:column; gap:12px; background:#fff;
    }
    .rvf-wrap, .rvf-wrap *{ box-sizing:border-box; }
    .rvf-card{
      border:1px solid #e6ebf5; border-radius:12px; padding:14px; background:linear-gradient(180deg,#fff 0%,#f9fbff 100%);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.6);
      display:flex; flex-direction:column; gap:14px;
    }
    .rvf-grid{
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      column-gap:14px; row-gap:14px;
    }
    .rvf-field{ display:flex; flex-direction:column; gap:6px; font-size:13px; color:#0f172a; }
    .rvf-label{ font-weight:600; color:#0f172a; }
    .rvf-field input,
    .rvf-field select{
      border:1px solid #d7deeb; border-radius:10px; padding:10px 12px;
      font-size:14px; color:#0f172a; background:#fff; width:100%;
      box-shadow:0 1px 2px rgba(15,23,42,.05);
    }
    .rvf-field select{ background:linear-gradient(180deg,#fff 0%,#f8fbff 100%); }
    .rvf-field textarea{
      border:1px solid #d7deeb; border-radius:10px; padding:10px 12px;
      font-size:14px; color:#0f172a; background:#fff; width:100%; min-height:64px;
      box-shadow:0 1px 2px rgba(15,23,42,.05); resize: vertical;
    }
    .rvf-top{
      display:flex; flex-wrap:wrap; align-items:flex-end; justify-content:space-between; gap:12px;
    }
    .rvf-mode{
      min-width:240px;
      border:1px solid #d7deeb; border-radius:10px;
      padding:8px 36px 8px 12px;
      font-size:14px; color:#0f172a;
      background:linear-gradient(180deg,#fff 0%,#f8fbff 100%);
      box-shadow:0 1px 2px rgba(15,23,42,.05);
      appearance:none; -webkit-appearance:none; -moz-appearance:none;
      user-select:auto; cursor:default; line-height:1.25;
      background-image:url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"14\" height=\"14\" viewBox=\"0 0 20 20\"><path d=\"M5.5 7.5 10 12l4.5-4.5\" stroke=\"%23334155\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>');
      background-repeat:no-repeat; background-position:right 12px center;
      height:38px; transition:border-color .12s ease, box-shadow .12s ease;
    }
    .rvf-mode:focus{ outline:2px solid rgba(19,99,223,.18); border-color:#bcd1f8; }
    .rvf-field input:focus, .rvf-field select:focus{ outline:2px solid rgba(19,99,223,.18); border-color:#bcd1f8; }
    .rvf-actions{ display:flex; justify-content:flex-end; gap:10px; margin-top:6px; padding-bottom:0; }

    /* Move Balance grouping */
    .mb-stack{ display:flex; flex-direction:column; gap:12px; }
    .mb-block{ display:flex; flex-direction:column; gap:8px; }
    .mb-title{ font-weight:700; font-size:13px; color:#0f172a; padding-left:2px; }
    .mb-row{
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:10px 12px;
    }
    .mb-row .rvf-field{ gap:0; }
    .mb-row .rvf-field input{ width:100%; }
    .mb-amount{ max-width:calc(50% - 6px); }
    }
    @media (max-width: 680px){
      .mb-grid{ grid-template-columns:1fr; }
      .mb-row{ grid-template-columns:1fr; }
    }
    .rvf-btn{
      border-radius:10px; padding:10px 14px; border:1px solid #e7ebf3;
      background:#f8fafc; cursor:pointer; font-weight:700; font-size:14px; color:#0f172a;
      transition: filter .12s ease, transform .05s ease, box-shadow .12s ease;
    }
    .rvf-btn:hover{ filter: brightness(1.03); box-shadow:0 8px 18px rgba(15,23,42,.08); }
    .rvf-btn:active{ transform: translateY(1px); }
    .rvf-btn.primary{ background:#0ea5e9; color:#fff; border-color:#0284c7; }
    .rvf-status{ font-size:13px; min-height:18px; color:#334155; padding-left:2px; }
    .rvf-status.ok{ color:#166534; }
    .rvf-status.err{ color:#b91c1c; }
    @media (max-width: 680px){
      .rvf-grid{ grid-template-columns:1fr; }
      .rvf-actions{ justify-content:flex-start; }
    }
  `;
  shadow.appendChild(style);
}

/* =========================================================
   4) Construction du widget (5 FABs + 5 panneaux draggable)
   ========================================================= */
if (shadow) {
  // --- constants
  const PAD = 8;
  const FAB_SIZE = 48;
  const PANEL_LEFT_MARGIN = 12;

  // Ancrages pour éviter chevauchement & aligner sur la gauche des FABs
  const FAB_LEFT = 16;
  const PANEL_LEFT_ANCHOR = FAB_LEFT + FAB_SIZE + PANEL_LEFT_MARGIN;

  // Petite marge visuelle par rapport au bas (alignement FAB assistant)
  const BOTTOM_MARGIN = 24;

  const showConfirmDialog = ({ title, message, confirmLabel = 'Reposter', cancelLabel = 'Fermer' }) => {
    return new Promise((resolve) => {
      const host = shadow || document.body;
      const overlay = document.createElement('div');
      overlay.style.position = 'fixed';
      overlay.style.inset = '0';
      overlay.style.background = 'rgba(15,23,42,0.45)';
      overlay.style.display = 'flex';
      overlay.style.alignItems = 'center';
      overlay.style.justifyContent = 'center';
      overlay.style.zIndex = 2147483600;
      overlay.style.padding = '12px';

      const card = document.createElement('div');
      card.style.background = '#fff';
      card.style.borderRadius = '14px';
      card.style.boxShadow = '0 18px 42px rgba(2,8,23,0.25)';
      card.style.padding = '18px';
      card.style.width = 'min(380px, 96vw)';
      card.style.fontFamily = 'Inter,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif';
      card.style.color = '#0f172a';
      card.style.display = 'flex';
      card.style.flexDirection = 'column';
      card.style.gap = '10px';

      const ttl = document.createElement('div');
      ttl.textContent = title || 'Confirmer';
      ttl.style.fontWeight = '700';
      ttl.style.fontSize = '16px';

      const msg = document.createElement('div');
      msg.textContent = message || '';
      msg.style.fontSize = '14px';
      msg.style.lineHeight = '1.4';

      const actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.justifyContent = 'flex-end';
      actions.style.gap = '8px';

      const cancelBtn = document.createElement('button');
      cancelBtn.textContent = cancelLabel;
      cancelBtn.style.border = '1px solid #e5e7eb';
      cancelBtn.style.borderRadius = '10px';
      cancelBtn.style.padding = '9px 12px';
      cancelBtn.style.cursor = 'pointer';
      cancelBtn.style.background = '#f8fafc';
      cancelBtn.style.fontWeight = '700';

      const okBtn = document.createElement('button');
      okBtn.textContent = confirmLabel;
      okBtn.style.border = '1px solid #0f4cb0';
      okBtn.style.borderRadius = '10px';
      okBtn.style.padding = '9px 12px';
      okBtn.style.cursor = 'pointer';
      okBtn.style.background = '#1363df';
      okBtn.style.color = '#fff';
      okBtn.style.fontWeight = '700';

      const cleanup = (val) => {
        overlay.remove();
        resolve(val);
      };

      cancelBtn.addEventListener('click', () => cleanup(false));
      okBtn.addEventListener('click', () => cleanup(true));

      actions.appendChild(cancelBtn);
      actions.appendChild(okBtn);
      card.appendChild(ttl);
      card.appendChild(msg);
      card.appendChild(actions);
      overlay.appendChild(card);
      host.appendChild(overlay);
    });
  };

  // États panneau Assistant
  let OPEN_ASSIST = false, MAXI_ASSIST = false, AX, AY;

  // États panneau Templates
  let OPEN_TPL = false, MAXI_TPL = false, TX, TY;

  // États panneau B2W Slack
  let OPEN_B2W = false, BX, BY;

  // États panneau Refund Verification Follow Up
  let OPEN_REFUND = false, RX, RY;

  // États panneau Formations
  let OPEN_FORM = false, MAXI_FORM = false, FX, FY;
  let FORM_ROOT = null;
  let FORM_PROCESSES = null;
  let FORM_BASE = null;
  let FORM_LOADED = false;

  const root = document.createElement('div');
  shadow.appendChild(root);

  /* ======================
     4.1 FAB — TEMPLATES
     ====================== */
  const fabTpl = document.createElement('button');
  fabTpl.className = 'assist-fab fab-templates';
  fabTpl.setAttribute('aria-label', 'Open Templates');
  fabTpl.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
         stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="14" rx="2" ry="2"></rect>
      <path d="M7 8h10M7 12h6"></path>
    </svg>
  `;
  fabTpl.addEventListener('click', () => {
    openTemplates(!OPEN_TPL);
  });
  root.appendChild(fabTpl);

  /* ======================
     4.2 FAB - B2W (Slack)
     ====================== */
  const fabB2w = document.createElement('button');
  fabB2w.className = 'assist-fab fab-b2w';
  fabB2w.setAttribute('aria-label', 'Demande de liaison B2W');
  fabB2w.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 4 4 8h16z" />
      <path d="M3 9h18" />
      <path d="M5 9v7" />
      <path d="M9 9v7" />
      <path d="M13 9v7" />
      <path d="M17 9v7" />
      <path d="M4 16h16" />
      <path d="M2 20h20" />
    </svg>
  `;
  fabB2w.addEventListener('click', () => {
    openB2W(!OPEN_B2W);
  });
  root.appendChild(fabB2w);

  /* ======================
     4.3 FAB - Refund Verification Follow Up
     ====================== */
  const fabRefund = document.createElement('button');
  fabRefund.className = 'assist-fab fab-refund';
  fabRefund.setAttribute('aria-label', 'Refund Verification Follow Up Request');
  fabRefund.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 3v18" />
      <path d="M8 7l4-4 4 4" />
      <path d="M16 17l-4 4-4-4" />
      <path d="M4 12h5" />
      <path d="M15 12h5" />
    </svg>
  `;
  fabRefund.addEventListener('click', () => {
    openRefund(!OPEN_REFUND);
  });
  root.appendChild(fabRefund);

  /* ======================
     4.4 FAB - ASSISTANT
     ====================== */
  const fabAssist = document.createElement('button');
  fabAssist.className = 'assist-fab fab-assistant';
  fabAssist.setAttribute('aria-label', 'Open AI Assist');
  fabAssist.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
         stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="8" width="18" height="10" rx="2" ry="2"></rect>
      <path d="M12 2v4"></path>
      <circle cx="8" cy="13" r="1"></circle>
      <circle cx="16" cy="13" r="1"></circle>
      <path d="M7 18v2"></path>
      <path d="M17 18v2"></path>
      <path d="M3 13H1"></path>
      <path d="M23 13h-2"></path>
    </svg>
  `;
  fabAssist.addEventListener('click', () => {
    openAssistant(!OPEN_ASSIST);
  });
  root.appendChild(fabAssist);

  /* ======================
     4.5 FAB - FORMATIONS (droite)
     ====================== */
  const fabForm = document.createElement('button');
  fabForm.className = 'assist-fab fab-formation';
  fabForm.setAttribute('aria-label', 'Ouvrir les formations');
  fabForm.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
         stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 4h9a3 3 0 0 1 3 3v11.5a.5.5 0 0 1-.8.4l-1.7-1.2a3 3 0 0 0-1.8-.6H5z" />
      <path d="M5 4h9a3 3 0 0 1 3 3v1H5z" />
      <path d="M5 9h9a3 3 0 0 1 3 3v6" />
      <path d="M5 4v16" />
      <path d="M9 12h4" />
      <path d="m15.5 3.5 1 1 2-2" />
    </svg>
  `;
  fabForm.addEventListener('click', () => {
    openFormations(!OPEN_FORM);
  });
  root.appendChild(fabForm);

  /* ======================
     4.5 Panneau ASSISTANT
     ====================== */
  const wrapA = document.createElement('div');
  wrapA.className = 'assist-wrap';
  wrapA.style.display = 'none';
  const cardA = document.createElement('div');
  cardA.className = 'assist-card';
  wrapA.appendChild(cardA);
  root.appendChild(wrapA);

  const hdA = document.createElement('div');
  hdA.className = 'assist-hd';
  hdA.innerHTML = `
    <div class="assist-title">Wave Digital Assistant</div>
    <div class="assist-actions">
      <button class="assist-btn" data-a="maxi">▢</button>
      <button class="assist-btn" data-a="close">✕</button>
    </div>
  `;
  cardA.appendChild(hdA);

  const bodyA = document.createElement('div');
  bodyA.className = 'assist-bd';
  bodyA.innerHTML = `<div id="assistant-root" style="display:flex;flex-direction:column;height:100%"></div>`;
  cardA.appendChild(bodyA);

  /* Drag Assistant */
  let dragA = null;
  const onDownA = (clientX, clientY) => { if (!MAXI_ASSIST) dragA = { sx: clientX, sy: clientY, bx: AX, by: AY }; };
  hdA.addEventListener('mousedown', (e) => { onDownA(e.clientX, e.clientY); e.preventDefault(); });
  hdA.addEventListener('touchstart', (e) => { const t=e.touches?.[0]; if(t){ onDownA(t.clientX,t.clientY); e.preventDefault(); } }, { passive:false });
  const onMoveA = (clientX, clientY) => { if (!dragA) return; AX = dragA.bx + (clientX - dragA.sx); AY = dragA.by + (clientY - dragA.sy); positionAssistant(); };
  window.addEventListener('mousemove', (e) => onMoveA(e.clientX, e.clientY));
  window.addEventListener('touchmove', (e) => { const t=e.touches?.[0]; if(t) onMoveA(t.clientX, t.clientY); }, { passive:false });
  const endDragA = () => { dragA = null; };
  window.addEventListener('mouseup', endDragA);
  window.addEventListener('touchend', endDragA);

  hdA.addEventListener('click', (e) => {
    const a = e.target.closest('.assist-btn')?.dataset?.a;
    if (a === 'close') openAssistant(false);
    if (a === 'maxi') { MAXI_ASSIST = !MAXI_ASSIST; positionAssistant(); persistAssistant(); }
  });

  /* ======================
     4.6 Panneau TEMPLATES
     ====================== */
  const wrapT = document.createElement('div');
  wrapT.className = 'assist-wrap';
  wrapT.style.display = 'none';
  const cardT = document.createElement('div');
  cardT.className = 'assist-card';
  wrapT.appendChild(cardT);
  root.appendChild(wrapT);

  const hdT = document.createElement('div');
  hdT.className = 'assist-hd';
  hdT.innerHTML = `
    <div class="assist-title">Templates</div>
    <div class="assist-actions">
      <button class="assist-btn" data-a="maxi">▢</button>
      <button class="assist-btn" data-a="close">✕</button>
    </div>
  `;
  cardT.appendChild(hdT);

  const bodyT = document.createElement('div');
  bodyT.className = 'assist-bd';
  bodyT.innerHTML = `<div id="templates-root" style="display:flex;flex-direction:column;height:100%"></div>`;
  cardT.appendChild(bodyT);

  /* Drag Templates */
  let dragT = null;
  const onDownT = (clientX, clientY) => { if (!MAXI_TPL) dragT = { sx: clientX, sy: clientY, bx: TX, by: TY }; };
  hdT.addEventListener('mousedown', (e) => { onDownT(e.clientX, e.clientY); e.preventDefault(); });
  hdT.addEventListener('touchstart', (e) => { const t=e.touches?.[0]; if(t){ onDownT(t.clientX,t.clientY); e.preventDefault(); } }, { passive:false });
  const onMoveT = (clientX, clientY) => { if (!dragT) return; TX = dragT.bx + (clientX - dragT.sx); TY = dragT.by + (clientY - dragT.sy); positionTemplates(); };
  window.addEventListener('mousemove', (e) => onMoveT(e.clientX, e.clientY));
  window.addEventListener('touchmove', (e) => { const t=e.touches?.[0]; if(t) onMoveT(t.clientX, t.clientY); }, { passive:false });
  const endDragT = () => { dragT = null; };
  window.addEventListener('mouseup', endDragT);
  window.addEventListener('touchend', endDragT);

  hdT.addEventListener('click', (e) => {
    const a = e.target.closest('.assist-btn')?.dataset?.a;
    if (a === 'close') openTemplates(false);
    if (a === 'maxi') { MAXI_TPL = !MAXI_TPL; positionTemplates(); persistTemplates(); }
  });

  /* ======================
     4.7 Panneau B2W (Slack)
     ====================== */
  const wrapB = document.createElement('div');
  wrapB.className = 'assist-wrap';
  wrapB.style.display = 'none';
  const cardB = document.createElement('div');
  cardB.className = 'assist-card';
  wrapB.appendChild(cardB);
  root.appendChild(wrapB);

  const hdB = document.createElement('div');
  hdB.className = 'assist-hd';
  hdB.innerHTML = `
    <div class="assist-title">B2W Link Request</div>
    <div class="assist-actions">
      <button class="assist-btn" data-a="close">x</button>
    </div>
  `;
  cardB.appendChild(hdB);

  const bodyB = document.createElement('div');
  bodyB.className = 'assist-bd';
  bodyB.innerHTML = `
        <div class="b2w-wrap">
      <div class="b2w-card">
        <p style="margin:0;font-weight:700;font-size:15px;">Demande de liaison B2W</p>
        <div class="b2w-grid">
          <label class="b2w-field">
            <span class="b2w-label">Nom du client</span>
            <input data-b2w="client" type="text" placeholder="Prenom Nom" />
          </label>
          <label class="b2w-field">
            <span class="b2w-label">Numero</span>
            <input data-b2w="phone" type="tel" placeholder="+221..." />
          </label>
          <label class="b2w-field">
            <span class="b2w-label">Numero de carte d'identite</span>
            <input data-b2w="id" type="text" placeholder="CNI / Passeport" />
          </label>
          <label class="b2w-field">
            <span class="b2w-label">Localisation</span>
            <input data-b2w="location" type="text" placeholder="Ville / Quartier" />
          </label>
          <label class="b2w-field">
            <span class="b2w-label">Banque</span>
            <input data-b2w="bank" type="text" placeholder="Nom de la banque" />
          </label>
          <label class="b2w-field">
            <span class="b2w-label">Ancien telephone</span>
            <input data-b2w="old-phone" type="text" placeholder="Marque / modele" />
          </label>
          <label class="b2w-field">
            <span class="b2w-label">Nouveau telephone</span>
            <input data-b2w="new-phone" type="text" placeholder="Marque / modele" />
          </label>
        </div>
        <div class="b2w-status" data-b2w="status"></div>
        <div class="b2w-actions">
          <button class="b2w-btn" data-b2w="clear" type="button">Effacer</button>
          <button class="b2w-btn" data-b2w="close" type="button">Fermer</button>
          <button class="b2w-btn primary" data-b2w="send" type="button">Envoyer</button>
        </div>
      </div>
    </div>
  `;
  cardB.appendChild(bodyB);

  /* Drag B2W */
  let dragB = null;
  const onDownB = (clientX, clientY) => { dragB = { sx: clientX, sy: clientY, bx: BX, by: BY }; };
  hdB.addEventListener('mousedown', (e) => { onDownB(e.clientX, e.clientY); e.preventDefault(); });
  hdB.addEventListener('touchstart', (e) => { const t=e.touches?.[0]; if(t){ onDownB(t.clientX,t.clientY); e.preventDefault(); } }, { passive:false });
  const onMoveB = (clientX, clientY) => { if (!dragB) return; BX = dragB.bx + (clientX - dragB.sx); BY = dragB.by + (clientY - dragB.sy); positionB2W(); };
  window.addEventListener('mousemove', (e) => onMoveB(e.clientX, e.clientY));
  window.addEventListener('touchmove', (e) => { const t=e.touches?.[0]; if(t) onMoveB(t.clientX, t.clientY); }, { passive:false });
  const endDragB = () => { dragB = null; };
  window.addEventListener('mouseup', endDragB);
  window.addEventListener('touchend', endDragB);

  hdB.addEventListener('click', (e) => {
    const a = e.target.closest('.assist-btn')?.dataset?.a;
    if (a === 'close') openB2W(false);
  });

  const B2W_WEBHOOK = 'https://hooks.slack.com/triggers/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';
  const b2wInputs = {
    client: bodyB.querySelector('[data-b2w="client"]'),
    phone: bodyB.querySelector('[data-b2w="phone"]'),
    id: bodyB.querySelector('[data-b2w="id"]'),
    location: bodyB.querySelector('[data-b2w="location"]'),
    bank: bodyB.querySelector('[data-b2w="bank"]'),
    oldPhone: bodyB.querySelector('[data-b2w="old-phone"]'),
    newPhone: bodyB.querySelector('[data-b2w="new-phone"]'),
  };
  const b2wStatus = bodyB.querySelector('[data-b2w="status"]');
  const b2wSend = bodyB.querySelector('[data-b2w="send"]');
  const b2wClose = bodyB.querySelector('[data-b2w="close"]');
  const b2wClear = bodyB.querySelector('[data-b2w="clear"]');
  let b2wSending = false;
  let lastB2wPayload = null;

  const readAgentName = () => {
    const btn = document.querySelector('[data-testid="profile-card-button"]') || document.querySelector('button[title^="User "]');
    if (!btn) return '';
    const raw = btn.getAttribute('title') || btn.getAttribute('aria-label') || '';
    const cleaned = raw.replace(/^User\s+/i, '');
    return (cleaned.split('.')[0] || '').trim();
  };

  const setB2wStatus = (type, msg) => {
    if (!b2wStatus) return;
    b2wStatus.className = 'b2w-status' + (type ? ` ${type}` : '');
    b2wStatus.textContent = msg || '';
  };

  const readB2wValues = () => ({
    client: (b2wInputs.client?.value || '').trim(),
    phone: (b2wInputs.phone?.value || '').trim(),
    id: (b2wInputs.id?.value || '').trim(),
    location: (b2wInputs.location?.value || '').trim(),
    bank: (b2wInputs.bank?.value || '').trim(),
    oldPhone: (b2wInputs.oldPhone?.value || '').trim(),
    newPhone: (b2wInputs.newPhone?.value || '').trim(),
  });

  const focusB2w = () => { if (b2wInputs.client) b2wInputs.client.focus(); };
  const clearB2w = () => {
    Object.values(b2wInputs).forEach((el) => { if (el) el.value = ''; });
    setB2wStatus('', '');
    focusB2w();
  };

  async function submitB2w(){
    if (b2wSending) return;
    const values = readB2wValues();
    const agentName = readAgentName();
    const requiredKeys = ['client','phone','id','bank','oldPhone','newPhone'];
    const missingKey = requiredKeys.find((k) => !values[k]);
    if (missingKey) {
      setB2wStatus('err', 'Tous les champs sont requis sauf localisation.');
      b2wInputs[missingKey]?.focus();
      return;
    }
    const textPayload = [
      '*B2W Link Request*',
      `Client: ${values.client}`,
      `Numero: ${values.phone}`,
      `CNI: ${values.id || 'N/A'}`,
      `Localisation: ${values.location || 'N/A'}`,
      `Banque: ${values.bank || 'N/A'}`,
      `Ancien telephone: ${values.oldPhone || 'N/A'}`,
      `Nouveau telephone: ${values.newPhone || 'N/A'}`,
      `By: ${agentName || 'N/A'}`,
    ].join('\n');

    const payload = {
      text: textPayload,
      client_name: values.client,
      phone_number: values.phone,
      id_number: values.id,
      location: values.location,
      bank: values.bank,
      old_phone: values.oldPhone,
      new_phone: values.newPhone,
      agent: agentName,
      by: agentName,
    };

    const payloadKey = JSON.stringify(payload);
    if (lastB2wPayload && payloadKey === lastB2wPayload) {
      const proceed = await showConfirmDialog({
        title: 'Demande déjà postée',
        message: 'Cette demande Bank to Wallet vient d’être envoyée avec les mêmes informations. Voulez-vous la reposter ?',
      });
      if (!proceed) return;
    }

    b2wSending = true;
    if (b2wSend) { b2wSend.disabled = true; b2wSend.textContent = 'Envoi...'; }

    try {
      // no-cors + text/plain pour eviter le preflight et laisser passer le webhook Slack
      const res = await fetch(B2W_WEBHOOK, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(payload),
      });
      const ok = !res || res.ok || res.type === 'opaque';
      if (!ok) throw new Error('Request failed');
      setB2wStatus('ok', 'Demande envoyee sur Slack.');
      lastB2wPayload = payloadKey;
    } catch (err) {
      console.warn('[Assist] B2W webhook error', err);
      setB2wStatus('err', 'Envoi impossible. Merci de reessayer.');
    } finally {
      b2wSending = false;
      if (b2wSend) { b2wSend.disabled = false; b2wSend.textContent = 'Envoyer'; }
    }
  }

  b2wSend?.addEventListener('click', submitB2w);
  b2wClose?.addEventListener('click', () => openB2W(false));
  b2wClear?.addEventListener('click', clearB2w);

  /* ======================
     4.8 Panneau Refund Verification Follow Up
     ====================== */
  const wrapR = document.createElement('div');
  wrapR.className = 'assist-wrap';
  wrapR.style.display = 'none';
  const cardR = document.createElement('div');
  cardR.className = 'assist-card';
  wrapR.appendChild(cardR);
  root.appendChild(wrapR);

  const hdR = document.createElement('div');
  hdR.className = 'assist-hd';
  hdR.innerHTML = `
    <div class="rvf-mode-hd">
      <select class="rvf-mode" data-rvf="mode">
        <option value="refund">Refund Verification Follow Up</option>
        <option value="move-balance">Move Balance</option>
      </select>
    </div>
    <div class="assist-actions">
      <button class="assist-btn" data-a="close">x</button>
    </div>
  `;
  cardR.appendChild(hdR);

  const bodyR = document.createElement('div');
  bodyR.className = 'assist-bd';
  bodyR.innerHTML = `
    <div class="rvf-wrap">
      <div class="rvf-card">
        <p data-rvf="title" style="margin:0;font-weight:700;font-size:15px;">Refund Verification Follow Up Request</p>
        <div data-rvf="refund-form">
          <div class="rvf-grid">
            <label class="rvf-field">
              <span class="rvf-label">Qui nous contacte ?</span>
              <select data-rvf="contact">
                <option value="sender">Sender</option>
                <option value="recipient">Recipient</option>
              </select>
            </label>
            <label class="rvf-field">
              <span class="rvf-label">Nom du client</span>
              <input data-rvf="client" type="text" placeholder="Prenom Nom" />
            </label>
            <label class="rvf-field">
              <span class="rvf-label">Numero de telephone</span>
              <input data-rvf="phone" type="tel" placeholder="+221..." />
            </label>
            <label class="rvf-field">
              <span class="rvf-label">Transaction ID</span>
              <input data-rvf="transaction" type="text" placeholder="ID de transaction" />
            </label>
            <label class="rvf-field">
              <span class="rvf-label">Demande du client</span>
              <select data-rvf="request"></select>
            </label>
          </div>
          <label class="rvf-field" data-rvf="custom-wrap" style="display:none;margin-top:10px;">
            <span class="rvf-label">Preciser la demande</span>
            <textarea data-rvf="custom-request" placeholder="Decrivez la demande du client"></textarea>
          </label>
        </div>
        <div data-rvf="move-form" style="display:none;">
          <div class="mb-stack">
            <div class="mb-block">
              <div class="mb-title">From</div>
              <div class="mb-row">
                <label class="rvf-field">
                  <input data-mb="from-name" type="text" placeholder="Prenom Nom" />
                </label>
                <label class="rvf-field">
                  <input data-mb="from-phone" type="tel" placeholder="+221..." />
                </label>
              </div>
            </div>
            <div class="mb-block">
              <div class="mb-title">To</div>
              <div class="mb-row">
                <label class="rvf-field">
                  <input data-mb="to-name" type="text" placeholder="Prenom Nom" />
                </label>
                <label class="rvf-field">
                  <input data-mb="to-phone" type="tel" placeholder="+221..." />
                </label>
              </div>
            </div>
          </div>
          <label class="rvf-field mb-amount" style="margin-top:10px;">
            <span class="rvf-label">Montant</span>
            <input data-mb="amount" type="text" placeholder="Montant" />
          </label>
          <div class="rvf-field" style="margin-top:10px;">
            <span class="rvf-label">Raison</span>
            <select data-mb="comment-select">
              <option value="lost-sim">Lost SIM</option>
              <option value="sim-reassigned">Carte SIM Reattribuee</option>
              <option value="other">Autre</option>
            </select>
          </div>
          <label class="rvf-field" data-mb="comment-wrap" style="display:none;margin-top:10px;">
            <span class="rvf-label">Commentaire detaille</span>
            <textarea data-mb="comment" placeholder="Ajoutez un commentaire"></textarea>
          </label>
        </div>
        <div class="rvf-status" data-rvf="status"></div>
        <div class="rvf-actions">
          <button class="rvf-btn" data-rvf="clear" type="button">Effacer</button>
          <button class="rvf-btn" data-rvf="close" type="button">Fermer</button>
          <button class="rvf-btn primary" data-rvf="send" type="button">Envoyer</button>
        </div>
      </div>
    </div>
  `;

  cardR.appendChild(bodyR);

  /* Drag Refund Follow Up */
  let dragR = null;
  const onDownR = (clientX, clientY, target) => {
    if (target?.closest('select.rvf-mode')) return; // ne pas drag quand on clique sur le select
    dragR = { sx: clientX, sy: clientY, bx: RX, by: RY };
  };
  hdR.addEventListener('mousedown', (e) => {
    if (e.target.closest('select.rvf-mode')) return; // laisser les controles interactifs
    onDownR(e.clientX, e.clientY, e.target);
    e.preventDefault();
  });
  hdR.addEventListener('touchstart', (e) => {
    if (e.target.closest('select.rvf-mode')) return;
    const t=e.touches?.[0];
    if(t){ onDownR(t.clientX,t.clientY, e.target); e.preventDefault(); }
  }, { passive:false });
  const onMoveR = (clientX, clientY) => { if (!dragR) return; RX = dragR.bx + (clientX - dragR.sx); RY = dragR.by + (clientY - dragR.sy); positionRefund(); };
  window.addEventListener('mousemove', (e) => onMoveR(e.clientX, e.clientY));
  window.addEventListener('touchmove', (e) => { const t=e.touches?.[0]; if(t) onMoveR(t.clientX, t.clientY); }, { passive:false });
  const endDragR = () => { dragR = null; };
  window.addEventListener('mouseup', endDragR);
  window.addEventListener('touchend', endDragR);

  hdR.addEventListener('click', (e) => {
    const a = e.target.closest('.assist-btn')?.dataset?.a;
    if (a === 'close') openRefund(false);
  });

  const REFUND_WEBHOOK = 'https://hooks.slack.com/triggers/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';
  const MOVE_BALANCE_WEBHOOK = 'https://hooks.slack.com/triggers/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';
  const rvfInputs = {
    mode: cardR.querySelector('[data-rvf="mode"]'),
    title: bodyR.querySelector('[data-rvf="title"]'),
    refundForm: bodyR.querySelector('[data-rvf="refund-form"]'),
    moveForm: bodyR.querySelector('[data-rvf="move-form"]'),
    contact: bodyR.querySelector('[data-rvf="contact"]'),
    client: bodyR.querySelector('[data-rvf="client"]'),
    phone: bodyR.querySelector('[data-rvf="phone"]'),
    transaction: bodyR.querySelector('[data-rvf="transaction"]'),
    request: bodyR.querySelector('[data-rvf="request"]'),
    customWrap: bodyR.querySelector('[data-rvf="custom-wrap"]'),
    customRequest: bodyR.querySelector('[data-rvf="custom-request"]'),
  };
    const moveInputs = {
      fromName: bodyR.querySelector('[data-mb="from-name"]'),
      fromPhone: bodyR.querySelector('[data-mb="from-phone"]'),
      toName: bodyR.querySelector('[data-mb="to-name"]'),
      toPhone: bodyR.querySelector('[data-mb="to-phone"]'),
      amount: bodyR.querySelector('[data-mb="amount"]'),
      commentWrap: bodyR.querySelector('[data-mb="comment-wrap"]'),
      commentSelect: bodyR.querySelector('[data-mb="comment-select"]'),
      comment: bodyR.querySelector('[data-mb="comment"]'),
    };
  const rvfStatus = bodyR.querySelector('[data-rvf="status"]');
  const rvfSend = bodyR.querySelector('[data-rvf="send"]');
  const rvfClose = bodyR.querySelector('[data-rvf="close"]');
  const rvfClear = bodyR.querySelector('[data-rvf="clear"]');
  let rvfSending = false;
  let lastRvfPayload = null;
  let lastMovePayload = null;

  const RVF_OPTIONS = {
    sender: [
      { value: 'sender-return-sender', label: 'Sender souhaite que les fonds lui soient retournes' },
      { value: 'sender-return-recipient', label: 'Sender souhaite que les fonds soient retournes au recipient' },
      { value: 'other', label: 'Autre' },
    ],
    recipient: [
      { value: 'recipient-return-sender', label: 'Recipient souhaite que les fonds soient retournes au sender' },
      { value: 'recipient-return-recipient', label: 'Recipient souhaite que les fonds lui soient retournes' },
      { value: 'other', label: 'Autre' },
    ],
  };

  const setRvfStatus = (type, msg) => {
    if (!rvfStatus) return;
    rvfStatus.className = 'rvf-status' + (type ? ` ${type}` : '');
    rvfStatus.textContent = msg || '';
  };
  const getRvfMode = () => (rvfInputs.mode?.value === 'move-balance' ? 'move-balance' : 'refund');

  const populateRvfRequest = () => {
    if (!rvfInputs.request) return;
    const contact = (rvfInputs.contact?.value || 'sender').toLowerCase();
    const options = contact === 'recipient' ? RVF_OPTIONS.recipient : RVF_OPTIONS.sender;
    const prev = rvfInputs.request.value;
    rvfInputs.request.innerHTML = '';
    options.forEach((opt) => {
      const node = document.createElement('option');
      node.value = opt.value;
      node.textContent = opt.label;
      rvfInputs.request.appendChild(node);
    });
    const nextValue = options.find((opt) => opt.value === prev)?.value || options[0]?.value || '';
    if (nextValue) rvfInputs.request.value = nextValue;
    toggleCustomRequest();
  };

  const toggleCustomRequest = () => {
    if (getRvfMode() === 'move-balance') {
      if (rvfInputs.customWrap) rvfInputs.customWrap.style.display = 'none';
      updateRefundHeight(true); // keep height in sync when mode changes
      positionRefund();
      return;
    }
    const isOther = (rvfInputs.request?.value || '') === 'other';
    if (rvfInputs.customWrap) rvfInputs.customWrap.style.display = isOther ? 'flex' : 'none';
    updateRefundHeight(true);
    positionRefund();
  };
  const updateRvfModeUI = () => {
    const mode = getRvfMode();
    const isRefund = mode !== 'move-balance';
    setRvfStatus('', '');
    if (rvfInputs.title) rvfInputs.title.textContent = isRefund ? 'Refund Verification Follow Up Request' : 'Move Balance Request';
    if (rvfInputs.refundForm) rvfInputs.refundForm.style.display = isRefund ? 'block' : 'none';
    if (rvfInputs.moveForm) rvfInputs.moveForm.style.display = isRefund ? 'none' : 'block';
    if (isRefund) {
      populateRvfRequest();
      toggleCustomRequest();
      focusRefund();
    } else {
      focusMove();
    }
    updateRefundHeight(true);
    positionRefund();
  };

  const readRvfValues = () => ({
    contact: (rvfInputs.contact?.value || '').trim(),
    client: (rvfInputs.client?.value || '').trim(),
    phone: (rvfInputs.phone?.value || '').trim(),
    transaction: (rvfInputs.transaction?.value || '').trim(),
    request: (rvfInputs.request?.value || '').trim(),
    customRequest: (rvfInputs.customRequest?.value || '').trim(),
  });

  const getRequestLabel = () => {
    const contact = (rvfInputs.contact?.value || 'sender').toLowerCase();
    const options = contact === 'recipient' ? RVF_OPTIONS.recipient : RVF_OPTIONS.sender;
    const current = rvfInputs.request?.value || '';
    if (current === 'other') return (rvfInputs.customRequest?.value || 'Autre').trim() || 'Autre';
    return options.find((opt) => opt.value === current)?.label || current;
  };
  const toggleMoveComment = () => {
    const val = (moveInputs.commentSelect?.value || '').toLowerCase();
    const show = val === 'other';
    if (moveInputs.commentWrap) moveInputs.commentWrap.style.display = show ? 'flex' : 'none';
    if (!show && moveInputs.comment) moveInputs.comment.value = '';
    updateRefundHeight(true);
    positionRefund();
  };
  const readMoveValues = () => ({
    fromName: (moveInputs.fromName?.value || '').trim(),
    fromPhone: (moveInputs.fromPhone?.value || '').trim(),
    toName: (moveInputs.toName?.value || '').trim(),
    toPhone: (moveInputs.toPhone?.value || '').trim(),
    amount: (moveInputs.amount?.value || '').trim(),
    comment: (moveInputs.comment?.value || '').trim(),
  });

  const focusRefund = () => { if (rvfInputs.client) rvfInputs.client.focus(); };
  const focusMove = () => { if (moveInputs.fromName) moveInputs.fromName.focus(); };
  const focusCurrent = () => { getRvfMode() === 'move-balance' ? focusMove() : focusRefund(); };
  const clearRvf = () => {
    setRvfStatus('', '');
    if (getRvfMode() === 'move-balance') {
      if (moveInputs.fromName) moveInputs.fromName.value = '';
      if (moveInputs.fromPhone) moveInputs.fromPhone.value = '';
      if (moveInputs.toName) moveInputs.toName.value = '';
      if (moveInputs.toPhone) moveInputs.toPhone.value = '';
      if (moveInputs.amount) moveInputs.amount.value = '';
      if (moveInputs.comment) moveInputs.comment.value = '';
      if (moveInputs.commentSelect) moveInputs.commentSelect.value = moveInputs.commentSelect.querySelector('option')?.value || 'lost-sim';
      toggleMoveComment();
      focusMove();
      updateRefundHeight(true);
      positionRefund();
      return;
    }
    if (rvfInputs.contact) rvfInputs.contact.value = 'sender';
    if (rvfInputs.client) rvfInputs.client.value = '';
    if (rvfInputs.phone) rvfInputs.phone.value = '';
    if (rvfInputs.transaction) rvfInputs.transaction.value = '';
    if (rvfInputs.customRequest) rvfInputs.customRequest.value = '';
    populateRvfRequest();
    if (rvfInputs.request) rvfInputs.request.value = rvfInputs.request.querySelector('option')?.value || '';
    toggleCustomRequest();
    focusRefund();
  };

  async function submitRefund(){
    if (rvfSending) return;
    const values = readRvfValues();
    const agentName = readAgentName();
    populateRvfRequest();
    toggleCustomRequest();
    const requiredKeys = ['contact','client','phone','transaction','request'];
    if (values.request === 'other' && !values.customRequest) {
      setRvfStatus('err', 'Merci de préciser la demande du client.');
      rvfInputs.customRequest?.focus();
      return;
    }
    const missingKey = requiredKeys.find((k) => !values[k]);
    if (missingKey) {
      setRvfStatus('err', 'Merci de remplir tous les champs.');
      rvfInputs[missingKey]?.focus();
      return;
    }

    const requestLabel = getRequestLabel();
    const textPayload = [
      '*Refund Verification Follow Up Request*',
      `Contact: ${values.contact}`,
      `Nom: ${values.client}`,
      `Numero: ${values.phone}`,
      `Transaction ID: ${values.transaction}`,
      `Demande: ${requestLabel || values.request}`,
      `By: ${agentName || 'N/A'}`,
    ].join('\n');

    const payload = {
      text: textPayload,
      contact: values.contact,
      client_name: values.client,
      phone_number: values.phone,
      transaction_id: values.transaction,
      request: values.request,
      request_label: requestLabel,
      request_custom: values.customRequest || undefined,
      agent: agentName,
    };

    const payloadKey = JSON.stringify(payload);
    if (lastRvfPayload && payloadKey === lastRvfPayload) {
      const proceed = await showConfirmDialog({
        title: 'Demande déjà postée',
        message: 'Cette demande de Refund Verification a déjà été envoyée avec ces informations. Voulez-vous la reposter ?',
      });
      if (!proceed) return;
    }

    rvfSending = true;
    if (rvfSend) { rvfSend.disabled = true; rvfSend.textContent = 'Envoi...'; }

    try {
      // Slack trigger: prefer no-cors + text/plain pour éviter les erreurs CORS
      const res = await fetch(REFUND_WEBHOOK, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(payload),
      });
      const ok = !res || res.ok || res.type === 'opaque';
      if (!ok) throw new Error('Request failed');
      setRvfStatus('ok', 'Demande envoyee sur Slack.');
      lastRvfPayload = payloadKey;
    } catch (err) {
      console.warn('[Assist] Refund follow up webhook error', err);
      setRvfStatus('err', 'Envoi impossible. Merci de reessayer.');
    } finally {
      rvfSending = false;
      if (rvfSend) { rvfSend.disabled = false; rvfSend.textContent = 'Envoyer'; }
    }
  }

  async function submitMoveBalance(){
    if (rvfSending) return;
    const values = readMoveValues();
    const agentName = readAgentName();
    const requiredKeys = ['fromName','fromPhone','toName','toPhone','amount'];
    if ((moveInputs.commentSelect?.value || '') === 'other') requiredKeys.push('comment');
    const missingKey = requiredKeys.find((k) => !values[k]);
    if (missingKey) {
      setRvfStatus('err', 'Merci de remplir tous les champs.');
      const map = {
        fromName: moveInputs.fromName,
        fromPhone: moveInputs.fromPhone,
        toName: moveInputs.toName,
        toPhone: moveInputs.toPhone,
        amount: moveInputs.amount,
        comment: moveInputs.comment,
      };
      map[missingKey]?.focus();
      return;
    }

    const commentLabel = (() => {
      const val = moveInputs.commentSelect?.value || '';
      if (val === 'lost-sim') return 'Lost SIM';
      if (val === 'sim-reassigned') return 'Carte SIM Reattribuee';
      return values.comment || 'Autre';
    })();

    const textPayload = [
      '*Move Balance Request*',
      `From: ${values.fromName} (${values.fromPhone})`,
      `To: ${values.toName} (${values.toPhone})`,
      `Montant: ${values.amount}`,
      `Commentaire: ${commentLabel}`,
      `By: ${agentName || 'N/A'}`,
    ].join('\n');

    const payload = {
      text: textPayload,
      type: 'move-balance',
      from_name: values.fromName,
      from_phone: values.fromPhone,
      to_name: values.toName,
      to_phone: values.toPhone,
      amount: values.amount,
      comment: values.comment || commentLabel,
      agent: agentName,
    };

    const payloadKey = JSON.stringify(payload);
    if (lastMovePayload && payloadKey === lastMovePayload) {
      const proceed = await showConfirmDialog({
        title: 'Demande deja postee',
        message: 'Cette demande Move Balance a deja ete envoyee avec ces informations. Voulez-vous la reposter ?',
      });
      if (!proceed) return;
    }

    rvfSending = true;
    if (rvfSend) { rvfSend.disabled = true; rvfSend.textContent = 'Envoi...'; }

    try {
      const res = await fetch(MOVE_BALANCE_WEBHOOK, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(payload),
      });
      const ok = !res || res.ok || res.type === 'opaque';
      if (!ok) throw new Error('Request failed');
      setRvfStatus('ok', 'Demande envoyee sur Slack.');
      lastMovePayload = payloadKey;
    } catch (err) {
      console.warn('[Assist] Move balance webhook error', err);
      setRvfStatus('err', 'Envoi impossible. Merci de reessayer.');
    } finally {
      rvfSending = false;
      if (rvfSend) { rvfSend.disabled = false; rvfSend.textContent = 'Envoyer'; }
    }
  }

  const handleRvfSend = () => {
    if (getRvfMode() === 'move-balance') return submitMoveBalance();
    return submitRefund();
  };

  populateRvfRequest();
  updateRvfModeUI();
  rvfInputs.mode?.addEventListener('change', updateRvfModeUI);
  rvfInputs.contact?.addEventListener('change', populateRvfRequest);
  rvfInputs.request?.addEventListener('change', toggleCustomRequest);
  moveInputs.commentSelect?.addEventListener('change', toggleMoveComment);
  rvfSend?.addEventListener('click', handleRvfSend);
  rvfClose?.addEventListener('click', () => openRefund(false));
  rvfClear?.addEventListener('click', clearRvf);

  /* ======================
     4.9 Panneau FORMATIONS
     ====================== */
  const wrapF = document.createElement('div');
  wrapF.className = 'assist-wrap';
  wrapF.style.display = 'none';
  const cardF = document.createElement('div');
  cardF.className = 'assist-card';
  wrapF.appendChild(cardF);
  root.appendChild(wrapF);

  const hdF = document.createElement('div');
  hdF.className = 'assist-hd';
  hdF.innerHTML = `
    <div class="assist-title">Formations</div>
    <div class="assist-actions">
      <button class="assist-btn" data-a="maxi">�-�</button>
      <button class="assist-btn" data-a="close">�o</button>
    </div>
  `;
  cardF.appendChild(hdF);

  const bodyF = document.createElement('div');
  bodyF.className = 'assist-bd';
  bodyF.innerHTML = `<div id="formations-root" style="display:flex;flex-direction:column;height:100%"></div>`;
  cardF.appendChild(bodyF);

  /* Drag Formations */
  let dragF = null;
  const onDownF = (clientX, clientY) => { if (!MAXI_FORM) dragF = { sx: clientX, sy: clientY, bx: FX, by: FY }; };
  hdF.addEventListener('mousedown', (e) => { onDownF(e.clientX, e.clientY); e.preventDefault(); });
  hdF.addEventListener('touchstart', (e) => { const t=e.touches?.[0]; if(t){ onDownF(t.clientX,t.clientY); e.preventDefault(); } }, { passive:false });
  const onMoveF = (clientX, clientY) => { if (!dragF) return; FX = dragF.bx + (clientX - dragF.sx); FY = dragF.by + (clientY - dragF.sy); positionFormations(); };
  window.addEventListener('mousemove', (e) => onMoveF(e.clientX, e.clientY));
  window.addEventListener('touchmove', (e) => { const t=e.touches?.[0]; if(t) onMoveF(t.clientX, t.clientY); }, { passive:false });
  const endDragF = () => { dragF = null; };
  window.addEventListener('mouseup', endDragF);
  window.addEventListener('touchend', endDragF);

  hdF.addEventListener('click', (e) => {
    const a = e.target.closest('.assist-btn')?.dataset?.a;
    if (a === 'close') openFormations(false);
    if (a === 'maxi') { MAXI_FORM = !MAXI_FORM; positionFormations(); persistFormations(); }
  });

  /* =========================================================
     5) Position / Persist — Assistant
     ========================================================= */
  const LS_A = 'waveAssist.layout.assistant.v1';
  const loadA = () => { try { return JSON.parse(localStorage.getItem(LS_A)) || null; } catch { return null; } };
  const saveA = (obj) => { try { localStorage.setItem(LS_A, JSON.stringify(obj)); } catch {} };

  function positionAssistant() {
    const vw = innerWidth, vh = innerHeight;

    if (MAXI_ASSIST) {
      wrapA.style.left = PAD + 'px';
      wrapA.style.top  = PAD + 'px';
      cardA.style.width  = `calc(100vw - ${PAD*2}px)`;
      cardA.style.height = `calc(100vh - ${PAD*2}px)`;
      return;
    }

    const W = 720, H = 460;
    cardA.style.width  = W + 'px';
    cardA.style.height = H + 'px';

    if (AX == null || AY == null) {
      AX = PANEL_LEFT_ANCHOR;
      AY = vh - (H + BOTTOM_MARGIN); // aligné en bas avec petite marge
    }

    const maxX = Math.max(PAD, vw - (W + PAD));
    const maxY = Math.max(PAD, vh - (H + BOTTOM_MARGIN));

    const clampedLeft = Math.min(Math.max(PANEL_LEFT_ANCHOR, AX), maxX);
    const top = Math.min(Math.max(PAD, AY), maxY);

    wrapA.style.left = clampedLeft + 'px';
    wrapA.style.top  = top + 'px';
  }

  function persistAssistant(){ saveA({ x:AX, y:AY, maxi:MAXI_ASSIST }); }
  function restoreAssistant(){ const s = loadA(); if (s){ AX=s.x; AY=s.y; MAXI_ASSIST=!!s.maxi; } positionAssistant(); }

  /* =========================================================
     6) Position / Persist — Templates
     ========================================================= */
  // ⚠️ v2 pour « réinitialiser » l’ancienne position sauvegardée trop haute
  const LS_T = 'waveAssist.layout.templates.v2';
  const loadT = () => { try { return JSON.parse(localStorage.getItem(LS_T)) || null; } catch { return null; } };
  const saveT = (obj) => { try { localStorage.setItem(LS_T, JSON.stringify(obj)); } catch {} };

  function positionTemplates() {
    const vw = innerWidth, vh = innerHeight;

    if (MAXI_TPL) {
      wrapT.style.left = PAD + 'px';
      wrapT.style.top  = PAD + 'px';
      cardT.style.width  = `calc(100vw - ${PAD*2}px)`;
      cardT.style.height = `calc(100vh - ${PAD*2}px)`;
      return;
    }

    const W = 720, H = 460;
    cardT.style.width  = W + 'px';
    cardT.style.height = H + 'px';

    // première ouverture (ou après reset v2) → aligne en bas comme l’assistant
    if (TX == null || TY == null) {
      TX = PANEL_LEFT_ANCHOR;
      TY = vh - (H + BOTTOM_MARGIN);
    }

    const maxX = Math.max(PAD, vw - (W + PAD));
    const maxY = Math.max(PAD, vh - (H + BOTTOM_MARGIN));

    const clampedLeft = Math.min(Math.max(PANEL_LEFT_ANCHOR, TX), maxX);
    const top = Math.min(Math.max(PAD, TY), maxY);

    wrapT.style.left = clampedLeft + 'px';
    wrapT.style.top  = top + 'px';
  }

  function persistTemplates(){ saveT({ x:TX, y:TY, maxi:MAXI_TPL }); }
  function restoreTemplates(){ const s = loadT(); if (s){ TX=s.x; TY=s.y; MAXI_TPL=!!s.maxi; } positionTemplates(); }

  /* =========================================================
     7) Position / Persist - B2W
     ========================================================= */
  const LS_B = 'waveAssist.layout.b2w.v2';
  const loadB = () => { try { return JSON.parse(localStorage.getItem(LS_B)) || null; } catch { return null; } };
  const saveB = (obj) => { try { localStorage.setItem(LS_B, JSON.stringify(obj)); } catch {} };

  function positionB2W() {
    const vw = innerWidth, vh = innerHeight;

    const W = 720, H = 520;
    cardB.style.width  = W + 'px';
    cardB.style.height = H + 'px';

    if (BX == null || BY == null) {
      BX = Math.max(PAD, (vw - W) / 2);
      BY = Math.max(PAD, PAD + 40);
    }

    const maxX = Math.max(PAD, vw - (W + PAD));
    const maxY = Math.max(PAD, vh - (H + BOTTOM_MARGIN));

    const clampedLeft = Math.min(Math.max(PAD, BX), maxX);
    const top = Math.min(Math.max(PAD, BY), maxY);

    wrapB.style.left = clampedLeft + 'px';
    wrapB.style.top  = top + 'px';
  }

  function persistB2W(){ saveB({ x:BX, y:BY }); }
  function restoreB2W(){ const s = loadB(); if (s){ BX=s.x; BY=s.y; } positionB2W(); focusB2w(); }

  /* =========================================================
     8) Position / Persist - Refund Follow Up
     ========================================================= */
  const LS_R = 'waveAssist.layout.refund.v1';
  const loadR = () => { try { return JSON.parse(localStorage.getItem(LS_R)) || null; } catch { return null; } };
  const saveR = (obj) => { try { localStorage.setItem(LS_R, JSON.stringify(obj)); } catch {} };

  function positionRefund() {
    const vw = innerWidth, vh = innerHeight;

    const W = 720;
    const H = updateRefundHeight(true);
    cardR.style.width  = W + 'px';

    if (RX == null || RY == null) {
      RX = Math.max(PAD, (vw - W) / 2);
      RY = Math.max(PAD, PAD + 72);
    }

    const maxX = Math.max(PAD, vw - (W + PAD));
    const maxY = Math.max(PAD, vh - (H + BOTTOM_MARGIN));

    const clampedLeft = Math.min(Math.max(PAD, RX), maxX);
    const top = Math.min(Math.max(PAD, RY), maxY);

    wrapR.style.left = clampedLeft + 'px';
    wrapR.style.top  = top + 'px';
  }

  function persistRefund(){ saveR({ x:RX, y:RY }); }
  function restoreRefund(){
    const s = loadR();
    if (s){ RX=s.x; RY=s.y; }
    updateRvfModeUI();
  }
  function updateRefundHeight(forceMeasure = true){
    const viewportCap = Math.max(420, innerHeight - (PAD * 2 + BOTTOM_MARGIN));

    // reset to natural size before measuring to avoid accumulating height on repeated updates
    if (cardR) {
      cardR.style.height = 'auto';
      cardR.style.maxHeight = 'none';
    }

    let measured = 0;
    if (forceMeasure) {
      try {
        const headH = hdR?.offsetHeight || 0;
        const bodyH = bodyR?.scrollHeight || 0;
        measured = headH + bodyH + 8; // small breathing space
      } catch {
        measured = 0;
      }
    }

    // si la mesure échoue, garde un minimum raisonnable pour éviter un panneau écrasé
    const fallback = 320;
    const nextH = Math.min(viewportCap, Math.max(measured, fallback));

    if (cardR) {
      cardR.style.maxHeight = viewportCap + 'px';
      cardR.style.height = nextH + 'px';
    }
    return nextH;
  }

  /* =========================================================
     9) Position / Persist - Formations
     ========================================================= */
  const LS_F = 'waveAssist.layout.formations.v1';
  const loadF = () => { try { return JSON.parse(localStorage.getItem(LS_F)) || null; } catch { return null; } };
  const saveF = (obj) => { try { localStorage.setItem(LS_F, JSON.stringify(obj)); } catch {} };

  function positionFormations() {
    const vw = innerWidth, vh = innerHeight;

    if (MAXI_FORM) {
      wrapF.style.left = PAD + 'px';
      wrapF.style.top  = PAD + 'px';
      cardF.style.width  = `calc(100vw - ${PAD*2}px)`;
      cardF.style.height = `calc(100vh - ${PAD*2}px)`;
      return;
    }

    const W = 720, H = 520;
    cardF.style.width  = W + 'px';
    cardF.style.height = H + 'px';

    if (FX == null || FY == null) {
      FX = Math.max(PAD, vw - (W + PAD + 4));
      FY = vh - (H + BOTTOM_MARGIN);
    }

    const maxX = Math.max(PAD, vw - (W + PAD));
    const maxY = Math.max(PAD, vh - (H + BOTTOM_MARGIN));

    const clampedLeft = Math.min(Math.max(PAD, FX), maxX);
    const top = Math.min(Math.max(PAD, FY), maxY);

    wrapF.style.left = clampedLeft + 'px';
    wrapF.style.top  = top + 'px';
  }

  function persistFormations(){ saveF({ x:FX, y:FY, maxi:MAXI_FORM }); }
  function restoreFormations(){ const s = loadF(); if (s){ FX=s.x; FY=s.y; MAXI_FORM=!!s.maxi; } positionFormations(); }

  window.addEventListener('resize', () => { positionAssistant(); positionTemplates(); positionB2W(); positionRefund(); positionFormations(); });

  /* =========================================================
     10) Montage React - Assistant + Templates + Formations
     ========================================================= */
  async function mountAssistant() {
    const getURL = (p) =>
      (typeof chrome !== 'undefined' && chrome.runtime?.getURL)
        ? chrome.runtime.getURL(p)
        : new URL(p, import.meta.url).href;

    const flowsUrl     = getURL('flows/flows.json');
    const processesUrl = getURL('processes/index.json');
    const templatesUrl = getURL('templates/templates.json');
    const modUrl       = getURL('dist/assistant-adapter.js');

    const logoUrl = 'https://res.cloudinary.com/dc9jld4yo/image/upload/v1758959598/logo_nd0ypl.png';

    if (!('process' in window)) window.process = { env: { NODE_ENV: 'production' } };
    if (!('global'  in window)) window.global  = window;

    let loaded = false;
    try {
      await import(modUrl);
      loaded = !!(window.WaveAssist && window.WaveAssist.mount);
    } catch (e) {
      console.warn('[Assist] import() failed', e);
    }

    if (!loaded) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.type = 'module';
        s.src  = modUrl;
        s.onload  = () => resolve();
        s.onerror = () => reject(new Error('Module tag load failed'));
        (window.__WAVE_ASSIST_SHADOW__ || document.head).appendChild(s);
      });
      loaded = !!(window.WaveAssist && window.WaveAssist.mount);
    }

    if (!loaded) {
      bodyA.innerHTML = `<div style="padding:12px">Adapter non chargé.</div>`;
      return;
    }

    const mountNode = bodyA.querySelector('#assistant-root');
    window.WaveAssist.mount(mountNode, {
      open: true,
      flowsUrl,
      templatesUrl,
      processesUrl,
      __logoUrl: logoUrl,
      __headerless: true,                 // <<< évite "modal dans le modal"
      onClose: () => openAssistant(false) // <<< permet à React de fermer le panneau
    });
  }

  async function mountTemplates() {
    const getURL = (p) =>
      (typeof chrome !== 'undefined' && chrome.runtime?.getURL)
        ? chrome.runtime.getURL(p)
        : new URL(p, import.meta.url).href;

    const processesUrl = getURL('processes/index.json');
    const templatesUrl = getURL('templates/templates.json');
    const modUrl       = getURL('dist/templates-adapter.js');

    if (!('process' in window)) window.process = { env: { NODE_ENV: 'production' } };
    if (!('global'  in window)) window.global  = window;

    let loaded = false;
    try {
      await import(modUrl);
      loaded = !!(window.WaveTemplates && window.WaveTemplates.mount);
    } catch (e) {
      console.warn('[Templates] import() failed', e);
    }

    if (!loaded) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.type = 'module';
        s.src  = modUrl;
        s.onload  = () => resolve();
        s.onerror = () => reject(new Error('Module tag load failed'));
        (window.__WAVE_ASSIST_SHADOW__ || document.head).appendChild(s);
      });
      loaded = !!(window.WaveTemplates && window.WaveTemplates.mount);
    }

    if (!loaded) {
      bodyT.innerHTML = `<div style="padding:12px">Adapter Templates non chargé.</div>`;
      return;
    }

    const mountNode = bodyT.querySelector('#templates-root');
    window.WaveTemplates.mount(mountNode, {
      open: true,
      templatesUrl,
      processesUrl,
      onClose: () => openTemplates(false) // <<< fermeture panel depuis React si besoin
    });
  }

  async function mountFormations() {
    const getURL = (p) =>
      (typeof chrome !== 'undefined' && chrome.runtime?.getURL)
        ? chrome.runtime.getURL(p)
        : new URL(p, import.meta.url).href;

    const processesUrl   = getURL('processes/index.json');
    const formationsBase = getURL('formations/');
    const templatesUrl   = getURL('templates/templates.json');
    const modUrl         = getURL('dist/formations-adapter.js');

    if (!('process' in window)) window.process = { env: { NODE_ENV: 'production' } };
    if (!('global'  in window)) window.global  = window;

    let loaded = false;
    try {
      await import(modUrl);
      loaded = !!(window.WaveFormations && window.WaveFormations.mount);
    } catch (e) {
      console.warn('[Formations] import() failed', e);
    }

    if (!loaded) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.type = 'module';
        s.src  = modUrl;
        s.onload  = () => resolve();
        s.onerror = () => reject(new Error('Module tag load failed'));
        (window.__WAVE_ASSIST_SHADOW__ || document.head).appendChild(s);
      });
      loaded = !!(window.WaveFormations && window.WaveFormations.mount);
    }

    if (!loaded) {
      bodyF.innerHTML = `<div style="padding:12px">Adapter Formations non charg\u00e9.</div>`;
      return;
    }

    const mountNode = bodyF.querySelector('#formations-root');
    if (!FORM_LOADED) {
      const res = await window.WaveFormations.mount(mountNode, {
        open: OPEN_FORM,
        processesUrl,
        baseUrl: formationsBase,
        templatesUrl,
        onClose: () => openFormations(false),
      });
      FORM_ROOT = res;
      FORM_LOADED = true;
      FORM_BASE = formationsBase;
      try {
        const procRes = await fetch(processesUrl, { cache: 'no-store' });
        FORM_PROCESSES = await procRes.json();
      } catch {
        FORM_PROCESSES = null;
      }
      return;
    }

    if (FORM_ROOT && FORM_ROOT.render) {
      FORM_ROOT.render({
        open: OPEN_FORM,
        processes: FORM_PROCESSES || [],
        baseUrl: FORM_BASE || formationsBase,
        onClose: () => openFormations(false),
      });
    }
  }

  /* =========================================================
     11) Ouverture / Fermeture (exclusivité)
     ========================================================= */
  function openAssistant(v){
    const next = !!v;
    if (next && OPEN_TPL) openTemplates(false); // exclusif
    if (next && OPEN_B2W) openB2W(false);
    if (next && OPEN_REFUND) openRefund(false);
    if (next && OPEN_FORM) openFormations(false);
    OPEN_ASSIST = next;
    wrapA.style.display = OPEN_ASSIST ? 'block' : 'none';
    if (OPEN_ASSIST) { restoreAssistant(); mountAssistant(); }
  }
  function openTemplates(v){
    const next = !!v;
    if (next && OPEN_ASSIST) openAssistant(false); // exclusif
    if (next && OPEN_B2W) openB2W(false);
    if (next && OPEN_REFUND) openRefund(false);
    if (next && OPEN_FORM) openFormations(false);
    OPEN_TPL = next;
    wrapT.style.display = OPEN_TPL ? 'block' : 'none';
    if (OPEN_TPL) { restoreTemplates(); mountTemplates(); }
  }
  function openB2W(v){
    const next = !!v;
    if (next && OPEN_ASSIST) openAssistant(false);
    if (next && OPEN_TPL) openTemplates(false);
    if (next && OPEN_REFUND) openRefund(false);
    if (next && OPEN_FORM) openFormations(false);
    OPEN_B2W = next;
    wrapB.style.display = OPEN_B2W ? 'block' : 'none';
    if (OPEN_B2W) { restoreB2W(); }
  }
  function openRefund(v){
    const next = !!v;
    if (next && OPEN_ASSIST) openAssistant(false);
    if (next && OPEN_TPL) openTemplates(false);
    if (next && OPEN_B2W) openB2W(false);
    if (next && OPEN_FORM) openFormations(false);
    OPEN_REFUND = next;
    wrapR.style.display = OPEN_REFUND ? 'block' : 'none';
    if (OPEN_REFUND) { restoreRefund(); }
  }
  function openFormations(v){
    const next = !!v;
    if (next && OPEN_ASSIST) openAssistant(false);
    if (next && OPEN_TPL) openTemplates(false);
    if (next && OPEN_REFUND) openRefund(false);
    if (next && OPEN_B2W) openB2W(false);
    OPEN_FORM = next;
    wrapF.style.display = 'none'; // container caché, modale en portal
    restoreFormations();
    mountFormations();
  }

  /* =========================================================
     12) Raccourci clavier — Échap ferme le panneau ouvert
     ========================================================= */
  function onEscToClose(e) {
    const key = e.key || e.code;
    if (key !== 'Escape' && key !== 'Esc') return;

    if (OPEN_ASSIST) {
      e.preventDefault(); e.stopPropagation();
      openAssistant(false);
      return;
    }
    if (OPEN_TPL) {
      e.preventDefault(); e.stopPropagation();
      openTemplates(false);
      return;
    }
    if (OPEN_REFUND) {
      e.preventDefault(); e.stopPropagation();
      openRefund(false);
      return;
    }
    if (OPEN_B2W) {
      e.preventDefault(); e.stopPropagation();
      openB2W(false);
      return;
    }
    if (OPEN_FORM) {
      e.preventDefault(); e.stopPropagation();
      openFormations(false);
    }
  }
  // useCapture=true pour intercepter même si un composant interne stopPropagation
  window.addEventListener('keydown', onEscToClose, true);
}
