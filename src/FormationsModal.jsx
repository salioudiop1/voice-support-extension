import React, { useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

const normalize = (s = '') =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const ensureTrailingSlash = (s = '') => (s.endsWith('/') ? s : `${s}/`);

const modalStyles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(15,23,42,0.48)',
    backdropFilter: 'blur(4px)',
    zIndex: 2147483600,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '18px',
  },
  card: {
    width: 'min(92vw, 980px)',
    height: 'min(90vh, 820px)',
    background: '#fff',
    borderRadius: '18px',
    boxShadow: '0 28px 80px rgba(15,23,42,0.32)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    padding: '12px 16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottom: '1px solid #eef1f6',
  },
  badge: {
    background: '#e9f2ff',
    color: '#0f4fa8',
    padding: '6px 10px',
    borderRadius: 999,
    fontWeight: 700,
    fontSize: 12,
    marginRight: 10,
  },
  title: { fontSize: 18, fontWeight: 800, color: '#0f172a' },
  summary: { fontSize: 13, color: '#475569', marginTop: 4, maxWidth: 560 },
  close: {
    border: 'none',
    background: '#f4f6fb',
    width: 34,
    height: 34,
    borderRadius: 10,
    display: 'grid',
    placeItems: 'center',
    cursor: 'pointer',
  },
  body: { flex: 1, minHeight: 0, padding: '0 16px 12px', display: 'flex', flexDirection: 'column' },
  viewTabs: {
    display: 'flex',
    gap: 8,
    padding: '10px 0 4px',
    borderBottom: '1px solid #eef1f6',
    marginBottom: 4,
  },
  viewTab: {
    border: '1px solid #dfe6f2',
    background: '#f8fafc',
    color: '#0f172a',
    padding: '10px 12px',
    borderRadius: 12,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    boxShadow: '0 2px 6px rgba(15,23,42,0.04)',
  },
  viewTabActive: {
    background: '#1a73e8',
    color: '#fff',
    borderColor: '#1a73e8',
    boxShadow: '0 8px 18px rgba(26,115,232,0.26)',
  },
  searchRow: {
    padding: '12px 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    position: 'relative',
    zIndex: 10,
  },
  searchInputWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    border: '1px solid #dfe6f2',
    borderRadius: 12,
    padding: '10px 12px',
    background: '#fff',
    boxShadow: '0 2px 6px rgba(15,23,42,0.04)',
  },
  searchInput: {
    flex: 1,
    border: 'none',
    outline: 'none',
    fontSize: 14,
    color: '#0f172a',
  },
  resultsList: {
    position: 'absolute',
    top: 54,
    left: 0,
    right: 0,
    background: '#fff',
    border: '1px solid #e7ebf3',
    borderRadius: 12,
    boxShadow: '0 16px 40px rgba(15,23,42,0.16)',
    maxHeight: 260,
    overflow: 'auto',
  },
  resultBtn: {
    width: '100%',
    textAlign: 'left',
    padding: '10px 12px',
    border: 'none',
    background: 'transparent',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    cursor: 'pointer',
  },
  contentShell: {
    flex: 1,
    minHeight: 0,
    overflow: 'auto',
    padding: '0 4px 8px',
  },
  iframeShell: {
    flex: 1,
    minHeight: 0,
    marginTop: 8,
    border: '1px solid #e7ebf3',
    borderRadius: 14,
    overflow: 'hidden',
    boxShadow: '0 10px 26px rgba(15,23,42,0.08)',
    background: '#f8fafc',
    position: 'relative',
  },
  iframe: {
    width: '100%',
    height: '100%',
    border: 'none',
    display: 'block',
  },
  iframeLoader: {
    position: 'absolute',
    inset: 0,
    display: 'grid',
    placeItems: 'center',
    background: 'linear-gradient(135deg, rgba(244,247,255,0.9), rgba(232,238,250,0.9))',
    color: '#1a73e8',
    gap: 8,
    zIndex: 2,
  },
  spinner: {
    width: 34,
    height: 34,
    border: '3px solid rgba(26,115,232,0.18)',
    borderTopColor: '#1a73e8',
    borderRadius: '50%',
    animation: 'tpl-spin 0.9s linear infinite',
  },
  footer: {
    borderTop: '1px solid #eef1f6',
    padding: '10px 16px',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 10,
  },
  primary: {
    background: '#1a73e8',
    color: '#fff',
    border: '1px solid #1a73e8',
    borderRadius: 10,
    padding: '10px 14px',
    fontWeight: 700,
    cursor: 'pointer',
  },
};

