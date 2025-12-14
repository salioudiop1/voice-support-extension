// content.js
(() => {
  if (window.__WAVE_ASSIST_INJECTED__) return;
  window.__WAVE_ASSIST_INJECTED__ = true;

  const hostName = location.hostname;
  const isSupportHost = hostName === 'support.sn.wave-internal.com';
  const isFrontHost = isSupportHost;
  const isLikelyFlexHost =
    hostName === 'flex.wave.com' ||
    hostName === 'flex.sn.wave-internal.com' ||
    hostName.endsWith('.twil.io') ||
    hostName.includes('flex');
  const hasFlexShell = () => !!document.querySelector('.Twilio-RootContainer');
  const isIframe = window.top !== window;
  const shouldSkipWidget = isFrontHost && isIframe; // avoid FABs inside embedded Front within Flex

  // Helper global
  const normalizePhone = (value) => {
    if (!value) return '';
    const stripped = String(value)
      .replace(/whatsapp:/gi, '')
      .replace(/[^\d+]/g, '');
    const digits = stripped.replace(/\D/g, '');
    return digits.length >= 6 ? digits : '';
  };

  if (!shouldSkipWidget) {
    const host = document.createElement('div');
    host.id = 'wave-assist-host';
    document.documentElement.appendChild(host);

    const shadow = host.attachShadow({ mode: 'open' });

    // expose the shadow to the widget module
    window.__WAVE_ASSIST_SHADOW__ = shadow;
    host.shadowRoot.__WAVE_ASSIST_SHADOW__ = shadow;

    const s = document.createElement('script');
    s.type = 'module';
    s.src = chrome.runtime.getURL('widget.js');
    s.onload = () => s.remove();
    shadow.appendChild(s);
  }

  // Name consistency indicator inside Front (top-level and iframes)
 if (isFrontHost) {
    setupNameConsistencyIndicator();
    setupSupportMatchBadgeReceiver();
  } else if (isSupportHost) {
    setupSupportMatchBadgeReceiver();
  }

  // Flex shell init (badge only; modal logic removed)
  if (isLikelyFlexHost || hasFlexShell()) {
    setupFlexNumberMatchBadge();
    window.addEventListener('message', (evt) => {
      const data = evt?.data;
      if (!data || data.type !== 'wave-flex-account') return;
      const acc = normalizePhone(data.payload?.account || '');
      try { window.__WAVE_MATCH_CACHE__ = { ...(window.__WAVE_MATCH_CACHE__ || {}), account: acc }; } catch {}
    });
  } else {
    // Flex UI sometimes loads under other hosts; watch for Twilio shell then init once.
    const flexWatch = new MutationObserver(() => {
      if (hasFlexShell()) {
        setupFlexNumberMatchBadge();
        flexWatch.disconnect();
      }
    });
    flexWatch.observe(document.documentElement || document.body, {
      childList: true,
      subtree: true,
    });
  }

  function setupFlexNumberMatchBadge() {
    if (window.__FLEX_MATCH_BADGE_SETUP__) return;
    window.__FLEX_MATCH_BADGE_SETUP__ = true;
    const log = (...args) => { try { console.info('[Assist][match-badge]', ...args); } catch {} };
    const rememberState = (data) => {
      try {
        const prev = window.__WAVE_MATCH_CACHE__ || {};
        const next = { ...prev, ...data, ts: Date.now() };
        if (!data.account && prev.account) next.account = prev.account; // don't wipe account when only contact updates
        window.__WAVE_MATCH_CACHE__ = next;
      } catch {}
    };

    const normalizePhone = (value) => {
      if (!value) return '';
      const stripped = String(value)
        .replace(/whatsapp:/gi, '')
        .replace(/[^\d+]/g, '');
      const digits = stripped.replace(/\D/g, '');
      return digits.length >= 6 ? digits : '';
    };

    const getContactNumber = () => {
      const pickText = () => {
        const candidates = [
          '.task-canvas-header-wrapper .Twilio-TaskCanvasHeader-Name span',
          '.Twilio-TaskCanvasHeader-Name span',
          'dd[data-testid="customer-name-number"]',
          '.Twilio-TaskListBaseItem.active h1',
        ];
        for (const sel of candidates) {
          const el = document.querySelector(sel);
          if (el?.textContent) return el.textContent;
        }
        return '';
      };
      return normalizePhone(pickText());
    };

    const getActiveAccountNumber = () => {
      // Priority: mobile label in CRM panel > dropdown text > cached account > iframe src fallback
      const mobileLine = document.querySelector('#mobile_and_email');
      const fromMobile = normalizePhone(mobileLine?.textContent || '');
      if (fromMobile) return fromMobile;
      const dropdownBtn = document.querySelector('.user-info-header .dropdown-toggle.btn.btn-outline-secondary');
      const fromDropdown = normalizePhone(dropdownBtn?.textContent || dropdownBtn?.value || '');
      if (fromDropdown) return fromDropdown;
      const iframes = Array.from(
        document.querySelectorAll('.Twilio-CRMContainer iframe[src]')
      );
      if (!iframes.length) return '';
      const active =
        iframes.find((f) => !f.classList.contains('hidden') && f.offsetParent !== null) ||
        iframes[0];
      const rawSrc = active?.getAttribute('src') || active?.src || '';
      const decoded = (() => {
        try { return decodeURIComponent(rawSrc); } catch { return rawSrc; }
      })();
      const match = decoded.match(/\/mobile\/([^/?#]+)/i);
      const candidate = match ? match[1] : decoded;
      return normalizePhone(candidate);
    };

    const broadcastStateToCrm = (payload) => {
      const iframes = Array.from(
        document.querySelectorAll('.Twilio-CRMContainer iframe[src]')
      );
      iframes.forEach((frame) => {
        try {
          frame.contentWindow?.postMessage({ type: 'wave-flex-match', payload }, '*');
        } catch (e) {
          console.warn('[Assist][match-badge] postMessage failed', e);
        }
      });
    };

    const applyState = () => {
      const contact = getContactNumber();
      const account = getActiveAccountNumber();
      if (!contact && !account) {
        log('contact missing');
        return;
      }
      if (account) {
        rememberState({ contact, account });
      } else {
        rememberState({ contact });
      }
      broadcastStateToCrm({ contact });
      log('contact broadcast', contact);
    };

    let scheduled = false;
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      (window.requestAnimationFrame || window.setTimeout)(() => {
        scheduled = false;
        applyState();
      }, 50);
    };

    applyState();
    const target = document.body || document.documentElement;
    if (!target) return;
    const observer = new MutationObserver(schedule);
    observer.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'src'],
    });
    setInterval(applyState, 2000);

    window.addEventListener('message', (evt) => {
      const data = evt?.data;
      if (!data || data.type !== 'wave-flex-match-state') return;
      rememberState(data.payload || {});
    });
  }

  function setupNameConsistencyIndicator() {
    const INDICATOR_ID = 'wave-name-consistency-indicator';
    const STYLE_ID = 'wave-name-consistency-style';
    const TOOLTIP_ID = 'wave-name-consistency-tooltip';
    const TIP_BASE_CLASS = 'wave-consistency-tip';

    const injectStyles = () => {
      if (document.getElementById(STYLE_ID)) return;
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = `
        #${INDICATOR_ID}{
          display:inline-flex;
          align-items:center;
          justify-content:center;
          margin-left:8px;
          margin-bottom:6px;
          width:20px;
          height:20px;
          border-radius:50%;
          font-size:13px;
          font-weight:900;
          line-height:1;
          color:#fff;
          border:1px solid transparent;
          cursor:default;
          box-sizing:border-box;
          vertical-align:middle;
          box-shadow:0 6px 14px rgba(15,23,42,0.14);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        #${INDICATOR_ID}.pulse{
          animation: waveConsistencyPulse 1.2s ease-out infinite;
        }
        #${TOOLTIP_ID}{
          position:absolute;
          background:#0f172a;
          color:#e2e8f0;
          padding:10px 12px;
          border-radius:12px;
          font-size:12px;
          font-weight:600;
          line-height:1.35;
          box-shadow:0 16px 38px rgba(15,23,42,0.28);
          transform:translate(-50%,-110%);
          z-index:2147483646;
          max-width:260px;
          white-space:normal;
          display:none;
          text-align:center;
        }
        #${TOOLTIP_ID}::after{
          content:'';
          position:absolute;
          bottom:-6px;
          left:50%;
          width:10px;
          height:10px;
          background:#0f172a;
          transform:translateX(-50%) rotate(45deg);
          box-shadow:0 16px 38px rgba(15,23,42,0.28);
        }
        #${TOOLTIP_ID}.ok{
          background:#d1fae5;
          color:#065f46;
          box-shadow:0 16px 38px rgba(6,95,70,0.2);
        }
        #${TOOLTIP_ID}.ok::after{ background:#d1fae5; box-shadow:0 16px 38px rgba(6,95,70,0.2); }
        #${TOOLTIP_ID}.alert{
          background:#ffe4e6;
          color:#9f1239;
          box-shadow:0 16px 38px rgba(159,18,57,0.16);
        }
        #${TOOLTIP_ID}.alert::after{ background:#ffe4e6; box-shadow:0 16px 38px rgba(159,18,57,0.16); }
        #${TOOLTIP_ID} .tip-header{
          font-weight:800;
          margin-bottom:4px;
          display:block;
        }
        #${TOOLTIP_ID} .tip-body{
          font-weight:600;
        }
        @keyframes waveConsistencyPulse{
          0%{ box-shadow:0 0 0 0 rgba(234,88,12,0.45); }
          70%{ box-shadow:0 0 0 6px rgba(234,88,12,0); }
          100%{ box-shadow:0 0 0 0 rgba(234,88,12,0); }
        }
      `;
      (document.head || document.documentElement).appendChild(style);
    };

    const normalize = (str) => (str || '').trim(); // case-sensitive compare now

    const ensureBadge = (header) => {
      if (!header) return null;
      let badge = document.getElementById(INDICATOR_ID);
      if (badge && badge.parentElement !== header) {
        badge.remove();
        badge = null;
      }
      if (!badge) {
        badge = document.createElement('span');
        badge.id = INDICATOR_ID;
        header.appendChild(badge);
      }
      return badge;
    };

    const ensureTooltip = () => {
      let tip = document.getElementById(TOOLTIP_ID);
      if (!tip) {
        tip = document.createElement('div');
        tip.id = TOOLTIP_ID;
        tip.className = TIP_BASE_CLASS;
        document.body.appendChild(tip);
      }
      return tip;
    };

    const applyStatus = (badge, payload) => {
      if (!badge) return;
      const { text, bg, fg, border, pulse, title, tipTone } = payload;
      badge.textContent = text;
      badge.classList.toggle('pulse', !!pulse);
      badge.style.background = bg;
      badge.style.color = fg;
      badge.style.borderColor = border;

      const tip = ensureTooltip();
      if (title) {
        tip.innerHTML = `<span class="tip-header">GENII</span><span class="tip-body">${title}</span>`;
      } else {
        tip.innerHTML = '';
      }
      tip.className = tipTone ? `${TIP_BASE_CLASS} ${tipTone}` : TIP_BASE_CLASS;
      const showTip = () => {
        const rect = badge.getBoundingClientRect();
        tip.style.left = rect.left + rect.width / 2 + window.scrollX + 'px';
        tip.style.top = rect.top + window.scrollY - 8 + 'px';
        tip.style.display = title ? 'block' : 'none';
      };
      const hideTip = () => { tip.style.display = 'none'; };
      badge.onmouseenter = showTip;
      badge.onfocus = showTip;
      badge.onmouseleave = hideTip;
      badge.onblur = hideTip;
    };

    const updateBadge = () => {
      const header = document.querySelector('.profile-view #name_header');
      if (!header) {
        const existing = document.getElementById(INDICATOR_ID);
        if (existing) existing.remove();
        return;
      }

      const badge = ensureBadge(header);
      if (!badge) return;

      const kycEl = header.querySelector('#user_name');
      const selfSpans = header.querySelectorAll('.block.text-sm');
      const kycName = normalize(kycEl?.textContent || '');
      const selfName = selfSpans.length >= 2
        ? normalize(selfSpans[1]?.textContent || '')
        : normalize(selfSpans[0]?.textContent || '');

      const hasSelf = !!selfName;
      const hasKyc = !!kycName;

      // KYC and self given present but different (case-sensitive) => alert
      if (hasKyc && hasSelf && kycName !== selfName) {
        applyStatus(badge, {
          text: '\u26A0',
          bg: '#f97316',
          fg: '#fff',
          border: '#ea580c',
          pulse: true,
          title: 'Le self-given name ne correspond pas au KYC name. Merci de gérer cela avant de continuer, s’il te plaît. Sinon... on se connaît. 😊',
          tipTone: 'alert'
        });
        return;
      }

      // KYC and self given match exactly -> OK
      if (hasKyc && hasSelf) {
        applyStatus(badge, {
          text: '\u2713',
          bg: '#22c55e',
          fg: '#0b1f2e',
          border: '#16a34a',
          pulse: false,
          title: 'Rien à signaler. Assure-toi simplement que le nom donné par le client correspond bien à celui enregistré et qu’il n’y a pas d’erreur d’orthographe.',
          tipTone: 'ok'
        });
        return;
      }

      // No self-given name, but KYC exists -> ok
      if (hasKyc && !hasSelf) {
        applyStatus(badge, {
          text: '\u2713',
          bg: '#22c55e',
          fg: '#ffffff',
          border: '#16a34a',
          pulse: false,
          title: 'Rien à signaler. Assure-toi simplement que le nom donné par le client correspond bien à celui enregistré et qu’il n’y a pas d’erreur d’orthographe.',
          tipTone: 'ok'
        });
        return;
      }

      // No KYC name (unlikely)
      applyStatus(badge, {
        text: '?',
        bg: '#e2e8f0',
        fg: '#334155',
        border: '#cbd5e1',
        pulse: false,
        title: 'Nom KYC manquant.',
        tipTone: 'alert'
      });
    };
    let scheduled = false;
    const scheduleUpdate = () => {
      if (scheduled) return;
      scheduled = true;
      const run = () => { scheduled = false; updateBadge(); };
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(run);
      } else {
        setTimeout(run, 50);
      }
    };

    injectStyles();
    updateBadge();
    const target = document.body || document.documentElement;
    if (target) {
      const observer = new MutationObserver(scheduleUpdate);
      observer.observe(target, { childList: true, subtree: true });
    }
  }

  function setupSupportMatchBadgeReceiver() {
    if (window.__SUPPORT_MATCH_BADGE__) return;
    window.__SUPPORT_MATCH_BADGE__ = true;
    const BADGE_ID = 'wave-flex-number-match';
    const STYLE_ID = 'wave-flex-number-match-style';

    const normalizePhone = (value) => {
      if (!value) return '';
      const stripped = String(value)
        .replace(/whatsapp:/gi, '')
        .replace(/[^\d+]/g, '');
      const digits = stripped.replace(/\D/g, '');
      return digits.length >= 6 ? digits : '';
    };

    const injectStyles = () => {
      if (document.getElementById(STYLE_ID)) return;
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = `
        #${BADGE_ID}{
          display:inline-flex;
          align-items:center;
          gap:5px;
          margin-right:10px;
          padding:4px 8px;
          border-radius:999px;
          border:1.25px solid #cbd5e1;
          background:#f8fafc;
          color:#0f172a;
          font-size:11px;
          font-weight:700;
          line-height:1.1;
          box-shadow:0 4px 10px rgba(15,23,42,0.12);
          white-space:nowrap;
        }
        #${BADGE_ID}.state-match{ background:#dcfce7; color:#166534; border-color:#16a34a; }
        #${BADGE_ID}.state-nomatch{ background:#fef2f2; color:#991b1b; border-color:#fca5a5; }
        #${BADGE_ID}.state-unknown{ background:#e2e8f0; color:#334155; border-color:#cbd5e1; }
        #${BADGE_ID} .dot{
          width:7px;
          height:7px;
          border-radius:999px;
          display:inline-block;
          background:currentColor;
          opacity:0.85;
        }
      `;
      (document.head || document.documentElement).appendChild(style);
    };

    const pickHeaderSlot = () => {
      const wrapper = document.querySelector('.user-info-header .flex.justify-center.relative');
      if (wrapper) {
        const style = window.getComputedStyle(wrapper);
        if (style.position === 'static') wrapper.style.position = 'relative';
        return wrapper;
      }
      const nameHeader = document.querySelector('#name_header');
      if (nameHeader?.parentElement) {
        const parent = nameHeader.parentElement;
        const style = window.getComputedStyle(parent);
        if (style.position === 'static') parent.style.position = 'relative';
        return parent;
      }
      return null;
    };

    const getActiveAccountNumber = () => {
      const mobileLine = document.querySelector('#mobile_and_email');
      const fromMobile = normalizePhone(mobileLine?.textContent || '');
      if (fromMobile) return fromMobile;
      const dropdownBtn = document.querySelector('.user-info-header .dropdown-toggle.btn.btn-outline-secondary');
      const fromDropdown = normalizePhone(dropdownBtn?.textContent || dropdownBtn?.value || '');
      if (fromDropdown) return fromDropdown;
      const cacheAccount = normalizePhone(window.__WAVE_MATCH_CACHE__?.account || '');
      return cacheAccount;
    };

    const renderState = (payload) => {
      const slot = pickHeaderSlot();
      if (!slot) return;
      const contact = normalizePhone(payload?.contact || window.__WAVE_MATCH_CACHE__?.contact || '');
      const account = normalizePhone(getActiveAccountNumber());
      let state = 'unknown';
      let label = '';
      if (contact && account) {
        state = contact === account ? 'match' : 'nomatch';
        label = state === 'match' ? 'Match' : 'No match';
      }
      try {
        window.parent?.postMessage?.({ type: 'wave-flex-match-state', payload: { ...payload, contact, account, state, label } }, '*');
      } catch {}
      try { window.__WAVE_MATCH_CACHE__ = { contact, account, ts: Date.now() }; } catch {}
      let badge = document.getElementById(BADGE_ID);
      if (badge && badge.parentElement !== slot) {
        badge.remove();
        badge = null;
      }
      if (!badge) {
        badge = document.createElement('span');
        badge.id = BADGE_ID;
        badge.setAttribute('role', 'status');
        badge.style.position = 'absolute';
        badge.style.left = '10px';
        badge.style.top = '16px';
        badge.style.marginRight = '0';
        badge.style.display = 'inline-flex';
        slot.appendChild(badge);
      }
      if (!label) {
        badge.style.display = 'none';
        return;
      }
      badge.style.display = 'inline-flex';
      badge.className = `state-${state}`;
      badge.textContent = '';
      const dot = document.createElement('span');
      dot.className = 'dot';
      badge.appendChild(dot);
      const text = document.createElement('span');
      text.textContent = label;
      badge.appendChild(text);
      const details = [
        `Contact: ${contact || 'N/A'}`,
        `Compte: ${account || 'N/A'}`,
      ];
      badge.title = details.join('\n');
      try {
        window.parent?.postMessage?.({ type: 'wave-flex-account', payload: { account } }, '*');
      } catch {}
    };

    injectStyles();
    window.addEventListener('message', (evt) => {
      const data = evt?.data;
      if (!data || data.type !== 'wave-flex-match') return;
      renderState(data.payload);
    });
  }
})();
