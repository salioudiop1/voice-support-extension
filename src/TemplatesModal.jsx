import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import EmojiPicker from 'emoji-picker-react';

/* ===== Utils ===== */
const strip = (s='') =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const slugify = (s='') =>
  strip(s)
    .replace(/\s+/g,'-')
    .replace(/[^a-z0-9\-]/g,'')
    .replace(/-+/g,'-') || 'custom';
const dedupeCategories = (arr=[]) => {
  const seen = new Set();
  const out = [];
  (arr || []).forEach(c => {
    const slug = c?.slug || slugify(c?.title || 'custom');
    if (seen.has(slug)) return;
    seen.add(slug);
    out.push({ ...c, slug });
  });
  return out;
};

/* Icones SVG simples */
const Icon = {
  search: (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2"/>
      <path d="M20 20l-3.5-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  copy: (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="9" y="9" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2"/>
      <rect x="5" y="5" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.6"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  insert: (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 5v11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M7 11l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="4" y="4" width="4" height="4" rx="1" fill="none" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 20h4l10.5-10.5a1.5 1.5 0 0 0-4-4L4 16v4Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="m14.5 5.5 4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  reset: (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M3 5v4h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  close: (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
};

/* Clipboard */
async function copyToClipboard(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch { return false; }
  }
}

/* Helpers stockage */
const CUSTOM_KEY = 'TemplatesPanel.custom.v1';
const safeRead = (k, fallback) => {
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
};
const safeWrite = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
};

const getBaseId = (item) => item?.id || item?.label || 'tpl';
const getDefaultLang = (langs=[]) => langs.includes('fr') ? 'fr' : (langs[0] || 'fr');
const getDefaultValue = (item, lang) => item?.langs?.[lang] || '';
const ACTIVE_KEY = 'TemplatesPanel.activeSlug.v1';
const ADDED_KEY = 'TemplatesPanel.added.v1';
const CAT_KEY = 'TemplatesPanel.addedCategories.v1';

/* ===== Helpers DOM / React pour l’injection Flex ===== */

const getNodeWindow = (node) =>
  (node && node.ownerDocument && node.ownerDocument.defaultView) || window;

const isElementVisible = (el) => {
  if (!el) return false;
  const win = getNodeWindow(el);
  const style = win.getComputedStyle ? win.getComputedStyle(el) : null;
  if (style) {
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
};

/**
 * Cherche le champ réellement éditable de Flex :
 *  - contenteditable / div[role="textbox"] / éditeur
 *  - sinon textarea[data-testid="message-input"]
 */
const findFlexEditable = () => {
  const root = document.querySelector('.Twilio-MessageInputV2');
  if (!root) {
    console.log('[inject] aucun .Twilio-MessageInputV2 trouvé');
    return null;
  }

  const selectorList = [
    '[contenteditable="true"]',
    'div[role="textbox"][aria-label="Type Message"]',
    '[data-testid="message-input-editor"]',
  ];

  for (const sel of selectorList) {
    const candidates = Array.from(root.querySelectorAll(sel));
    const visible = candidates.find(isElementVisible);
    if (visible) {
      console.log('[inject] editable trouvé via', sel, visible);
      return visible;
    }
  }

  const taSel =
    '.Twilio-MessageInputArea-TextArea textarea[data-testid="message-input"][aria-disabled="false"], textarea[aria-label="Type Message"][data-testid="message-input"]';
  const taCandidates = Array.from(root.querySelectorAll(taSel));
  const visibleTA = taCandidates.find(isElementVisible);
  if (visibleTA) {
    console.log('[inject] textarea fallback trouvé', visibleTA);
    return visibleTA;
  }

  console.log('[inject] aucun champ éditable visible trouvé');
  return taCandidates[0] || null;
};

/**
 * Injection "React-friendly" dans :
 *  - contenteditable / role="textbox"
 *  - textarea / input
 */
const injectTextIntoEditable = (target, nextValue) => {
  if (!target) return false;
  const win = getNodeWindow(target);
  const safe = String(nextValue ?? '');

  // contenteditable / éditeur
  if (target.isContentEditable || target.getAttribute('role') === 'textbox') {
    const prev = target.textContent;
    target.textContent = safe;

    const tracker = target._valueTracker;
    if (tracker) {
      try { tracker.setValue(prev); } catch {}
    }

    const common = { bubbles: true, cancelable: true, composed: true };
    const InputEvt = win.InputEvent || win.Event;
    target.dispatchEvent(
      new InputEvt('input', { ...common, data: safe, inputType: 'insertText' })
    );
    target.dispatchEvent(new win.Event('change', common));
    target.dispatchEvent(new win.Event('keyup', common));

    return target.textContent === safe;
  }

  // textarea / input contrôlé
  const isTextarea = target.nodeName === 'TEXTAREA';
  const proto = isTextarea
    ? win.HTMLTextAreaElement.prototype
    : win.HTMLInputElement.prototype;

  const desc = Object.getOwnPropertyDescriptor(proto, 'value');
  const setter = desc && desc.set;
  const prev = target.value;

  if (setter) {
    setter.call(target, safe);
  } else {
    target.value = safe;
  }

  const tracker = target._valueTracker;
  if (tracker) {
    try { tracker.setValue(prev); } catch {}
  }

  const evt = new win.Event('input', { bubbles: true, cancelable: true });
  target.dispatchEvent(evt);
  target.dispatchEvent(new win.Event('keyup', { bubbles: true, cancelable: true }));

  return target.value === safe;
};

/**
 * Fonction appelée par "Insérer"
 */
function injectIntoFlexMessage(text) {
  const target = findFlexEditable();
  if (!target) {
    console.log('[inject] aucun champ Flex trouvé');
    return false;
  }

  const win = getNodeWindow(target);
  const safe = String(text ?? '');

  console.log('[inject] cible détectée', {
    tagName: target.tagName,
    role: target.getAttribute?.('role'),
    isContentEditable: target.isContentEditable,
    dataTestId: target.getAttribute?.('data-testid'),
    ariaLabel: target.getAttribute?.('aria-label'),
    placeholder: target.getAttribute?.('placeholder'),
    valueProp: target.value,
    textContent: target.textContent,
  });

  const okOnce = injectTextIntoEditable(target, safe);

  console.log('[inject] après injection immédiate', {
    tagName: target.tagName,
    role: target.getAttribute?.('role'),
    isContentEditable: target.isContentEditable,
    valueProp: target.value,
    textContent: target.textContent,
  });

  // Renfort multi-pass (re-render éventuel de Flex)
  const apply = () => {
    injectTextIntoEditable(target, safe);
  };
  win.requestAnimationFrame?.(apply);
  win.setTimeout?.(apply, 40);
  win.setTimeout?.(apply, 120);

  try {
    target.focus();
    if (!target.isContentEditable && typeof target.setSelectionRange === 'function') {
      target.setSelectionRange(safe.length, safe.length);
    }
  } catch {}

  win.setTimeout?.(() => {
    const sendBtn = document.querySelector(
      '.Twilio-MessageInputV2 button[data-testid="send-message"]'
    );
    console.log('[inject] après 100ms', {
      tagName: target.tagName,
      role: target.getAttribute?.('role'),
      isContentEditable: target.isContentEditable,
      valueProp: target.value,
      textContent: target.textContent,
      sendDisabled: sendBtn?.getAttribute('aria-disabled'),
    });
  }, 100);

  const finalValue =
    target.isContentEditable || target.getAttribute('role') === 'textbox'
      ? target.textContent
      : target.value;

  return okOnce && finalValue === safe;
}

/* ===== Styles modals ===== */

const editStyles = {
  overlay: {
    position:'fixed', inset:0, background:'rgba(15,23,42,.55)',
    display:'flex', alignItems:'center', justifyContent:'center',
    zIndex:9999990000, padding:'16px',
  },
  modal: {
    width:'min(700px, 96vw)', background:'#fff', borderRadius:'18px',
    boxShadow:'0 18px 60px rgba(15,23,42,.25)',
    display:'flex', flexDirection:'column', maxHeight:'90vh', overflow:'visible',
    position:'relative', zIndex:9999990001,
  },
  head: {
    display:'flex', alignItems:'flex-start', justifyContent:'space-between',
    gap:'12px', padding:'16px 18px', borderBottom:'1px solid #eef1f6',
  },
  titleText: { fontWeight:700, fontSize:'16px', color:'#0f172a' },
  langRow: { display:'flex', gap:'8px', marginTop:'10px', flexWrap:'wrap' },
  langBtn: {
    border:'1px solid #d9e3ef',
    background:'#f6f8fb',
    color:'#0f172a',
    borderRadius:'999px',
    padding:'8px 12px',
    fontWeight:700,
    fontSize:'13px',
    cursor:'pointer',
    boxShadow:'0 1px 2px rgba(15,23,42,.06)',
    transition:'background .15s, color .15s, border-color .15s, box-shadow .15s',
  },
  langBtnActive: {
    background:'#1a73e8',
    color:'#fff',
    border:'1px solid #1a73e8',
    boxShadow:'0 10px 24px rgba(26,115,232,.25)',
  },
  closeBtn: {
    border:'none', background:'#f4f6fb', width:'32px', height:'32px',
    borderRadius:'10px', display:'inline-flex', alignItems:'center',
    justifyContent:'center', color:'#0f172a', cursor:'pointer',
  },
  body: { padding:'16px 18px', display:'flex', flexDirection:'column', gap:'12px' },
  textarea: {
    width:'100%', minHeight:'220px', border:'1px solid #e6ebf5',
    borderRadius:'12px', padding:'12px 14px',
    font:'14px/1.55 "Inter","Segoe UI",system-ui,sans-serif',
    color:'#0f172a', background:'#fafbff', resize:'vertical',
  },
  hintRow: {
    display:'flex', alignItems:'center', justifyContent:'space-between',
    gap:'10px', flexWrap:'wrap', fontSize:'13px', color:'#475569',
  },
  resetBtn: {
    border:'none', background:'#f8fafc', color:'#0f172a',
    padding:'8px 10px', borderRadius:'10px', cursor:'pointer',
    display:'inline-flex', alignItems:'center', gap:'8px',
  },
  info: { color:'#6b7280', fontSize:'12.5px' },
  foot: {
    display:'flex', justifyContent:'flex-end', alignItems:'center',
    gap:'10px', padding:'12px 18px 16px', borderTop:'1px solid #eef1f6',
  },
  primary: {
    background:'#1a73e8', color:'#fff', border:'1px solid #1a73e8',
    borderRadius:'10px', padding:'10px 14px', fontWeight:700, cursor:'pointer',
  },
  secondary: {
    background:'#fff', color:'#0f172a', border:'1px solid #e6ebf5',
    borderRadius:'10px', padding:'10px 14px', fontWeight:600, cursor:'pointer',
  },
};

const emojiPopoverStyles = {
  position:'absolute',
  top:40,
  right:'100%',
  marginRight:8,
  zIndex:4000,
  boxShadow:'0 12px 32px rgba(15,23,42,.18)',
  borderRadius:12,
  overflow:'hidden',
};

const addBtnInline = {
  border:'1px solid #dbe6ff',
  background:'#f4f7ff',
  color:'#0f172a',
  borderRadius:'10px',
  padding:'8px 10px',
  fontWeight:600,
  cursor:'pointer',
  boxShadow:'0 4px 14px rgba(47,107,255,.14)',
  display:'inline-flex',
  alignItems:'center',
  gap:'8px',
};

const inputInline = {
  width:'100%',
  border:'1px solid #e6ebf5',
  borderRadius:'10px',
  padding:'10px 12px',
  fontSize:'14px',
  background:'#fff',
};

const labelInline = { fontWeight:600, fontSize:'13px', color:'#0f172a', marginTop:'6px' };

const pickInitialSlug = (processes, templatesBySlug, addedTemplates) => {
  const procs = Array.isArray(processes) ? processes : [];
  const procBasics = procs.map(p => ({ slug: p.slug, title: p.title }));

  const addedSlugs = Object.keys(addedTemplates || {});
  const templateSlugs = Array.from(new Set([
    ...Object.keys(templatesBySlug || {}),
    ...addedSlugs,
  ]));
  const knownProcSlugs = new Set(procBasics.map(p => p.slug));

  const standards = templateSlugs.filter(slug => !knownProcSlugs.has(slug));

  const countFor = (slug) =>
    Array.isArray(templatesBySlug?.[slug]) ? templatesBySlug[slug].length : 0;

  const stdList = standards.map(slug => ({ slug, count: countFor(slug) }));
  const procList = procBasics.map(p => ({ slug: p.slug, count: countFor(p.slug) }));

  const firstWithItems =
    (stdList.find(x => x.count > 0) || procList.find(x => x.count > 0)) ||
    (stdList[0] || procList[0]);

  return firstWithItems?.slug || '';
};

/* ===== Modal d’édition ===== */

function EditTemplateModal({
  open,
  item,
  lang,
  value,
  onChange,
  onLangChange,
  onResetDefault,
  onSave,
  onClose,
}) {
  if (!open || !item) return null;
  const langs = Object.keys(item?.langs || {});
  const title = item?.label || item?.id || 'Template';
  const taRef = useRef(null);
  const caretRef = useRef({ start: null, end: null });
  const [showEmoji, setShowEmoji] = useState(false);
  const emojiRef = useRef(null);

  const rememberCaret = (e) => {
    const el = e?.target;
    if (!el) return;
    caretRef.current = { start: el.selectionStart, end: el.selectionEnd };
  };

  const insertEmoji = (emo) => {
    const el = taRef.current;
    const start = caretRef.current.start ?? value.length;
    const end = caretRef.current.end ?? start;
    const next = `${value.slice(0, start)}${emo}${value.slice(end)}`;
    onChange(next);
    setShowEmoji(false);
    if (el) {
      const pos = start + emo.length;
      requestAnimationFrame(() => {
        try { el.focus(); el.setSelectionRange(pos, pos); } catch {}
      });
    }
  };

  useEffect(() => {
    if (!showEmoji) return;
    const onClick = (e) => {
      if (!emojiRef.current) return;
      if (!emojiRef.current.contains(e.target)) setShowEmoji(false);
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [showEmoji]);

  return createPortal(
    <div className="tpl-edit-overlay" style={editStyles.overlay} role="dialog" aria-modal="true">
      <div className="tpl-edit-modal" style={editStyles.modal}>
        <div className="tpl-edit-head" style={editStyles.head}>
          <div className="tpl-edit-title">
            <div className="tpl-edit-title-text" style={editStyles.titleText}>{title}</div>
            <div className="tpl-edit-lang-pills" style={editStyles.langRow} aria-label="Langues">
              {langs.map(k => (
                <button
                  key={k}
                  className={`tpl-lang-pill ${k === lang ? 'active' : ''}`}
                  style={{
                    ...editStyles.langBtn,
                    ...(k === lang ? editStyles.langBtnActive : {}),
                  }}
                  onClick={() => onLangChange(k)}
                  type="button"
                >
                  {k.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <button
            className="tpl-edit-close"
            style={editStyles.closeBtn}
            onClick={onClose}
            aria-label="Fermer"
            type="button"
          >
            {Icon.close}
          </button>
        </div>

        <div className="tpl-edit-body" style={editStyles.body}>
          <textarea
            className="tpl-edit-textarea"
            style={editStyles.textarea}
            value={value}
            onChange={(e)=>onChange(e.target.value)}
            spellCheck="true"
            ref={taRef}
            onSelect={rememberCaret}
            onClick={rememberCaret}
            onKeyUp={rememberCaret}
          />
          <div className="tpl-edit-hint" style={editStyles.hintRow}>
            <div className="tpl-emoji-area">
              <button
                type="button"
                className="tpl-emoji-btn"
                aria-label="Insérer un emoji"
                onClick={()=>setShowEmoji(v=>!v)}
              >
                🙂
              </button>
              {showEmoji && (
                <div className="tpl-emoji-pop" ref={emojiRef} style={emojiPopoverStyles}>
                  <EmojiPicker
                    onEmojiClick={(data)=>insertEmoji(data.emoji)}
                    lazyLoadEmojis
                    previewConfig={{showPreview:false}}
                    searchDisabled
                    width={320}
                    height={340}
                  />
                </div>
              )}
            </div>
            <button
              className="tpl-edit-reset"
              style={editStyles.resetBtn}
              type="button"
              onClick={onResetDefault}
            >
              {Icon.reset} <span>Revenir au template par defaut</span>
            </button>
            <div className="tpl-edit-info" style={editStyles.info}>
              Ton texte sera utilise pour ce template dans cette langue.
            </div>
          </div>
        </div>

        <div className="tpl-edit-foot" style={editStyles.foot}>
          <button
            className="tpl-edit-secondary"
            style={editStyles.secondary}
            onClick={onClose}
            type="button"
          >
            Annuler
          </button>
          <button
            className="tpl-edit-primary"
            style={editStyles.primary}
            onClick={onSave}
            type="button"
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>,
    document.body || document.getElementById('root') || document.createElement('div')
  );
}

/* ===== Modal de création ===== */

function CreateTemplateModal({
  open,
  initialSlug,
  onClose,
  onCreate,
  allCategoryOptions = [],
}) {
  const [slugInput, setSlugInput] = useState(initialSlug || '');
  const [title, setTitle] = useState('');
  const [lang, setLang] = useState('fr');
  const [values, setValues] = useState({ fr:'', en:'', wo:'' });
  const taRef = useRef(null);
  const caretRef = useRef({ start:null, end:null });
  const [showEmoji, setShowEmoji] = useState(false);
  const emojiRef = useRef(null);
  const langs = ['fr','wo','en'];

  useEffect(() => {
    if (open) {
      setSlugInput(initialSlug || '');
      setTitle('');
      setLang('fr');
      setValues({ fr:'', en:'', wo:'' });
      setShowEmoji(false);
    }
  }, [open, initialSlug]);

  useEffect(() => {
    if (!showEmoji) return;
    const onClick = (e) => {
      if (!emojiRef.current) return;
      if (!emojiRef.current.contains(e.target)) setShowEmoji(false);
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [showEmoji]);

  const rememberCaret = (e) => {
    const el = e?.target;
    if (!el) return;
    caretRef.current = { start: el.selectionStart, end: el.selectionEnd };
  };

  const insertEmoji = (emo) => {
    const el = taRef.current;
    const start = caretRef.current.start ?? (values[lang] || '').length;
    const end = caretRef.current.end ?? start;
    const text = values[lang] || '';
    const next = `${text.slice(0, start)}${emo}${text.slice(end)}`;
    setValues(v => ({ ...v, [lang]: next }));
    setShowEmoji(false);
    if (el) {
      const pos = start + emo.length;
      requestAnimationFrame(() => {
        try { el.focus(); el.setSelectionRange(pos, pos); } catch {}
      });
    }
  };

  const handleSave = () => {
    const catSlug = (slugInput || 'custom').toLowerCase().trim().replace(/\s+/g,'-');
    const trimmedTitle = title.trim() || 'Template perso';
    onCreate?.({
      slug: catSlug,
      template: {
        id: `custom-${Date.now()}`,
        label: trimmedTitle,
        langs: { ...values },
      },
    });
    onClose?.();
  };

  if (!open) return null;

  return createPortal(
    <div className="tpl-edit-overlay" style={editStyles.overlay} role="dialog" aria-modal="true">
      <div className="tpl-edit-modal" style={editStyles.modal}>
        <div className="tpl-edit-head" style={editStyles.head}>
          <div>
            <div className="tpl-edit-title-text" style={editStyles.titleText}>Créer un template</div>
            <div className="tpl-edit-info" style={{...editStyles.info, marginTop:6}}>
              Ajoute un template personnel visible uniquement par toi.
            </div>
          </div>
          <button
            className="tpl-edit-close"
            style={editStyles.closeBtn}
            onClick={onClose}
            aria-label="Fermer"
            type="button"
          >
            {Icon.close}
          </button>
        </div>

        <div className="tpl-edit-body" style={editStyles.body}>
          <label className="tpl-input-label" style={labelInline}>Catégorie</label>
          <select
            className="tpl-input"
            style={inputInline}
            value={slugInput}
            onChange={(e)=>setSlugInput(e.target.value)}
            autoFocus
          >
            {allCategoryOptions.map(opt => (
              <option key={opt.value || 'default'} value={opt.value}>{opt.label}</option>
            ))}
            {!allCategoryOptions.find(o => o.value === slugInput) && slugInput && (
              <option value={slugInput}>{slugInput}</option>
            )}
          </select>

          <label className="tpl-input-label" style={{ ...labelInline, marginTop:8 }}>Titre</label>
          <input
            className="tpl-input"
            style={inputInline}
            value={title}
            onChange={(e)=>setTitle(e.target.value)}
            placeholder="Ex: Réponse personnalisée"
          />

          <div className="tpl-edit-lang-pills" style={{...editStyles.langRow, marginTop:4}}>
            {langs.map(k => (
              <button
                key={k}
                className={`tpl-lang-pill ${k === lang ? 'active' : ''}`}
                style={{...editStyles.langBtn, ...(k===lang ? editStyles.langBtnActive : {})}}
                onClick={()=>setLang(k)}
                type="button"
              >
                {k.toUpperCase()}
              </button>
            ))}
          </div>

          <textarea
            className="tpl-edit-textarea"
            style={{...editStyles.textarea, minHeight:160}}
            value={values[lang] || ''}
            onChange={(e)=>setValues(v => ({ ...v, [lang]: e.target.value }))}
            spellCheck="true"
            ref={taRef}
            onSelect={rememberCaret}
            onClick={rememberCaret}
            onKeyUp={rememberCaret}
            placeholder={`Message ${lang.toUpperCase()} (optionnel)`}
          />

          <div
            className="tpl-edit-hint"
            style={{...editStyles.hintRow, justifyContent:'flex-start', gap:'12px'}}
          >
            <div className="tpl-emoji-area">
              <button
                type="button"
                className="tpl-emoji-btn"
                aria-label="Insérer un emoji"
                onClick={()=>setShowEmoji(v=>!v)}
              >
                🙂
              </button>
              {showEmoji && (
                <div className="tpl-emoji-pop" ref={emojiRef} style={emojiPopoverStyles}>
                  <EmojiPicker
                    onEmojiClick={(data)=>insertEmoji(data.emoji)}
                    lazyLoadEmojis
                    previewConfig={{showPreview:false}}
                    searchDisabled
                    width={320}
                    height={340}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="tpl-edit-foot" style={editStyles.foot}>
          <button
            className="tpl-edit-secondary"
            style={editStyles.secondary}
            onClick={onClose}
            type="button"
          >
            Annuler
          </button>
          <button
            className="tpl-edit-primary"
            style={editStyles.primary}
            onClick={handleSave}
            type="button"
          >
            Ajouter
          </button>
        </div>
      </div>
    </div>,
    document.body || document.getElementById('root') || document.createElement('div')
  );
}

/* ===== Modal ajout catégorie ===== */

function AddCategoryModal({ open, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('standard');

  useEffect(() => {
    if (open) {
      setTitle('');
      setType('standard');
    }
  }, [open]);

  if (!open) return null;
  const slug = slugify(title || 'custom');

  const handleSave = () => {
    onSave?.({ title: title.trim() || 'Categorie', slug, type });
    onClose?.();
  };

  return createPortal(
    <div className="tpl-edit-overlay" style={editStyles.overlay} role="dialog" aria-modal="true">
      <div className="tpl-edit-modal" style={editStyles.modal}>
        <div className="tpl-edit-head" style={editStyles.head}>
          <div>
            <div className="tpl-edit-title-text" style={editStyles.titleText}>
              Ajouter une catégorie
            </div>
            <div className="tpl-edit-info" style={{...editStyles.info, marginTop:6}}>
              Crée une nouvelle catégorie vide pour y ajouter des templates.
            </div>
          </div>
          <button
            className="tpl-edit-close"
            style={editStyles.closeBtn}
            onClick={onClose}
            aria-label="Fermer"
            type="button"
          >
            {Icon.close}
          </button>
        </div>

        <div className="tpl-edit-body" style={editStyles.body}>
          <label className="tpl-input-label" style={labelInline}>Titre</label>
          <input
            className="tpl-input"
            style={inputInline}
            value={title}
            onChange={(e)=>setTitle(e.target.value)}
            placeholder="Ex: Vérifications KYC"
            autoFocus
          />
          <label className="tpl-input-label" style={{ ...labelInline, marginTop:10 }}>Type</label>
          <select
            className="tpl-input"
            style={inputInline}
            value={type}
            onChange={(e)=>setType(e.target.value)}
          >
            <option value="standard">Standards</option>
            <option value="process">Process</option>
          </select>
          <div style={{ fontSize:12.5, color:'#6b7280', marginTop:6 }}>
            Slug généré : <code>{slug}</code>
          </div>
        </div>

        <div className="tpl-edit-foot" style={editStyles.foot}>
          <button
            className="tpl-edit-secondary"
            style={editStyles.secondary}
            onClick={onClose}
            type="button"
          >
            Annuler
          </button>
          <button
            className="tpl-edit-primary"
            style={editStyles.primary}
            onClick={handleSave}
            type="button"
          >
            Ajouter
          </button>
        </div>
      </div>
    </div>,
    document.body || document.getElementById('root') || document.createElement('div')
  );
}

/* ===== Carte template ===== */

function TemplateCard({ item, customMap, onEdit, onSelect }) {
  const langs = Object.keys(item?.langs || {});
  const defaultLang = getDefaultLang(langs);
  const [lang, setLang] = useState(defaultLang);
  const taRef = useRef(null);
  const baseId = getBaseId(item);
  const key = `${baseId}:${lang}`;
  const value = (customMap && typeof customMap[key] === 'string')
    ? customMap[key]
    : getDefaultValue(item, lang);

  useEffect(() => {
    setLang(getDefaultLang(langs));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    const minH = 80;
    const maxH = 200;
    el.style.height = 'auto';
    el.style.minHeight = `${minH}px`;
    el.style.maxHeight = `${maxH}px`;
    const next = Math.min(Math.max(el.scrollHeight, minH), maxH);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > maxH ? 'auto' : 'hidden';
  }, [value, lang]);

  const onSelectTemplate = () => onSelect?.(value || '');

  return (
    <div className="tpl-card">
      <div className="tpl-card-head">
        <h4
          className="tpl-card-title"
          title={item?.label || item?.id || 'Template'}
          aria-label={item?.label || item?.id || 'Template'}
        >
          {item?.label || item?.id || 'Template'}
        </h4>

        <div className="tpl-lang-pills" aria-label="Langues">
          {langs.map(k => (
            <button
              key={k}
              className={`tpl-lang-pill ${k === lang ? 'active' : ''}`}
              onClick={() => setLang(k)}
              title={k.toUpperCase()}
              type="button"
            >
              {k.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="tpl-card-body">
        <div className="tpl-editor">
          <textarea
            className="tpl-editor-textarea"
            value={value}
            readOnly
            spellCheck="true"
            ref={taRef}
          />
        </div>
      </div>

      <div className="tpl-card-foot">
        <button
          className="tpl-reset-btn tpl-edit-btn"
          onClick={() => onEdit(item, lang)}
          title="Editer"
          aria-label="Editer"
          type="button"
        >
          {Icon.edit}
        </button>

        <button
          className="btn-insert"
          onClick={onSelectTemplate}
          title="Insérer dans le message"
          aria-label="Insérer dans le message"
          type="button"
        >
          {Icon.insert}
        </button>
      </div>
    </div>
  );
}

/* ===== Modal principal ===== */

export default function TemplatesByProcessModal({
  open,
  onClose,
  templatesBySlug,
  processes,
  embedded = true,
}) {
  const [activeSlug, setActiveSlug] = useState(() => {
    const storedAdded = safeRead(ADDED_KEY, {});
    return safeRead(
      ACTIVE_KEY,
      pickInitialSlug(processes, templatesBySlug, storedAdded)
    );
  });
  const [qCat, setQCat] = useState('');
  const [customMap, setCustomMap] = useState(() => safeRead(CUSTOM_KEY, {}));
  const [editState, setEditState] = useState({
    open: false,
    item: null,
    lang: '',
    value: '',
  });
  const [addedTemplates, setAddedTemplates] = useState(() => safeRead(ADDED_KEY, {}));
  const [addedCategories, setAddedCategories] = useState(() =>
    dedupeCategories(safeRead(CAT_KEY, []))
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [addCatOpen, setAddCatOpen] = useState(false);
  const gridRef = useRef(null);

  const humanize = (slug='') =>
    slug.replace(/[-_]+/g,' ').replace(/\b\w/g, s => s.toUpperCase());

  useEffect(() => {
    safeWrite(CUSTOM_KEY, customMap);
  }, [customMap]);

  useEffect(() => {
    safeWrite(ADDED_KEY, addedTemplates);
  }, [addedTemplates]);

  useEffect(() => {
    const deduped = dedupeCategories(addedCategories);
    setAddedCategories(deduped);
    safeWrite(CAT_KEY, deduped);
  }, [addedCategories]);

  const { stdList, procList, allList } = useMemo(() => {
    const procs = Array.isArray(processes) ? processes : [];
    const procBasics = procs.map(p => ({ slug: p.slug, title: p.title }));

    const addedSlugs = Object.keys(addedTemplates || {});
    const templateSlugs = Array.from(new Set([
      ...Object.keys(templatesBySlug || {}),
      ...addedSlugs,
    ]));
    const knownProcSlugs = new Set(procBasics.map(p => p.slug));

    const addedStdCats = (addedCategories || [])
      .filter(c => c.type === 'standard')
      .map(c => ({ slug: c.slug, title: c.title }));
    const addedProcCats = (addedCategories || [])
      .filter(c => c.type === 'process')
      .map(c => ({ slug: c.slug, title: c.title }));

    const mergeUnique = (arr=[]) => {
      const seen = new Set();
      const out = [];
      arr.forEach(x => {
        const s = x?.slug;
        if (!s || seen.has(s)) return;
        seen.add(s);
        out.push(x);
      });
      return out;
    };

    const standards = mergeUnique([
      ...templateSlugs
        .filter(slug => !knownProcSlugs.has(slug))
        .map(slug => ({ slug, title: humanize(slug) })),
      ...addedStdCats,
    ]);

    const countFor = (slug) =>
      (Array.isArray(templatesBySlug?.[slug]) ? templatesBySlug[slug].length : 0) +
      (Array.isArray(addedTemplates?.[slug]) ? addedTemplates[slug].length : 0);

    const addCount = (arr) =>
      arr
        .map(x => ({ ...x, count: countFor(x.slug) }))
        .sort((a,b) => a.title.localeCompare(b.title));

    const stdList_  = addCount(standards);
    const procList_ = addCount(mergeUnique([...procBasics, ...addedProcCats]));
    const allList_  = [...stdList_, ...procList_];

    return { stdList: stdList_, procList: procList_, allList: allList_ };
  }, [processes, templatesBySlug, addedTemplates, addedCategories]);

  const filteredStd = useMemo(() => {
    const needle = strip(qCat);
    if (!needle) return stdList;
    return stdList.filter(c => strip(c.title).includes(needle));
  }, [stdList, qCat]);

  const filteredProc = useMemo(() => {
    const needle = strip(qCat);
    if (!needle) return procList;
    return procList.filter(c => strip(c.title).includes(needle));
  }, [procList, qCat]);

  const active = allList.find(x => x.slug === activeSlug) || null;
  const baseList = Array.isArray(templatesBySlug?.[activeSlug])
    ? templatesBySlug[activeSlug]
    : [];
  const addedList = addedTemplates?.[activeSlug] || [];
  const activeList = [...baseList, ...addedList];
  const allCategoryOptions = allList.map(x => ({ value: x.slug, label: x.title }));
  const isSlugPresent = !!allList.find(x => x.slug === activeSlug);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);

    if ((!activeSlug || !isSlugPresent) && allList.length) {
      const firstWithItems =
        (stdList.find(x => x.count > 0) || procList.find(x => x.count > 0)) ||
        (stdList[0] || procList[0]);
      if (firstWithItems) setActiveSlug(firstWithItems.slug);
    }
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, activeSlug, allList, stdList, procList, isSlugPresent]);

  useEffect(() => {
    if (activeSlug) safeWrite(ACTIVE_KEY, activeSlug);
  }, [activeSlug]);

  const openEditor = (item, lang) => {
    if (!item) return;
    const langs = Object.keys(item?.langs || {});
    const chosenLang = langs.includes(lang) ? lang : getDefaultLang(langs);
    const baseId = getBaseId(item);
    const key = `${baseId}:${chosenLang}`;
    const baseValue = (customMap && typeof customMap[key] === 'string')
      ? customMap[key]
      : getDefaultValue(item, chosenLang);

    setEditState({
      open: true,
      item,
      lang: chosenLang,
      value: baseValue,
    });
  };

  const closeEditor = () => setEditState({ open:false, item:null, lang:'', value:'' });

  const handleLangChange = (nextLang) => {
    if (!editState.item) return;
    const langs = Object.keys(editState.item?.langs || {});
    const targetLang = langs.includes(nextLang) ? nextLang : getDefaultLang(langs);
    const baseId = getBaseId(editState.item);
    const key = `${baseId}:${targetLang}`;
    const nextValue = (customMap && typeof customMap[key] === 'string')
      ? customMap[key]
      : getDefaultValue(editState.item, targetLang);

    setEditState((s) => ({ ...s, lang: targetLang, value: nextValue }));
  };

  const handleSave = () => {
    if (!editState.item) return;
    const baseId = getBaseId(editState.item);
    const key = `${baseId}:${editState.lang}`;
    setCustomMap(prev => ({ ...prev, [key]: editState.value }));
    closeEditor();
  };

  const handleResetDefault = () => {
    if (!editState.item) return;
    const baseId = getBaseId(editState.item);
    const key = `${baseId}:${editState.lang}`;
    setCustomMap(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setEditState((s) => ({
      ...s,
      value: getDefaultValue(editState.item, editState.lang),
    }));
  };

  const handleCreate = ({ slug, template }) => {
    const s = slug || activeSlug || 'custom';
    setAddedTemplates(prev => {
      const arr = prev[s] || [];
      return { ...prev, [s]: [...arr, template] };
    });
    setCreateOpen(false);
    setActiveSlug(s);
  };

  const handleInsertIntoFlex = (text) => {
    const safeText = text || '';
    const ok = injectIntoFlexMessage(safeText);
    if (ok) {
      onClose?.();
      return;
    }

    // Flex peut re-rendre et modifier le texte (nbsp, retours chariot). On ferme si le contenu visible est équivalent.
    const normalize = (s='') =>
      String(s)
        .replace(/\r\n/g, '\n')
        .replace(/\u00a0/g, ' ')
        .trim();

    const closeIfMatches = () => {
      const target = findFlexEditable();
      if (!target) return;
      const current = target.isContentEditable ? target.textContent : target.value;
      const curNorm = normalize(current);
      const wanted = normalize(safeText);
      if (!wanted) return;
      if (curNorm === wanted || curNorm.includes(wanted)) {
        onClose?.();
      }
    };

    window.setTimeout(closeIfMatches, 140);
    window.setTimeout(closeIfMatches, 320);
  };

  if (!open || !embedded) return null;

  return (
    <>
      <div
        className="tpl-panel-root"
        style={{
          display:'flex',
          flexDirection:'column',
          height:'100%',
          minHeight:0,
          width:'102%',
          marginLeft:'-1%',
        }}
      >
        <div
          className="tpl-modal-body"
          style={{
            flex:1,
            minHeight:0,
            gridTemplateColumns:'240px 1fr',
          }}
        >
          <aside className="tpl-sidebar" aria-label="Categories">
            <div className="searchbar mb-2" style={{ overflow:'hidden' }}>
              <input
                value={qCat}
                onChange={(e)=>setQCat(e.target.value)}
                className="searchbar-input"
                placeholder="Rechercher une categorie..."
                aria-label="Rechercher une categorie"
              />
              <span className="searchbar-icon" aria-hidden="true">
                {Icon.search}
              </span>
            </div>

            {filteredStd.length > 0 && (
              <div className="tpl-sidebar-section">
                <div
                  className="tpl-sidebar-label"
                  style={{
                    display:'flex',
                    alignItems:'center',
                    justifyContent:'space-between',
                    gap:8,
                  }}
                >
                  <span>Standards</span>
                  <button
                    type="button"
                    onClick={()=>setAddCatOpen(true)}
                    title="Ajouter une catégorie"
                    style={{
                      border:'1px solid #d9e3ef',
                      background:'#f6f8fb',
                      color:'#0f172a',
                      borderRadius:8,
                      width:26,
                      height:26,
                      display:'grid',
                      placeItems:'center',
                      cursor:'pointer',
                      fontWeight:800,
                    }}
                  >
                    +
                  </button>
                </div>
                <ul className="tpl-proc-list">
                  {filteredStd.map(cat => (
                    <li key={`std:${cat.slug}`}>
                      <button
                        className={`tpl-proc-btn ${cat.slug===activeSlug ? 'active' : ''}`}
                        onClick={() => setActiveSlug(cat.slug)}
                        aria-pressed={cat.slug===activeSlug}
                        title={cat.title}
                      >
                        <span className="proc-title">{cat.title}</span>
                        <span
                          className={`proc-badge ${cat.count>0 ? '' : 'empty'}`}
                        >
                          {cat.count}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="tpl-sidebar-section">
              <div className="tpl-sidebar-label">Process</div>
              <ul className="tpl-proc-list">
                {filteredProc.map(proc => (
                  <li key={`proc:${proc.slug}`}>
                    <button
                      className={`tpl-proc-btn ${proc.slug===activeSlug ? 'active' : ''}`}
                      onClick={() => setActiveSlug(proc.slug)}
                      aria-pressed={proc.slug===activeSlug}
                      title={proc.title}
                    >
                      <span className="proc-title">{proc.title}</span>
                      <span
                        className={`proc-badge ${proc.count>0 ? '' : 'empty'}`}
                      >
                        {proc.count}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <section className="tpl-main" style={{ fontSize:'13.5px' }}>
            <div
              className="tpl-results-row"
              style={{
                display:'flex',
                alignItems:'center',
                justifyContent:'space-between',
                gap:'12px',
                marginBottom:'6px',
                flexWrap:'nowrap',
              }}
            >
              <div
                className="tpl-results small text-muted"
                style={{
                  flex:'1 1 auto',
                  minWidth:0,
                  overflow:'hidden',
                  textOverflow:'ellipsis',
                  whiteSpace:'nowrap',
                }}
              >
                {Array.isArray(activeList) ? activeList.length : 0} resultat(s){' '}
                {active ? <>dans <strong>{active.title}</strong></> : null}
              </div>
              <button
                className="tpl-add-btn"
                style={{ ...addBtnInline, whiteSpace:'nowrap' }}
                type="button"
                onClick={()=>setCreateOpen(true)}
              >
                <span
                  className="tpl-add-icon"
                  style={{ fontWeight:800, color:'#1a73e8' }}
                >
                  ＋
                </span>{' '}
                Ajouter un template
              </button>
            </div>

            <div className="tpl-grid" ref={gridRef} key={activeSlug} style={{ gridTemplateColumns:'1fr' }}>
              {activeList.map((it, idx) => (
                <TemplateCard
                    key={`${activeSlug}:${it.id || idx}`}
                    item={it}
                    customMap={customMap}
                    onEdit={openEditor}
                    onSelect={handleInsertIntoFlex}
                  />
                ))}

              {activeList.length === 0 && (
                <div className="note-card">Aucun template defini pour cet onglet.</div>
              )}
            </div>
          </section>
        </div>
      </div>

      <EditTemplateModal
        open={editState.open}
        item={editState.item}
        lang={editState.lang}
        value={editState.value}
        onChange={(val)=>setEditState((s)=>({ ...s, value: val }))}
        onLangChange={handleLangChange}
        onResetDefault={handleResetDefault}
        onSave={handleSave}
        onClose={closeEditor}
      />
      <CreateTemplateModal
        open={createOpen}
        initialSlug={activeSlug}
        onClose={()=>setCreateOpen(false)}
        onCreate={handleCreate}
        allCategoryOptions={allCategoryOptions}
      />
      <AddCategoryModal
        open={addCatOpen}
        onClose={()=>setAddCatOpen(false)}
        onSave={({ title, slug, type }) => {
          setAddedCategories(prev =>
            dedupeCategories([...prev, { title, slug, type }])
          );
          setActiveSlug(slug);
        }}
      />
    </>
  );
}
