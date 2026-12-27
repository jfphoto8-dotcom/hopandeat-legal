// Builds soporte.html (hopandeat.app/soporte) from texts.mjs and labels.json.
//   node tools/soporte/build.mjs        writes soporte.html
//   node tools/soporte/build.mjs --check  fails if soporte.html is out of date
// Same look as the shared-place page (/s/, function placePage in the app
// repo), plus a dark version. One file for the 19 languages: the Spanish
// page is in the HTML, and a small script swaps in the visitor's language
// (?lang= from the app first, then the browser's languages).
import { readFileSync, writeFileSync } from 'node:fs';
import { LANG_NAMES, TEXTS } from './texts.mjs';

// WhatsApp: digits only, with the country code (e.g. '34600000000').
// While it is empty the button is in the page but hidden.
export const WHATSAPP_NUMBER = '';

export const EMAIL = 'support@hopandeat.app';
export const INSTAGRAM_URL = 'https://www.instagram.com/hopandeat/';
export const LANGS = Object.keys(LANG_NAMES);
export const DEFAULT_LANG = 'es';
export const QUESTIONS = [
  ['how', 'como-funciona'],
  ['premium', 'que-incluye-premium'],
  ['cancel', 'cancelar-premium'],
  ['restore', 'restaurar-compras'],
  ['password', 'recuperar-contrasena'],
  ['delete', 'borrar-cuenta'],
  ['location', 'ubicacion'],
  ['data', 'dato-erroneo'],
];

const ROOT = new URL('../../', import.meta.url);
const LABELS = JSON.parse(readFileSync(new URL('tools/soporte/labels.json', ROOT), 'utf8'));

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function linkUrl(id, lang) {
  switch (id) {
    case 'apple': return 'https://apps.apple.com/account/subscriptions';
    case 'play': return 'https://play.google.com/store/account/subscriptions';
    case 'privacy': return lang === 'es' ? '/privacy' : '/privacy.html?lang=en';
    case 'delete': return '/delete-account';
    default: throw new Error(`unknown link ${id}`);
  }
}

