// Builds ig.html and tiktok.html (hopandeat.app/ig and /tiktok): the links
// for the Instagram and TikTok bios.
//   node tools/enlaces/build.mjs          writes both pages
//   node tools/enlaces/build.mjs --check  fails if a page is out of date
// iPhone and iPad go to the App Store, Android to Google Play, a computer
// sees both buttons. The page redirects by itself, but the two buttons are
// always there: the in-app browsers of Instagram and TikTok sometimes block
// the jump. Same look as /soporte, no emoji, noindex, nothing loaded from
// outside the site (no trackers). Language: the browser's, if the web has it
// (the 19 of /soporte), otherwise English; ?lang= wins, as on /soporte.
import { readFileSync, writeFileSync } from 'node:fs';
import { LANG_NAMES } from '../soporte/texts.mjs';
import { TEXTS } from './texts.mjs';

export const LANGS = Object.keys(LANG_NAMES);
export const DEFAULT_LANG = 'en';
export const APP_STORE_ID = '6805847481';
export const PACKAGE = 'com.hopandeat.app';
export const CAMPAIGN = 'lanzamiento_140';
/** Channel → page file. The channel name is the campaign source in both stores. */
export const CHANNELS = { instagram: 'ig.html', tiktok: 'tiktok.html' };

export function appStoreUrl(channel) {
  return `https://apps.apple.com/app/apple-store/id${APP_STORE_ID}?pt=129370469&ct=${channel}&mt=8`;
}

export function playUrl(channel) {
  const referrer = `utm_source=${channel}&utm_medium=social&utm_campaign=${CAMPAIGN}`;
  return `https://play.google.com/store/apps/details?id=${PACKAGE}&referrer=${encodeURIComponent(referrer)}`;
}

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function buildPage(channel) {
  const t = TEXTS[DEFAULT_LANG];
  const ios = escapeHtml(appStoreUrl(channel));
  const android = escapeHtml(playUrl(channel));
  return `<!DOCTYPE html>
<html lang="${DEFAULT_LANG}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <meta name="robots" content="noindex, nofollow">
  <meta name="referrer" content="no-referrer">
  <title>HopAndEat</title>
  <link rel="icon" type="image/png" href="/app-icon.png">
  <link rel="apple-touch-icon" href="/app-icon.png">
  <style>
    @font-face { font-family: 'Fraunces'; src: url('/fonts/Fraunces_700Bold.ttf') format('truetype'); font-weight: 700; font-display: swap; }
    @font-face { font-family: 'Inter'; src: url('/fonts/Inter_400Regular.ttf') format('truetype'); font-weight: 400; font-display: swap; }
    @font-face { font-family: 'Inter'; src: url('/fonts/Inter_700Bold.ttf') format('truetype'); font-weight: 700; font-display: swap; }
    :root { --bg: #FBF7F4; --text: #2B1A0E; --muted: #6B5444; --title: #5C3317; --card: #FFFFFF; --border: #EFE5DC; --accent: #A4601C; --blob1: #EFE5DC; --blob2: #E8B57A; --blob2-op: 0.35; --primary-bg: #5C3317; --primary-text: #FBF7F4; --outline: #C47A2B; --shadow: 0 16px 40px rgba(43,26,14,0.08); }
    @media (prefers-color-scheme: dark) {
      :root { --bg: #1C1008; --text: #FBF7F4; --muted: rgba(251,247,244,0.68); --title: #E8B57A; --card: #2C1A0E; --border: rgba(196,122,43,0.22); --accent: #E8B57A; --blob1: #2C1A0E; --blob2: #C47A2B; --blob2-op: 0.18; --primary-bg: #C47A2B; --primary-text: #1C1008; --outline: #C47A2B; --shadow: none; }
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
    .card { margin-top: 24px; padding: 24px 24px 20px; background: var(--card); border: 1px solid var(--border); border-radius: 24px; box-shadow: var(--shadow); }
    .status { font-weight: 700; font-size: 17px; color: var(--title); }
    .actions { display: flex; flex-direction: column; gap: 12px; margin-top: 16px; }
    .button { display: block; text-align: center; text-decoration: none; padding: 13px 20px; border-radius: 999px; background: transparent; color: var(--title); border: 1.5px solid var(--outline); }
    .button.primary { background: var(--primary-bg); color: var(--primary-text); border-color: var(--primary-bg); }
    .button .store { display: block; font-weight: 700; font-size: 17px; }
    .button .devices { display: block; margin-top: 2px; font-size: 13px; opacity: 0.8; }
    .note { margin-top: 14px; text-align: center; font-size: 13px; line-height: 1.45; color: var(--muted); }
    footer { margin-top: 32px; text-align: center; font-size: 13px; }
    footer a { color: var(--accent); text-decoration: none; }
  </style>
</head>
<body>
  <main>
    <a class="brand" href="/" aria-label="HopAndEat"><img class="icon" src="/app-icon.png" alt="" width="48" height="48"><img class="wordmark" src="/wordmark.png" alt="HopAndEat" height="30"></a>
    <h1 id="title">${escapeHtml(t.title)}</h1>
    <p class="intro" id="tagline">${escapeHtml(t.tagline)}</p>
    <section class="card">
      <p class="status" id="status">${escapeHtml(t.choose)}</p>
      <div class="actions">
        <a class="button primary" id="ios" href="${ios}"><span class="store" translate="no">App Store</span><span class="devices" translate="no">iPhone · iPad</span></a>
        <a class="button primary" id="android" href="${android}"><span class="store" translate="no">Google Play</span><span class="devices" translate="no">Android</span></a>
      </div>
      <p class="note" id="hint" hidden>${escapeHtml(t.hint)}</p>
    </section>
    <footer><a href="/" translate="no">hopandeat.app</a></footer>
  </main>
  <script>
    (function () {
      var TEXTS = ${JSON.stringify(TEXTS).replace(/</g, '\\u003c')};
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
      var ua = navigator.userAgent || '';
      // iPadOS reports itself as a Mac; the touch screen gives it away.
      var device = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios'
        : /Android/i.test(ua) ? 'android' : null;
      var lang = pick();
      var t = TEXTS[lang];
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
      document.title = t.title;
      document.getElementById('title').textContent = t.title;
      document.getElementById('tagline').textContent = t.tagline;
      document.getElementById('status').textContent = device ? t.opening : t.choose;
      document.getElementById('hint').textContent = t.hint;
      if (!device) return;
      // On a phone its own store goes first and filled, the other stays below.
      var mine = document.getElementById(device);
      var other = document.getElementById(device === 'ios' ? 'android' : 'ios');
      other.classList.remove('primary');
      mine.parentNode.insertBefore(mine, other);
      document.getElementById('hint').hidden = false;
      setTimeout(function () { location.replace(mine.href); }, 300);
    })();
  </script>
</body>
</html>
`;
}

const ROOT = new URL('../../', import.meta.url);

if (import.meta.url === `file://${process.argv[1]}`) {
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const [channel, file] of Object.entries(CHANNELS)) {
    const url = new URL(file, ROOT);
    const page = buildPage(channel);
    if (check) {
      let current = '';
      try { current = readFileSync(url, 'utf8'); } catch {}
      if (current !== page) { console.error(`${file} is out of date: run node tools/enlaces/build.mjs`); stale++; }
    } else {
      writeFileSync(url, page);
      console.log(`wrote ${file}`);
    }
  }
  if (stale) process.exit(1);
}
