#!/usr/bin/env node
/** Для русских актёров ищет картинку через английскую статью (langlinks). */
import { readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RU } from './data-ru.js';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function api(url, tries = 8) {
  for (let i = 0; i < tries; i++) {
    try {
      const { stdout } = await execFileAsync('curl', ['-s', '--compressed', '-A', UA, '--max-time', '60', url], { maxBuffer: 32 * 1024 * 1024 });
      if (stdout && stdout.trim().startsWith('{')) { const d = JSON.parse(stdout); if (d.query) return d; }
    } catch (e) {}
    await sleep(3000 + i * 2500);
  }
  return null;
}

const meta = new Map(RU.map(r => [r[0], r[3]]));
const data = JSON.parse(await readFile(path.join(ROOT, 'data/actors.json'), 'utf8'));
const srcPath = path.join(ROOT, 'data/credits-source.json');
const src = JSON.parse(await readFile(srcPath, 'utf8'));
const missing = data.actors.filter(a => !src[a.id] && meta.has(a.id)).map(a => ({ id: a.id, title: meta.get(a.id) }));
console.log('русских без файла:', missing.length);

// 1) ru -> en заголовок
const enTitles = [];
for (const m of missing) {
  const params = new URLSearchParams({ action: 'query', titles: m.title, prop: 'langlinks', lllang: 'en', redirects: '1', format: 'json', formatversion: '2' });
  const d = await api('https://ru.wikipedia.org/w/api.php?' + params);
  const p = d && d.query && d.query.pages && d.query.pages[0];
  const en = p && p.langlinks && p.langlinks.find(l => l.lang === 'en');
  if (en) { m.en = en.title; enTitles.push(m); }
  else console.log('  без ang-статьи:', m.title);
  await sleep(2200);
}
// 2) картинка en-статьи
for (let i = 0; i < enTitles.length; i += 10) {
  const chunk = enTitles.slice(i, i + 10);
  const params = new URLSearchParams({ action: 'query', titles: chunk.map(c => c.en).join('|'), prop: 'pageimages', piprop: 'original', redirects: '1', format: 'json', formatversion: '2' });
  const d = await api('https://en.wikipedia.org/w/api.php?' + params);
  if (d && d.query) {
    const alias = new Map();
    for (const n of d.query.normalized || []) alias.set(n.to, n.from);
    for (const rr of d.query.redirects || []) alias.set(rr.to, rr.from);
    const pages = new Map((d.query.pages || []).map(p => [p.title, p]));
    for (const c of chunk) {
      const p = pages.get(alias.get(c.en) || c.en);
      const s = p && p.original && p.original.source;
      if (s) src[c.id] = decodeURIComponent(s.split('/').pop().split('?')[0]);
    }
  }
  console.log('  en ' + Math.min(i + 10, enTitles.length) + '/' + enTitles.length);
  await sleep(2500);
}
await writeFile(srcPath, JSON.stringify(src, null, 1));
console.log('в credits-source.json:', Object.keys(src).length);
