// node --test tools/enlaces/*.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { appStoreUrl, buildPage, CHANNELS, LANGS, playUrl } from './build.mjs';
import { TEXTS } from './texts.mjs';

const ROOT = new URL('../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, ROOT), 'utf8');

// The links exactly as they were asked for on 28 Dec 2026.
const ASKED = {
  instagram: [
    'https://apps.apple.com/app/apple-store/id6805847481?pt=129370469&ct=instagram&mt=8',
    'https://play.google.com/store/apps/details?id=com.hopandeat.app&referrer=utm_source%3Dinstagram%26utm_medium%3Dsocial%26utm_campaign%3Dlanzamiento_140',
  ],
  tiktok: [
    'https://apps.apple.com/app/apple-store/id6805847481?pt=129370469&ct=tiktok&mt=8',
    'https://play.google.com/store/apps/details?id=com.hopandeat.app&referrer=utm_source%3Dtiktok%26utm_medium%3Dsocial%26utm_campaign%3Dlanzamiento_140',
  ],
};

test('each channel has its own two store links, exactly as asked', () => {
  for (const [channel, [ios, android]] of Object.entries(ASKED)) {
    assert.equal(appStoreUrl(channel), ios);
    assert.equal(playUrl(channel), android);
    const html = read(CHANNELS[channel]);
    assert.ok(html.includes(`href="${ios.replace(/&/g, '&amp;')}"`), `${channel} App Store`);
    assert.ok(html.includes(`href="${android.replace(/&/g, '&amp;')}"`), `${channel} Google Play`);
  }
});

test('the pages are built from the current texts', () => {
  for (const [channel, file] of Object.entries(CHANNELS)) assert.equal(read(file), buildPage(channel), file);
});

test('the 19 languages of /soporte, each with every text', () => {
  assert.equal(LANGS.length, 19);
  const keys = Object.keys(TEXTS.en).sort();
  for (const lang of LANGS) {
    assert.deepEqual(Object.keys(TEXTS[lang] ?? {}).sort(), keys, lang);
    for (const key of keys) assert.ok(TEXTS[lang][key].trim(), `${lang} ${key}`);
  }
});

test('noindex, no emoji, nothing loaded from outside the site', () => {
  for (const file of Object.values(CHANNELS)) {
    const html = read(file);
    assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
    assert.doesNotMatch(html, /\p{Extended_Pictographic}/u, `${file}: emoji`);
    assert.doesNotMatch(html, /<script[^>]+src=|<iframe|<img[^>]+src="https?:|<link[^>]+href="https?:|url\(['"]?https?:/i, `${file}: outside resource`);
    assert.doesNotMatch(html, /gtag|googletagmanager|analytics|fbq|facebook\.net|tiktok\.com\/i18n|pixel/i, `${file}: tracker`);
    // The only outside URLs are the two store links.
    const urls = [...html.matchAll(/https?:\/\/[^"'\s<]+/g)].map((m) => m[0].split('?')[0]);
    assert.deepEqual([...new Set(urls)].sort(), [
      'https://apps.apple.com/app/apple-store/id6805847481',
      'https://play.google.com/store/apps/details',
    ]);
  }
});

test('firebase.json serves /ig and /tiktok without touching /l/, /s/ or /soporte', () => {
  const hosting = JSON.parse(read('firebase.json')).hosting;
  const rewrites = Object.fromEntries(hosting.rewrites.map((r) => [r.source, r.destination ?? r.function?.functionId]));
  assert.equal(rewrites['/ig'], '/ig.html');
  assert.equal(rewrites['/tiktok'], '/tiktok.html');
  assert.equal(rewrites['/l/**'], 'invitePage');
  assert.equal(rewrites['/s/**'], 'placePage');
  assert.equal(rewrites['/soporte'], '/soporte.html');
  const robots = hosting.headers.filter((h) => h.headers.some((x) => x.key === 'X-Robots-Tag' && /noindex/.test(x.value)));
  for (const path of ['/ig', '/ig.html', '/tiktok', '/tiktok.html']) {
    assert.ok(robots.some((h) => h.source === path), `X-Robots-Tag on ${path}`);
  }
});