const CONTENT_CSS = `
  .formation-doc { font: 15px/1.6 "Inter","Segoe UI",system-ui,sans-serif; color:#0f172a; display:flex; flex-direction:column; gap:12px; }
  .formation-doc h1 { font-size: 22px; font-weight: 800; margin: 18px 0 10px; }
  .formation-doc h2 { font-size: 19px; font-weight: 800; margin: 16px 0 8px; }
  .formation-doc h3 { font-size: 17px; font-weight: 700; margin: 14px 0 8px; }
  .formation-doc p { margin: 10px 0; }
  .formation-doc ul, .formation-doc ol { padding-left: 20px; margin: 10px 0; }
  .formation-doc li { margin: 6px 0; }
  .formation-doc strong { font-weight: 800; }
  .formation-doc em { font-style: italic; }
  .formation-doc mark { background: #fff3cd; padding: 0 2px; border-radius: 2px; }
  .formation-doc hr { border:none; border-top:1px solid #e7ebf3; margin:12px 0; }
  .formation-doc .note-card { border:1px solid #e7ebf3; background:#f8fafc; border-radius:10px; padding:10px 12px; }
  .formation-doc .note-card.warning { background:#fff7ed; border-color:#fed7aa; color:#92400e; }
  .formation-doc .lesson-section { margin-bottom:18px; }
  .formation-doc .section-title { font-size:18px; font-weight:800; display:flex; align-items:center; gap:8px; margin:0 0 8px; }
  .formation-doc .card-list { display:flex; flex-direction:column; gap:10px; }
  .formation-doc .info-card { border:1px solid #e7ebf3; background:#f8fafc; border-radius:12px; padding:12px 14px; box-shadow:0 2px 6px rgba(15,23,42,.05); }
  .formation-doc .rep-note { border:1px solid #cbdcfb; background:#f4f7ff; border-radius:12px; padding:12px 14px; }
  .formation-doc .rep-note .rep-label { display:inline-block; padding:4px 8px; border-radius:999px; background:#e4edff; color:#0f4fa8; font-size:11px; font-weight:800; letter-spacing:0.5px; margin-bottom:6px; }
  .formation-doc .mt-1 { margin-top:6px; } .formation-doc .mt-2 { margin-top:12px; } .formation-doc .mt-3 { margin-top:18px; }
  .formation-doc .mb-0 { margin-bottom:0; } .formation-doc .mb-1 { margin-bottom:6px; }
  .formation-doc .info-card ul { margin:8px 0 0; }
  .formation-doc .note-card.warning strong { color:#7c2d12; }
`;

const SPINNER_CSS = `
  @keyframes tpl-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
`;

const TRAINING_BOOK_URL = 'https://docs.google.com/presentation/d/1q7zNo0gQ1qiE5F-qZl8QgTN7wTLxvuFboh2qdipdhZI/embed?start=false&loop=false&delayms=3000';
const RELEVE_FORM_URL = 'https://docs.google.com/forms/u/0/d/15Ca8iqUTJ2JGZwO9p_aB9t-bEXPTwrogMjSO8MetXfs/viewform?edit_requested=true';

const CUSTOM_KEY = 'TemplatesPanel.custom.v1';
const VIEW_KEY = 'Formations.viewMode.v1';
const safeRead = (k, fallback) => {
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
};
const safeWrite = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
};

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