/** One paragraph: escapes the text, then fills the tokens. */
export function renderLine(line, lang) {
  const labels = LABELS[lang];
  const label = (key) => {
    const value = labels[key];
    if (!value) throw new Error(`${lang}: no app label ${key}`);
    return value;
  };
  let html = escapeHtml(line);
  html = html.replace(/\{L:([\w.]+)\}/g, (_, key) => `<b class="ui">${escapeHtml(label(key))}</b>`);
  html = html.replace(/\{T:([\w.]+)\}/g, (_, key) => escapeHtml(label(key)));
  html = html.replace(/\{link:(\w+)\|([^}]+)\}/g, (_, id, text) => {
    const url = linkUrl(id, lang);
    const external = url.startsWith('http');
    return `<a href="${escapeHtml(url)}"${external ? ' rel="noopener"' : ''}>${text}</a>`;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  if (/[{}]/.test(html)) throw new Error(`${lang}: token left in "${line}"`);
  return html;
}

export function renderMain(lang) {
  const t = TEXTS[lang];
  const whatsapp = WHATSAPP_NUMBER
    ? `<a class="button secondary" id="whatsapp" href="https://wa.me/${WHATSAPP_NUMBER}" rel="noopener">${escapeHtml(t.whatsapp)}</a>`
    : `<a class="button secondary" id="whatsapp" href="#" hidden>${escapeHtml(t.whatsapp)}</a>`;
  const questions = QUESTIONS.map(([key, id]) => {
    const [q, answer, badge] = t.q[key];
    return `<details id="${id}">
        <summary><span class="q">${escapeHtml(q)}</span>${badge ? `<span class="badge">${escapeHtml(t.badge)}</span>` : ''}</summary>
        <div class="a">${answer.map((line) => `<p>${renderLine(line, lang)}</p>`).join('')}</div>
      </details>`;
  }).join('\n      ');
  const options = LANGS.map(
    (code) => `<option value="${code}"${code === lang ? ' selected' : ''}>${escapeHtml(LANG_NAMES[code])}</option>`
  ).join('');
  return `<a class="brand" href="/" aria-label="HopAndEat"><img class="icon" src="/app-icon.png" alt="" width="48" height="48"><img class="wordmark" src="/wordmark.png" alt="HopAndEat" height="30"></a>
    <h1>${escapeHtml(t.title)}</h1>
    <p class="intro">${escapeHtml(t.intro)}</p>
    <section class="card contact" id="contacto">
      <h2>${escapeHtml(t.contactTitle)}</h2>
      <div class="actions">
        <a class="button primary" href="mailto:${EMAIL}">${escapeHtml(t.email)}</a>
        <a class="button secondary" href="${INSTAGRAM_URL}" rel="noopener">Instagram <span translate="no">@hopandeat</span></a>
        ${whatsapp}
      </div>
      <p class="address" translate="no">${EMAIL}</p>
      <p class="note">${escapeHtml(t.contactNote)}</p>
    </section>
    <h2 class="faq-title">${escapeHtml(t.faqTitle)}</h2>
    <section class="card faq">
      ${questions}
    </section>
    <footer>
      <label class="lang"><span>${escapeHtml(t.language)}</span> <select id="lang">${options}</select></label>
      <p><a href="/privacy">${escapeHtml(t.privacy)}</a> · <a href="/terms">${escapeHtml(t.terms)}</a> · <a href="/" translate="no">hopandeat.app</a></p>
    </footer>`;
}

export function buildPage() {
  const pages = Object.fromEntries(
    LANGS.map((lang) => [lang, { title: TEXTS[lang].pageTitle, description: TEXTS[lang].description, html: renderMain(lang) }])
  );
  const es = pages[DEFAULT_LANG];
  // The JSON goes inside <script>: "<" is escaped so no text can close it.
  const json = JSON.stringify(pages).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="${DEFAULT_LANG}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <title>${escapeHtml(es.title)}</title>
  <meta name="description" content="${escapeHtml(es.description)}">
  <link rel="icon" type="image/png" href="/app-icon.png">
  <link rel="apple-touch-icon" href="/app-icon.png">
  <style>
    @font-face { font-family: 'Fraunces'; src: url('/fonts/Fraunces_700Bold.ttf') format('truetype'); font-weight: 700; font-display: swap; }
    @font-face { font-family: 'Inter'; src: url('/fonts/Inter_400Regular.ttf') format('truetype'); font-weight: 400; font-display: swap; }
    @font-face { font-family: 'Inter'; src: url('/fonts/Inter_700Bold.ttf') format('truetype'); font-weight: 700; font-display: swap; }
    :root { --bg: #FBF7F4; --text: #2B1A0E; --muted: #6B5444; --title: #5C3317; --card: #FFFFFF; --border: #EFE5DC; --accent: #A4601C; --chip: #F3E6D8; --blob1: #EFE5DC; --blob2: #E8B57A; --blob2-op: 0.35; --primary-bg: #5C3317; --primary-text: #FBF7F4; --outline: #C47A2B; --shadow: 0 16px 40px rgba(43,26,14,0.08); }
    @media (prefers-color-scheme: dark) {
      :root { --bg: #1C1008; --text: #FBF7F4; --muted: rgba(251,247,244,0.68); --title: #E8B57A; --card: #2C1A0E; --border: rgba(196,122,43,0.22); --accent: #E8B57A; --chip: rgba(196,122,43,0.18); --blob1: #2C1A0E; --blob2: #C47A2B; --blob2-op: 0.18; --primary-bg: #C47A2B; --primary-text: #1C1008; --outline: #C47A2B; --shadow: none; }
      .brand .wordmark { filter: brightness(0) invert(0.96); }
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; display: flex; flex-direction: column; align-items: center; padding: 32px 20px 48px; position: relative; overflow-x: hidden; }
    body::before { content: ''; position: fixed; width: 420px; height: 420px; border-radius: 50%; background: var(--blob1); top: -160px; inset-inline-end: -140px; z-index: -1; }
    body::after { content: ''; position: fixed; width: 200px; height: 200px; border-radius: 50%; background: var(--blob2); opacity: var(--blob2-op); bottom: -70px; inset-inline-start: -50px; z-index: -1; }
    main { width: 100%; max-width: 440px; }
    .brand { display: flex; align-items: center; gap: 14px; text-decoration: none; margin-bottom: 28px; }
    .brand .icon { width: 48px; height: 48px; border-radius: 12px; display: block; }
    .brand .wordmark { height: 30px; width: auto; display: block; }
    h1 { font-family: 'Fraunces', Georgia, serif; font-weight: 700; font-size: 34px; line-height: 1.1; color: var(--title); }
    .intro { margin-top: 10px; font-size: 16px; line-height: 1.45; color: var(--muted); }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 24px; box-shadow: var(--shadow); }
    .contact { margin-top: 24px; padding: 24px 24px 20px; }
    h2 { font-family: 'Fraunces', Georgia, serif; font-weight: 700; font-size: 22px; line-height: 1.2; color: var(--title); }
    .actions { display: flex; flex-direction: column; gap: 12px; margin-top: 16px; }
    .button { display: block; text-align: center; text-decoration: none; font-weight: 700; font-size: 17px; padding: 15px 20px; border-radius: 999px; }
    .button[hidden] { display: none; }
    .primary { background: var(--primary-bg); color: var(--primary-text); }
    .secondary { background: transparent; color: var(--title); border: 1.5px solid var(--outline); }
    .address { margin-top: 14px; text-align: center; font-size: 14px; color: var(--accent); font-weight: 700; }
    .note { margin-top: 8px; text-align: center; font-size: 13px; line-height: 1.45; color: var(--muted); }
    .faq-title { margin: 32px 4px 12px; }
    .faq { padding: 4px 0; overflow: hidden; }
    details + details { border-top: 1px solid var(--border); }
    summary { list-style: none; cursor: pointer; display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; padding: 18px 48px 18px 22px; position: relative; font-weight: 700; font-size: 16px; line-height: 1.35; }
    [dir="rtl"] summary { padding: 18px 22px 18px 48px; }
    summary::-webkit-details-marker { display: none; }
    summary::after { content: ''; position: absolute; inset-inline-end: 22px; top: 50%; width: 9px; height: 9px; border-right: 2px solid var(--accent); border-bottom: 2px solid var(--accent); transform: translateY(-70%) rotate(45deg); transition: transform 0.15s; }
    details[open] summary::after { transform: translateY(-30%) rotate(-135deg); }
    .badge { font-size: 12px; font-weight: 700; color: var(--title); background: var(--chip); border-radius: 999px; padding: 3px 10px; white-space: nowrap; }
    .a { padding: 0 22px 18px; }
    .a p { font-size: 15px; line-height: 1.55; color: var(--text); }
    .a p + p { margin-top: 10px; }
    .a .ui { color: var(--title); }
    a { color: var(--accent); }
    footer { margin-top: 32px; text-align: center; font-size: 13px; color: var(--muted); }
    footer p { margin-top: 14px; }
    footer a { text-decoration: none; }
    .lang select { font: inherit; color: var(--text); background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 6px 10px; margin-inline-start: 6px; }
  </style>
</head>
<body>
  <main id="page">
    ${es.html}
  </main>
  <script>
    (function () {
      var PAGES = ${json};
      var LANGS = ${JSON.stringify(LANGS)};
      function match(tag) {
        var parts = String(tag || '').trim().toLowerCase().replace(/_/g, '-').split('-');
        var base = parts[0];
        if (base === 'zh') {
          var rest = parts.slice(1);
          return rest.some(function (p) { return p === 'hant' || p === 'tw' || p === 'hk' || p === 'mo'; }) ? 'zh-TW' : 'zh-CN';
        }
        if (base === 'nb' || base === 'nn' || base === 'no') return 'no';
        return LANGS.indexOf(base) >= 0 ? base : null;
      }
      function pick() {
        var asked = match(new URLSearchParams(location.search).get('lang'));
        if (asked) return asked;
        var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
        for (var i = 0; i < list.length; i++) { var l = match(list[i]); if (l) return l; }
        return ${JSON.stringify(DEFAULT_LANG)};
      }
      function show(lang) {
        var page = PAGES[lang];
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        document.title = page.title;
        var meta = document.querySelector('meta[name="description"]');
        if (meta) meta.setAttribute('content', page.description);
        document.getElementById('page').innerHTML = page.html;
        document.getElementById('lang').addEventListener('change', function (ev) {
          var next = ev.target.value;
          var url = new URL(location.href);
          url.searchParams.set('lang', next);
          history.replaceState(null, '', url);
          show(next);
        });
        if (location.hash) {
          var target = document.getElementById(location.hash.slice(1));
          if (target && target.tagName === 'DETAILS') target.open = true;
        }
      }
      show(pick());
    })();
  </script>
</body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = new URL('soporte.html', ROOT);
  const page = buildPage();
  if (process.argv.includes('--check')) {
    const current = readFileSync(out, 'utf8');
    if (current !== page) {
      console.error('soporte.html is out of date: run node tools/soporte/build.mjs');
      process.exit(1);
    }
    console.log('soporte.html is up to date');
  } else {
    writeFileSync(out, page);
    console.log(`wrote soporte.html (${page.length} bytes, ${LANGS.length} languages)`);
  }
}
