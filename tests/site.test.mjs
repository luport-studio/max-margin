// Prüfungen der Max-Margin-Seite (Layout wie die Archiv-Seite, Detailseite im Studio-Viewer). Ohne Abhängigkeiten: `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHANNEL = 'https://www.youtube.com/@maxmarginexplains';
const PAGES = { home: 'index.html' };
const IMPRESSUM = 'https://luport.de/impressum.html';
const DATENSCHUTZ = 'https://luport.de/privacy.html#social-media'; // zentrale Datenschutzerklärung, Abschnitt Social Media (Nutzer, 21.12.2026)

const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const textOf = (html) =>
  html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');
const footerOf = (html) => (html.match(/<footer[\s\S]*?<\/footer>/i) || [''])[0];
const attrs = (html, attr) =>
  [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(new RegExp(`\\s${attr}="([^"]*)"`, 'gi'))].map((m) => m[1]);

test('Kanalseite existiert', () => assert.ok(existsSync(join(ROOT, PAGES.home))));

test('R1 Kanalseite verlinkt den YouTube-Kanal und heißt Max Margin', () => {
  const html = read(PAGES.home);
  assert.match(html, /<title>[^<]*Max Margin[^<]*<\/title>/);
  assert.ok(attrs(html, 'href').includes(CHANNEL), 'Link zum Kanal fehlt');
});

test('R2 Footer (p.legal-links) verlinkt Luport-Impressum und Studio-Datenschutz', () => {
  const legal = (footerOf(read(PAGES.home)).match(/<p class="legal-links">[\s\S]*?<\/p>/) || [''])[0];
  assert.ok(legal, 'p.legal-links fehlt');
  for (const l of ['Impressum', 'Datenschutz', 'Legal notice', 'Privacy policy']) assert.ok(legal.includes(l), `${l} fehlt`);
  const hrefs = attrs(legal, 'href');
  assert.ok(hrefs.includes(IMPRESSUM), 'Impressum-Link fehlt');
  assert.ok(hrefs.includes(DATENSCHUTZ), 'Datenschutz-Link fehlt');
});

test('R3 keine eigenen Rechtsseiten mehr (Impressum auf luport.de, Datenschutz auf der Studio-Startseite)', () => {
  for (const d of ['impressum', 'datenschutz']) assert.ok(!existsSync(join(ROOT, d)), `${d}/ ist noch da`);
});

test('R4 keine Platzhalter in eckigen Klammern', () => {
  const m = textOf(read(PAGES.home)).match(/\[[^\]]*\]/);
  assert.equal(m, null, `Platzhalter ${m && m[0]}`);
});

test('R5 KI-Hinweis steht auf der Kanalseite', () => {
  const t = textOf(read(PAGES.home));
  assert.ok(t.includes('„Max Margin“ ist eine erfundene, KI-animierte Figur.'));
  assert.ok(t.includes('Max Margin is a fictional, AI-animated host.'));
});

