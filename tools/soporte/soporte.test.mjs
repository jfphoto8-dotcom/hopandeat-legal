// node --test tools/soporte/
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { buildPage, EMAIL, INSTAGRAM_URL, LANGS, QUESTIONS, renderMain, WHATSAPP_NUMBER } from './build.mjs';
import { TEXTS } from './texts.mjs';

const ROOT = new URL('../../', import.meta.url);
const APP_LANGS = ['es', 'en', 'fr', 'de', 'it', 'pt', 'nl', 'no', 'sv', 'da', 'fi', 'is', 'ru', 'ar', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th'];

test('the 19 languages of the app, each with every text and question', () => {
  assert.deepEqual([...LANGS].sort(), [...APP_LANGS].sort());
  const keys = Object.keys(TEXTS.es).sort();
  for (const lang of LANGS) {
    assert.deepEqual(Object.keys(TEXTS[lang]).sort(), keys, lang);
    for (const [key] of QUESTIONS) {
      const [q, answer] = TEXTS[lang].q[key];
      assert.ok(q && answer.length >= 1 && answer.every(Boolean), `${lang} ${key}`);
    }
    assert.equal(TEXTS[lang].q.password[2], 'badge', `${lang}: password reset is 1.4.1`);
  }
});

test('soporte.html is built from the current texts', () => {
  assert.equal(readFileSync(new URL('soporte.html', ROOT), 'utf8'), buildPage());
});

test('no emoji, no tokens left, contact on every language', () => {
  for (const lang of LANGS) {
    const html = renderMain(lang);
    assert.ok(!/\p{Extended_Pictographic}/u.test(html.replace(/[©®™]/g, '')), lang);
    assert.ok(!/\{[A-Za-z]+:/.test(html), lang);
    assert.ok(html.includes(`mailto:${EMAIL}`), lang);
    assert.ok(html.includes(INSTAGRAM_URL) && html.includes('@hopandeat'), lang);
    for (const [, id] of QUESTIONS) assert.ok(html.includes(`<details id="${id}">`), `${lang} ${id}`);
  }
});

test('the WhatsApp button is ready but hidden while there is no number', () => {
  const html = renderMain('es');
  if (WHATSAPP_NUMBER) {
    assert.match(WHATSAPP_NUMBER, /^\d{8,15}$/);
    assert.ok(html.includes(`href="https://wa.me/${WHATSAPP_NUMBER}"`));
  } else {
    assert.match(html, /<a class="button secondary" id="whatsapp" href="#" hidden>/);
    assert.ok(!html.includes('wa.me'));
  }
});

test('Hosting serves /soporte', () => {
  const config = JSON.parse(readFileSync(new URL('firebase.json', ROOT), 'utf8'));
  assert.ok(config.hosting.rewrites.some((r) => r.source === '/soporte' && r.destination === '/soporte.html'));
});

test('button names are still the app’s (when the app repo is next to this one)', (t) => {
  const app = new URL('../HopAndEat/src/constants/translations/', ROOT);
  if (!existsSync(app)) return t.skip('no ../HopAndEat');
  const labels = JSON.parse(readFileSync(new URL('tools/soporte/labels.json', ROOT), 'utf8'));
  for (const lang of LANGS) {
    const source = readFileSync(new URL(`${lang}.ts`, app), 'utf8');
    for (const [key, value] of Object.entries(labels[lang])) {
      const m = new RegExp(`'${key.replace('.', '\\.')}':\\s*'((?:[^'\\\\]|\\\\.)*)'`).exec(source);
      assert.equal(m?.[1].replace(/\\'/g, "'"), value, `${lang} ${key}`);
    }
  }
});
