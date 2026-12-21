// Grundgerüst (Nutzer, 21.12.2026): Brotkrumen „Luport / Bereich / Projekt“, volle Textbreite
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const PAGES = [{"file": "index.html", "area": {"label": "Studio", "href": "https://studio.luport.de/"}, "here": "Max Margin"}];
const CSS = 'css/style.css';
const txt = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

for (const p of PAGES) {
  test(`Brotkrumen in ${p.file}: ${['Luport', p.area && p.area.label, typeof p.here === 'string' ? p.here : p.here.de].filter(Boolean).join(' / ')}`, () => {
    const html = read(p.file);
    const m = html.match(/<nav class="crumbs" aria-label="Breadcrumb">\s*<ol>([\s\S]*?)<\/ol>\s*<\/nav>/);
    assert.ok(m, 'nav.crumbs mit ol fehlt');
    const items = [...m[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => x[1].trim());
    assert.equal(items.length, p.area ? 3 : 2);
    assert.match(items[0], /^<a class="brand" href="https:\/\/luport\.de\/" target="_top"><span class="dot"><\/span> ?Luport<\/a>$/);
    let last = items[1];
    if (p.area) {
      assert.equal(items[1], `<a href="${p.area.href}" target="_top">${p.area.label}</a>`);
      last = items[2];
    }
    assert.match(last, /^<span aria-current="page">/);
    assert.doesNotMatch(last, /<a /);
    if (typeof p.here === 'string') assert.equal(txt(last), p.here);
    else {
      assert.ok(last.includes(`<span data-lang="de">${p.here.de}</span>`), 'DE');
      assert.ok(last.includes(`<span data-lang="en">${p.here.en}</span>`), 'EN');
    }
    const rest = html.replace(m[0], '');
    assert.doesNotMatch(rest, /<a class="brand"/, 'kein zweiter Rückweg neben den Brotkrumen');
    assert.doesNotMatch(rest, /class="crumb"/, 'keine alte Brotkrumen-Zeile');
  });
}

test('Brotkrumen-Stil und volle Textbreite (Textspalte 1048 px wie die Detailseiten)', () => {
  const css = read(CSS);
  assert.match(css, /\.crumbs ol\{display:flex/);
  assert.match(css, /\.crumbs li\+li::before\{content:"\/"/);
  assert.match(css, /\.crumbs li::before\{content:none\}/, 'globale Listenzeichen (›) nicht in den Brotkrumen');
  assert.match(css, /--maxw:1100px/);
  assert.match(css, /\.wrap\{max-width:var\(--maxw\);margin:0 auto;padding:0 26px\}/);
  assert.doesNotMatch(css, /max-width:720px/);
});