function TemplateEditModal({ open, template, lang, value, onChange, onLangChange, onSave, onReset, onClose }) {
  if (!open || !template) return null;
  const langs = Object.keys(template?.langs || {});
  return createPortal(
    <div style={{ position:'fixed', inset:0, background:'rgba(15,23,42,.55)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2147484000, padding:16 }} onClick={onClose}>
      <div onClick={(e)=>e.stopPropagation()} style={{ width:'min(680px,95vw)', background:'#fff', borderRadius:16, boxShadow:'0 22px 60px rgba(15,23,42,.32)', display:'flex', flexDirection:'column', maxHeight:'90vh' }}>
        <div style={{ display:'flex', justifyContent:'space-between', padding:'12px 14px', borderBottom:'1px solid #eef1f6' }}>
          <div>
            <div style={{ fontWeight:800, fontSize:16 }}>{template?.label || template?.id}</div>
            <div style={{ display:'flex', gap:8, marginTop:8, flexWrap:'wrap' }}>
              {langs.map(k=>(
                <button key={k} onClick={()=>onLangChange?.(k)} style={{ border:'1px solid #d9e3ef', background:k===lang?'#1a73e8':'#f6f8fb', color:k===lang?'#fff':'#0f172a', borderRadius:999, padding:'6px 10px', fontWeight:700, fontSize:13, cursor:'pointer' }}>{k.toUpperCase()}</button>
              ))}
            </div>
          </div>
          <button onClick={onClose} style={{ border:'none', background:'#f4f6fb', width:32, height:32, borderRadius:10, display:'grid', placeItems:'center', cursor:'pointer' }}>
            <svg width="16" height="16" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
          </button>
        </div>
        <div style={{ padding:'12px 14px', display:'flex', flexDirection:'column', gap:10, overflow:'auto' }}>
          <textarea value={value} onChange={(e)=>onChange?.(e.target.value)} style={{ width:'100%', minHeight:200, border:'1px solid #e6ebf5', borderRadius:12, padding:'12px 14px', font:'14px/1.55 "Inter","Segoe UI",system-ui,sans-serif', color:'#0f172a', background:'#fafbff', resize:'vertical' }} />
          <div style={{ display:'flex', justifyContent:'space-between', gap:10, flexWrap:'wrap', fontSize:12.5, color:'#6b7280' }}>
            <button onClick={()=>onReset?.(lang)} style={{ border:'1px solid #e7ebf3', background:'#fff', color:'#0f172a', padding:'8px 10px', borderRadius:10, cursor:'pointer', display:'inline-flex', alignItems:'center', gap:8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
              Revenir au template par défaut
            </button>
            <span>Ton texte sera utilisé pour ce template dans cette langue.</span>
          </div>
        </div>
        <div style={{ display:'flex', justifyContent:'flex-end', gap:10, padding:'12px 14px', borderTop:'1px solid #eef1f6' }}>
          <button onClick={onClose} style={{ background:'#fff', color:'#0f172a', border:'1px solid #e6ebf5', borderRadius:10, padding:'10px 14px', fontWeight:600, cursor:'pointer' }}>Annuler</button>
          <button onClick={onSave} style={{ background:'#1a73e8', color:'#fff', border:'1px solid #1a73e8', borderRadius:10, padding:'10px 14px', fontWeight:700, cursor:'pointer' }}>Enregistrer</button>
        </div>
      </div>
    </div>,
    document.body || document.getElementById('root') || document.createElement('div')
  );
}

function TemplateInline({ def, baseDef, customMap, onEdit }) {
  const langs = Object.keys(def?.langs || {});
  const defaultLang = langs.includes('fr') ? 'fr' : (langs[0] || 'fr');
  const [lang, setLang] = useState(defaultLang);
  const [copied, setCopied] = useState(false);
  const key = `${def?.id || def?.label}:${lang}`;
  const base = def?.langs?.[lang] || '';
  const override = typeof customMap?.[key] === 'string' ? customMap[key] : base;

  const onCopy = async () => {
    const ok = await copyToClipboard(override);
    if (ok) { setCopied(true); setTimeout(()=>setCopied(false), 1200); }
  };

  return (
    <div style={{ border:'1px solid #e7ebf3', borderRadius:12, padding:'10px 12px', margin:'10px 0', background:'#fff', boxShadow:'0 4px 14px rgba(15,23,42,.06)' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:10, marginBottom:8, flexWrap:'wrap' }}>
        <div style={{ fontWeight:700, color:'#0f172a' }}>{def?.label || def?.id}</div>
        <div style={{ display:'flex', gap:6 }}>
          {langs.map(k=>(
            <button key={k} onClick={()=>setLang(k)} style={{ border:'1px solid #d9e3ef', background:k===lang?'#1a73e8':'#f6f8fb', color:k===lang?'#fff':'#0f172a', borderRadius:999, padding:'4px 10px', fontWeight:700, fontSize:12, cursor:'pointer' }}>{k.toUpperCase()}</button>
          ))}
        </div>
      </div>
      <textarea readOnly value={override} style={{ width:'100%', minHeight:120, border:'1px solid #e7ebf3', borderRadius:10, padding:'10px 12px', background:'#f9fbff', color:'#0f172a', font:'14px/1.55 "Inter","Segoe UI",system-ui,sans-serif', resize:'vertical' }} />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginTop:8, flexWrap:'wrap' }}>
        <button onClick={()=>onEdit?.(def, baseDef, lang)} style={{ border:'1px solid #e7ebf3', background:'#fff', color:'#0f172a', borderRadius:10, padding:'8px 10px', cursor:'pointer', display:'inline-flex', alignItems:'center', gap:6 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2"><path d="M4 20h4l10.5-10.5a1.5 1.5 0 0 0-4-4L4 16v4Z"/><path d="m14.5 5.5 4 4"/></svg>
          Editer
        </button>
        <button onClick={onCopy} style={{ border:'1px solid #e7ebf3', background: copied ? '#16a34a' : '#1a73e8', color:'#fff', borderRadius:10, padding:'8px 10px', cursor:'pointer', display:'inline-flex', alignItems:'center', gap:6 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          {copied ? 'Copié' : 'Copier'}
        </button>
      </div>
    </div>
  );
}

export default function FormationsModal({
  open,
  onClose,
  processes = [],
  baseUrl = '/formations/',
  templatesBySlug = {},
  baseTemplatesBySlug = {},
  embedded = true,
}) {
  const VIEW_PROCESS = 'process';
  const VIEW_TRAINING = 'training';
  const VIEW_RELEVE = 'releve';

  const viewOptions = [
    { key: VIEW_PROCESS, label: 'Process' },
    { key: VIEW_TRAINING, label: 'Training Book' },
    { key: VIEW_RELEVE, label: 'Releve de compte' },
  ];

  const [query, setQuery] = useState('');
  const [activeSlug, setActiveSlug] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState(() => {
    const stored = safeRead(VIEW_KEY, VIEW_PROCESS);
    return [VIEW_PROCESS, VIEW_TRAINING, VIEW_RELEVE].includes(stored) ? stored : VIEW_PROCESS;
  });
  const [processRefresh, setProcessRefresh] = useState(0);
  const [trainingLoaded, setTrainingLoaded] = useState(false);
  const [releveLoaded, setReleveLoaded] = useState(false);
  const viewerRef = useRef(null);
  const contentRef = useRef(null);
  const mountedRootsRef = useRef([]);
  const [customMap, setCustomMap] = useState(() => safeRead(CUSTOM_KEY, {}));
  const [editState, setEditState] = useState({ open:false, template:null, base:null, lang:'', value:'' });
  const clearMountedRoots = React.useCallback(() => {
    const items = [...mountedRootsRef.current];
    const disposers = items.filter(e => e?.dispose);
    const roots = items.filter(e => e?.root || e?.unmount);

    disposers.forEach(d => {
      try { d.dispose(); } catch {}
    });

    roots.forEach(entry => {
      const el = entry?.el;
      try {
        if (el) {
          el.innerHTML = '';
          if ('__tplRoot' in el) delete el.__tplRoot;
        }
      } catch (e) {
        console.warn('[Formations] clear el skipped', e);
      }
    });

    mountedRootsRef.current = [];
  }, []);

  useEffect(() => { safeWrite(CUSTOM_KEY, customMap); }, [customMap]);
  useEffect(() => { safeWrite(VIEW_KEY, viewMode); }, [viewMode]);

  // Force clean slate on close so next open rebuilds content/mounts like first time
  useEffect(() => {
    if (open) return;
    clearMountedRoots();
    setContent('');
    setLoading(false);
    setError('');
  }, [open, clearMountedRoots]);

  const getTemplateDef = (slug, id) => {
    const fromSlug = (templatesBySlug?.[slug] || []).find(t => t.id === id);
    if (fromSlug) return fromSlug;
    const fromCommon = (templatesBySlug?.common || []).find(t => t.id === id);
    if (fromCommon) return fromCommon;
    for (const s of Object.keys(templatesBySlug || {})) {
      const f = (templatesBySlug[s] || []).find(t => t.id === id);
      if (f) return f;
    }
    return null;
  };

  const getBaseTemplate = (slug, id) => {
    const fromSlug = (baseTemplatesBySlug?.[slug] || []).find(t => t.id === id);
    if (fromSlug) return fromSlug;
    const fromCommon = (baseTemplatesBySlug?.common || []).find(t => t.id === id);
    if (fromCommon) return fromCommon;
    for (const s of Object.keys(baseTemplatesBySlug || {})) {
      const f = (baseTemplatesBySlug[s] || []).find(t => t.id === id);
      if (f) return f;
    }
    return null;
  };

  const openEdit = (tpl, baseTpl, lang) => {
    const key = `${tpl?.id || tpl?.label}:${lang}`;
    const val = typeof customMap?.[key] === 'string' ? customMap[key] : tpl?.langs?.[lang] || '';
    setEditState({ open:true, template: tpl, base: baseTpl, lang, value: val });
  };

  useLayoutEffect(() => {
    if (viewMode !== VIEW_PROCESS) {
      clearMountedRoots();
      return;
    }
    if (!open) {
      clearMountedRoots();
      return;
    }
    clearMountedRoots();
    const host = contentRef.current;
    if (!host || !content) return;
    const mount = () => {
      if (!open) return;
      const anchors = host.querySelectorAll('[data-template]');
      anchors.forEach(el => {
        const tid = el.getAttribute('data-template');
        const def = getTemplateDef(activeSlug, tid);
        const base = getBaseTemplate(activeSlug, tid) || def;
        if (!def) return;
        // Reuse existing root if present to avoid duplicate mounts
        const root = el.__tplRoot || createRoot(el);
        el.__tplRoot = root;
        root.render(
          <TemplateInline
            def={def}
            baseDef={base}
            customMap={customMap}
            onEdit={(tpl, baseTpl, lang)=>openEdit(tpl, baseTpl, lang)}
          />
        );
        mountedRootsRef.current.push({ root, el });
      });
    };

    // Plusieurs passes pour laisser le DOM se peindre (premier affichage + re-open)
    const delays = [0, 30, 120, 260, 520];
    delays.forEach(d => {
      const id = setTimeout(() => mount(), d === 0 ? 0 : d);
      mountedRootsRef.current.push({ dispose: () => clearTimeout(id) });
    });
    return () => {
      clearMountedRoots();
    };
  }, [open, viewMode, content, activeSlug, templatesBySlug, baseTemplatesBySlug, customMap, clearMountedRoots, processRefresh]);

  const templatesForSlug = useMemo(() => {
    const list = [];
    if (Array.isArray(templatesBySlug?.common)) list.push(...templatesBySlug.common);
    if (Array.isArray(templatesBySlug?.[activeSlug])) list.push(...templatesBySlug[activeSlug]);
    return list;
  }, [templatesBySlug, activeSlug]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!Array.isArray(processes)) return [];
    if (!q) return processes;
    return processes.filter((p) =>
      normalize(
        [p.title, p.summary, p.slug, (p.tags || []).join(' ')].join(' ')
      ).includes(q)
    );
  }, [processes, query]);

  useEffect(() => {
    if (viewMode !== VIEW_PROCESS) return;
    if (!open) return;
    if (activeSlug) return;
    if (filtered.length) setActiveSlug(filtered[0].slug);
    else if (processes.length) setActiveSlug(processes[0].slug);
  }, [open, viewMode, activeSlug, filtered, processes]);

  useEffect(() => {
    if (viewMode === VIEW_PROCESS) return;
    setQuery('');
  }, [viewMode]);

  useEffect(() => {
    if (viewMode === VIEW_PROCESS) {
      setProcessRefresh((n) => n + 1); // force refresh quand on revient sur Process
    } else {
      clearMountedRoots();
      setContent('');
      setError('');
      setLoading(false);
    }
  }, [viewMode, clearMountedRoots]);

  useEffect(() => {
    if (viewMode !== VIEW_PROCESS) return;
    if (!open || !activeSlug) return;
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const url = `${ensureTrailingSlash(baseUrl)}${activeSlug}.html`;
        const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const html = await res.text();
        clearMountedRoots(); // unmount existing inline templates before DOM replacement
        setContent(html);
        requestAnimationFrame(() => {
          viewerRef.current?.scrollTo?.({ top: 0, behavior: 'auto' });
        });
      } catch (e) {
        if (controller.signal.aborted) return;
        setError('Impossible de charger cette fiche.');
        setContent('');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, [open, viewMode, activeSlug, baseUrl, processRefresh]);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add('no-scroll');
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    // keep iframe state alive across closes; no reset here
  }, [open]);

  const activeProcess = processes.find((p) => p.slug === activeSlug) || null;
  const activeViewLabel =
    viewMode === VIEW_TRAINING ? 'Training Book' :
    viewMode === VIEW_RELEVE ? 'Releve de compte' : 'Process';
  const headerTitle = viewMode === VIEW_PROCESS
    ? (activeProcess ? activeProcess.title : 'Process')
    : activeViewLabel;
  const headerSummary = viewMode === VIEW_PROCESS
    ? activeProcess?.summary
    : (viewMode === VIEW_TRAINING
      ? 'Accede directement au Training Book en plein écran.'
      : 'Ouvre le formulaire de demande de relevé de compte.');

  const visible = open;

  const modal = (
    <div
      style={{
        ...modalStyles.overlay,
        display: visible ? 'flex' : 'none',
        pointerEvents: visible ? 'auto' : 'none',
        opacity: visible ? 1 : 0,
      }}
      role="dialog"
      aria-modal="true"
      aria-hidden={!visible}
      onClick={onClose}
    >
      <div style={modalStyles.card} onClick={(e) => e.stopPropagation()}>
        <div style={modalStyles.header}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={modalStyles.badge}>{activeViewLabel}</span>
              <div style={modalStyles.title}>{headerTitle}</div>
            </div>
            {headerSummary && <div style={modalStyles.summary}>{headerSummary}</div>}
          </div>
          <button style={modalStyles.close} onClick={onClose} aria-label="Fermer" title="Fermer">
            <svg width="16" height="16" viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div style={{ ...modalStyles.body, gap: 8 }}>
          <div style={modalStyles.viewTabs} role="tablist" aria-label="Contenu des formations">
            {viewOptions.map((opt) => {
              const active = viewMode === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setViewMode(opt.key)}
                  style={{ ...modalStyles.viewTab, ...(active ? modalStyles.viewTabActive : {}) }}
                  aria-pressed={active}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {viewMode === VIEW_PROCESS && (
            <>
              <div style={modalStyles.searchRow}>
                <div style={modalStyles.searchInputWrap}>
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ color: '#475569' }}>
                    <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
                    <path d="M20 20l-3.5-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    style={modalStyles.searchInput}
                    placeholder="Rechercher un process..."
                    aria-label="Rechercher un process"
                  />
                </div>
                {query.trim().length >= 2 && filtered.some((p) => p.slug !== activeSlug) && (
                  <div style={modalStyles.resultsList}>
                    {filtered
                      .filter((proc) => proc.slug !== activeSlug)
                      .slice(0, 8)
                      .map((proc) => (
                      <button
                        key={proc.slug}
                        style={modalStyles.resultBtn}
                        onClick={() => {
                          setActiveSlug(proc.slug);
                          setQuery('');
                        }}
                      >
                        <div style={{ overflow: 'hidden' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{proc.title}</div>
                          {proc.summary && (
                            <div style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{proc.summary}</div>
                          )}
                        </div>
                        <span style={{ fontSize: 12, color: '#1a73e8', fontWeight: 700 }}>{proc.slug}</span>
                      </button>
                    ))}
                    {filtered.length === 0 && <div className="note-card" style={{ margin: 10 }}>Aucun process ne correspond à la recherche.</div>}
                  </div>
                )}
              </div>

              <div ref={viewerRef} style={modalStyles.contentShell}>
                {loading && <div className="note-card">Chargement de la fiche...</div>}
                {!loading && error && <div className="note-card warning">{error}</div>}
                {!loading && !error && content && (
                  <>
                    <style dangerouslySetInnerHTML={{ __html: CONTENT_CSS }} />
                    <div
                      ref={contentRef}
                      key={`${activeSlug}-${processRefresh}`}
                      className="formation-doc course-content"
                      style={{ color: '#0f172a', lineHeight: 1.55 }}
                      dangerouslySetInnerHTML={{ __html: content }}
                    />
                  </>
                )}
                {!loading && !error && !content && (
                  <div className="note-card">Choisis un process pour lire sa fiche formation.</div>
                )}
              </div>
            </>
          )}

          <div style={{ ...modalStyles.iframeShell, display: viewMode === VIEW_TRAINING ? 'block' : 'none' }}>
            <style dangerouslySetInnerHTML={{ __html: SPINNER_CSS }} />
            {!trainingLoaded && (
              <div style={modalStyles.iframeLoader} aria-live="polite">
                <div style={modalStyles.spinner} />
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>Chargement du Training Book...</div>
              </div>
            )}
            <iframe
              src={TRAINING_BOOK_URL}
              title="Training Book"
              style={modalStyles.iframe}
              loading="lazy"
              allowFullScreen
              onLoad={() => setTrainingLoaded(true)}
            />
          </div>

          <div style={{ ...modalStyles.iframeShell, display: viewMode === VIEW_RELEVE ? 'block' : 'none' }}>
            <style dangerouslySetInnerHTML={{ __html: SPINNER_CSS }} />
            {!releveLoaded && (
              <div style={modalStyles.iframeLoader} aria-live="polite">
                <div style={modalStyles.spinner} />
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>Chargement du formulaire...</div>
              </div>
            )}
            <iframe
              src={RELEVE_FORM_URL}
              title="Formulaire Releve de compte"
              style={modalStyles.iframe}
              loading="lazy"
              onLoad={() => setReleveLoaded(true)}
            />
          </div>
        </div>

        <div style={modalStyles.footer}>
          <button style={modalStyles.primary} onClick={onClose}>
            Fermer
          </button>
        </div>
      </div>
    </div>
  );

  if (embedded) return modal;
  return createPortal(
    <>
      {modal}
      <TemplateEditModal
        open={editState.open}
        template={editState.template}
        base={editState.base}
        lang={editState.lang}
        value={editState.value}
        onChange={(v)=>setEditState(s=>({ ...s, value:v }))}
        onLangChange={(k)=>{
          if (!editState.template) return;
          const nextVal = (customMap?.[`${editState.template.id}:${k}`] ?? editState.template.langs?.[k]) || '';
          setEditState(s=>({ ...s, lang:k, value: nextVal }));
        }}
        onReset={(k)=>{
          const lang = k || editState.lang;
          const baseVal = editState.template?.langs?.[lang] || editState.base?.langs?.[lang] || '';
          setEditState(s=>({ ...s, value: baseVal }));
        }}
        onSave={()=>{
          if (!editState.template) return setEditState({ open:false, template:null, base:null, lang:'', value:'' });
          const key = `${editState.template.id}:${editState.lang}`;
          setCustomMap(prev => ({ ...prev, [key]: editState.value }));
          setEditState({ open:false, template:null, base:null, lang:'', value:'' });
        }}
        onClose={()=>setEditState({ open:false, template:null, base:null, lang:'', value:'' })}
      />
    </>,
    document.body || document.getElementById('root') || document.createElement('div')
  );
}
