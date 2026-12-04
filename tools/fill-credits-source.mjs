#!/usr/bin/env node
/**
 * Дописывает в data/credits-source.json названия файлов Викисклада для актёров,
 * портреты которых скачивались до того, как появился этот файл.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RU } from './data-ru.js';
import { WORLD } from './data-world.js';
import { SERIES } from './data-series.js';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function api(url, tries = 8) {
  for (let i = 0; i < tries; i++) {
    try {
      const { stdout } = await execFileAsync('curl', ['-s', '--compressed', '-A', UA, '--max-time', '60', url], { maxBuffer: 32 * 1024 * 1024 });
      if (stdout && stdout.trim().startsWith('{')) {
        const d = JSON.parse(stdout);
        if (d.query) return d;
      }
    } catch (e) {}
    await sleep(3000 + i * 2500);
  }
  return null;
}

const raw = [...RU, ...WORLD, ...SERIES].filter(r => r && r[0] && r[3] && r[3] !== 'x');
const meta = new Map();
for (const r of raw) meta.set(r[0], { lang: r[2], title: r[3] });

const data = JSON.parse(await readFile(path.join(ROOT, 'data/actors.json'), 'utf8'));
const srcPath = path.join(ROOT, 'data/credits-source.json');
let src = {};
try { src = JSON.parse(await readFile(srcPath, 'utf8')); } catch (e) {}

const missing = data.actors.filter(a => !src[a.id]).map(a => ({ id: a.id, ...(meta.get(a.id) || {}) })).filter(a => a.title);
console.log('не хватает файла у', missing.length, 'актёров');

for (const lang of ['ru', 'en']) {
  const list = missing.filter(m => m.lang === lang);
  for (let i = 0; i < list.length; i += 15) {
    const chunk = list.slice(i, i + 15);
    const params = new URLSearchParams({
      action: 'query', titles: chunk.map(c => c.title).join('|'),
      prop: 'pageimages', piprop: 'original', redirects: '1', format: 'json', formatversion: '2',
    });
    const d = await api(`https://${lang}.wikipedia.org/w/api.php?${params}`);
    if (d && d.query) {
      const alias = new Map();
      for (const n of d.query.normalized || []) alias.set(n.to, n.from);
      for (const rr of d.query.redirects || []) alias.set(rr.to, rr.from);
      const pages = new Map((d.query.pages || []).map(p => [p.title, p]));
      for (const c of chunk) {
        const target = alias.get(c.title) || c.title;
        const p = pages.get(target);
        const srcUrl = p && p.original && p.original.source;
        if (srcUrl) src[c.id] = decodeURIComponent(srcUrl.split('/').pop().split('?')[0]);
      }
    }
    console.log('  ' + lang + ' ' + Math.min(i + 15, list.length) + '/' + list.length);
    await sleep(2500);
  }
}

await writeFile(srcPath, JSON.stringify(src, null, 1));
console.log('в credits-source.json:', Object.keys(src).length, 'записей');
