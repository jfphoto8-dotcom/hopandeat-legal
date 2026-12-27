// Copies the app's own button and menu names (19 languages) into labels.json,
// so the support page says exactly what the app shows. Run from this repo:
//   node tools/soporte/labels-from-app.mjs tools/soporte/labels.json ../HopAndEat
import { readFileSync, writeFileSync } from 'node:fs';
const APP = process.argv[3] ?? '../HopAndEat';
const LANGS = ['es','en','fr','de','it','pt','nl','no','sv','da','fi','is','ru','ar','ja','ko','zh-CN','zh-TW','th'];
const KEYS = ['tabs.profile','tabs.home','profile.viewPremiumPlans','paywall.restore','profile.manageSubscription','auth.signIn','auth.switchToSignIn','auth.forgotPassword','auth.resetSend','profile.sectionAccount','profile.deleteAccount','home.useCurrentLocation','opinions.report','detail.reportReview','detail.viewOnGoogleMaps','auth.resetSpamHint'];
const out = {};
for (const l of LANGS) {
  const s = readFileSync(`${APP}/src/constants/translations/${l}.ts`, 'utf8');
  out[l] = {};
  for (const k of KEYS) {
    const m = new RegExp(`'${k.replace('.', '\\.')}':\\s*'((?:[^'\\\\]|\\\\.)*)'`).exec(s);
    out[l][k] = m ? m[1].replace(/\\'/g, "'") : null;
  }
}
writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
for (const l of LANGS) for (const k of KEYS) if (!out[l][k]) console.log('MISSING', l, k);
