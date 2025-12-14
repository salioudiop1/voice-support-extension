import React from 'react';
import { createRoot } from 'react-dom/client';
import FormationsModal from './FormationsModal.jsx';
import styles from './assistant.css?inline';

async function fetchJson(url) {
  if (!url) return null;
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } catch (e) {
    console.error('[FormationsAdapter] fetchJson failed:', url, e);
    return null;
  }
}

async function loadProcesses(processesUrl) {
  const j = await fetchJson(processesUrl);
  if (!j) return [];
  if (Array.isArray(j)) return j;
  if (Array.isArray(j.processes)) return j.processes;
  return [];
}

const ensureTrailingSlash = (s = '') => (s.endsWith('/') ? s : `${s}/`);

async function loadTemplates(templatesUrl) {
  const j = await fetchJson(templatesUrl);
  if (!j) return { templatesBySlug: {}, baseTemplatesBySlug: {}, processes: [] };
  if (j.templatesBySlug || j.processes) {
    return {
      templatesBySlug: j.templatesBySlug || {},
      baseTemplatesBySlug: j.templatesBySlug || {},
      processes: Array.isArray(j.processes) ? j.processes : [],
    };
  }
  if (j && !Array.isArray(j)) {
    return { templatesBySlug: j, baseTemplatesBySlug: j, processes: [] };
  }
  return { templatesBySlug: {}, baseTemplatesBySlug: {}, processes: Array.isArray(j) ? j : [] };
}

const getURL = (p) =>
  typeof chrome !== 'undefined' && chrome.runtime?.getURL
    ? chrome.runtime.getURL(p)
    : new URL(p, import.meta.url).href;

window.WaveFormations = {
  async mount(el, opts = {}) {
    const { open = true, processesUrl, baseUrl, templatesUrl, onClose } = opts;

    const processes = await loadProcesses(processesUrl);
    const { templatesBySlug, baseTemplatesBySlug, processes: procFromTpl } =
      await loadTemplates(templatesUrl || getURL('templates/templates.json'));
    const mergedProcesses =
      processes && processes.length ? processes :
      (procFromTpl && procFromTpl.length ? procFromTpl : []);
    const formationsBase = ensureTrailingSlash(baseUrl || getURL('formations/'));

    // Inject CSS (shadow si prǸsent)
    const rootNode = el.getRootNode && el.getRootNode();
    const shadow = rootNode && rootNode.host ? rootNode : null;
    if (shadow && !shadow.__ASSIST_CSS__) {
      const tag = document.createElement('style');
      tag.textContent = styles;
      shadow.appendChild(tag);
      shadow.__ASSIST_CSS__ = true;
    } else if (!shadow) {
      const id = '__assist_css__';
      if (!document.getElementById(id)) {
        const tag = document.createElement('style');
        tag.id = id;
        tag.textContent = styles;
        document.head.appendChild(tag);
      }
    }

    const root = createRoot(el);
    const render = (props = {}) => root.render(
      <FormationsModal
        open={props.open ?? open}
        onClose={props.onClose || onClose || (() => {})}
        processes={props.processes || mergedProcesses}
        baseUrl={props.baseUrl || formationsBase}
        templatesBySlug={props.templatesBySlug || templatesBySlug}
        baseTemplatesBySlug={props.baseTemplatesBySlug || baseTemplatesBySlug}
        embedded={false}
      />
    );
    render({ open });
    return { render };
  },
};