test('R6 keine externen Requests beim Laden', () => {
  for (const p of [PAGES.home, 'css/style.css', 'js/page.js']) {
    const s = read(p).replace(/<!--[\s\S]*?-->/g, '');
    assert.doesNotMatch(s, /<(script|img|iframe|source|video|audio|embed)\b[^>]*\ssrc="(https?:)?\/\//i, `${p}: externe Quelle`);
    assert.doesNotMatch(s, /<link\b[^>]*href="(https?:)?\/\//i, `${p}: externes Stylesheet`);
    assert.doesNotMatch(s, /url\(\s*['"]?(https?:)?\/\//i, `${p}: externe url()`);
    assert.doesNotMatch(s, /@import|@font-face|<iframe/i, `${p}: @import/Webfont/iframe`);
    assert.doesNotMatch(s, /\bfetch\(|XMLHttpRequest|new Image\(/, `${p}: Netzwerkzugriff im Skript`);
  }
});

test('R7 frühes Skript: eingebettet Klasse embedded, Direktaufruf leitet auf /#max-margin', () => {
  const head = (read(PAGES.home).match(/<head>[\s\S]*?<\/head>/) || [''])[0];
  assert.match(head, /classList\.add\('embedded'\)/);
  assert.match(head, /location\.replace\(location\.origin\+'\/#max-margin'\)/);
});

test('R7b Aufbau wie die Archiv-Seite: sitenav, header, meta-row, footer', () => {
  const html = read(PAGES.home);
  const nav = (html.match(/<div class="sitenav">[\s\S]*?<\/nav>\s*<\/div>/) || [''])[0];
  assert.ok(nav, 'div.sitenav fehlt');
  assert.match(nav, /<a class="back" href="https:\/\/studio\.luport\.de\/"/);
  assert.match(nav, /<a class="brand" href="https:\/\/luport\.de\/"[^>]*>.*Luport<\/a>/);
  assert.match(nav, /<nav class="crumbs" aria-label="Breadcrumb">/); // Luport / Studio / Max Margin (tests\/breadcrumb.test.mjs)
  const header = (html.match(/<header>[\s\S]*?<\/header>/) || [''])[0];
  assert.match(header, /<p class="eyebrow">YouTube · @maxmarginexplains<\/p>/);
  assert.match(header, /class="langtoggle"[\s\S]*data-set-lang="de"[\s\S]*data-set-lang="en"/);
  assert.match(header, /<h1 class="hero">Max <span class="accent">Margin<\/span><\/h1>/);
  assert.match(header, /<p class="hero-sub">Behind every price tag is a business model\.<\/p>/);
  assert.match(header, /<div class="meta-row">[\s\S]*class="tag"/);
  assert.match(html, /<a class="ytlink" href="https:\/\/www\.youtube\.com\/@maxmarginexplains"/);
  assert.match(html, /<p class="note">/);
});

test('R8 alle internen Links zeigen auf Vorhandenes, nur relative Pfade', () => {
  const html = read(PAGES.home);
  const ids = new Set(attrs(html, 'id'));
  for (const v of [...attrs(html, 'href'), ...attrs(html, 'src')]) {
    if (/^(https?:|mailto:|tel:)/.test(v) || v === DATENSCHUTZ) continue;
    assert.ok(!v.startsWith('/'), `absoluter Pfad ${v} (Project Page braucht relative Pfade)`);
    const [path, hash] = v.split('#');
    if (!path) { assert.ok(ids.has(hash), `Anker #${hash} fehlt`); continue; }
    let target = resolve(ROOT, path);
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html');
    assert.ok(existsSync(target), `Ziel fehlt ${v}`);
  }
});

test('R9 mobil lesbar: viewport und lang', () => {
  const html = read(PAGES.home);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(html, /<html lang="de"/);
});

// Inhalt aus dem Kanal (Beschreibung, Banner) und Kanalfarben, Stand 21.12.2026
const mainOf = (html) => (html.match(/<main>[\s\S]*?<\/main>/) || [''])[0];
const langText = (html, l) =>
  [...html.matchAll(new RegExp(`<([a-z0-9]+)[^>]*data-lang="${l}"[^>]*>([\\s\\S]*?)<\\/\\1>`, 'g'))].map((m) => textOf(m[2])).join(' ');

test('R12 Inhalt: mindestens 600 Zeichen Text je Sprache im Hauptteil, mit Abschnitten', () => {
  const m = mainOf(read(PAGES.home));
  for (const l of ['de', 'en']) assert.ok(langText(m, l).length >= 600, `${l}: zu wenig Text (${langText(m, l).length})`);
  assert.ok((m.match(/<h2/g) || []).length >= 2, 'mindestens zwei Zwischenüberschriften');
  const t = textOf(m);
  for (const s of ['follow the money', 'Behind every price tag is a business model', 'no financial advice', 'fact-checked'])
    assert.ok(t.toLowerCase().includes(s.toLowerCase()), `Kanaltext fehlt: ${s}`);
});

test('R13 Kanalbanner lokal, mit Maßen und alt in DE und EN, kein iframe im HTML', () => {
  const html = read(PAGES.home);
  const img = (html.match(/<img[^>]*src="media\/channel-banner\.jpg"[^>]*>/) || [''])[0];
  assert.ok(img, 'Banner-Bild fehlt');
  assert.ok(existsSync(join(ROOT, 'media/channel-banner.jpg')), 'media/channel-banner.jpg fehlt');
  assert.match(img, /width="\d+" height="\d+"/);
  assert.match(img, /data-alt-de="[^"]+"/);
  assert.match(img, /data-alt-en="[^"]+"/);
  assert.doesNotMatch(html, /<iframe/i);
});

test('R14 Akzentfarben aus dem Kanal-Branding (Gold #ffc63a, Creme #f0ede3)', () => {
  const css = read('css/style.css');
  assert.match(css, /--neon:#ffc63a;/);
  assert.match(css, /--neon-2:#f0ede3;/);
  assert.match(css, /--signal:#ffc63a;/);
});

test('YouTube-Buttons (a.ytlink) mit Inline-SVG-Icon, aria-hidden, ohne externen Request', () => {
  const page = readFileSync(join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'index.html'), 'utf8');
  const links = [...page.matchAll(/<a class="ytlink"[^>]*>([\s\S]*?)<\/a>/g)];
  assert.ok(links.length >= 2, 'mindestens zwei YouTube-Buttons');
  for (const [, inner] of links) {
    assert.match(inner, /^\s*<svg class="yticon" viewBox="0 0 24 24" aria-hidden="true"[^>]*>[\s\S]*?<\/svg>/, 'Icon fehlt');
    assert.doesNotMatch(inner, /<use|href=|src=/, 'Icon lädt etwas nach');
  }
});

test('kein alter Datenschutz-Link (Studio-Erklärung entfernt)', () => {
  for (const p of ['index.html', 'README.md']) assert.ok(!read(p).includes('studio.luport.de/privacy'), p);
});
