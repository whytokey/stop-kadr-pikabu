#!/usr/bin/env node
/**
 * Сборка датасета «Актёр».
 *
 *  1) Списки актёров: tools/data-ru.js, tools/data-world.js, tools/data-series.js.
 *  2) Статья Википедии -> портрет (pageimages/original), при отсутствии — P18 из Викисклада.
 *  3) Локальный ресайз до 720px в photos/.
 *  4) Результат: data/actors.json + data/actors.js (window.ACTORS).
 *
 * Запуск: node tools/build-dataset.mjs [--cached-only] [--force]
 */
import { writeFile, readFile, mkdir, stat, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RU } from './data-ru.js';
import { WORLD } from './data-world.js';
import { SERIES } from './data-series.js';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PHOTOS = path.join(ROOT, 'photos');
const DATA = path.join(ROOT, 'data');
const FORCE = process.argv.includes('--force');
const CACHED_ONLY = process.argv.includes('--cached-only');

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const API_DELAY = 2500;
const DL_DELAY = 400;

const ADJ = {
  'Россия': 'российский', 'СССР': 'советский', 'США': 'американский',
  'Великобритания': 'британский', 'Франция': 'французский', 'Италия': 'итальянский',
  'Германия': 'немецкий', 'Испания': 'испанский', 'Швеция': 'шведский',
  'Австралия': 'австралийский', 'Япония': 'японский', 'Индия': 'индийский',
  'Дания': 'датский', 'Канада': 'канадский', 'Нидерланды': 'нидерландский',
  'Гонконг': 'гонконгский', 'Китай': 'китайский', 'Южная Корея': 'южнокорейский',
  'Австрия': 'австрийский', 'Мексика': 'мексиканский', 'Бельгия': 'бельгийский',
  'Новая Зеландия': 'новозеландский', 'Ирландия': 'ирландский', 'Германия ': 'немецкий',
};

const raw = [...RU, ...WORLD, ...SERIES]
  .filter(r => r && r[1] && r[3] && r[3] !== 'x' && r[8] !== 'x' && !r[7].includes('none') && r[4] > 1800)
  .map(r => ({
    slug: r[0], name: r[1], wiki: r[2], wikiTitle: r[3], year: r[4],
    country: r[5], tier: r[6], roles: r[7], fact: r[8], role: r[9] || null,
    // Варианты заголовка: сначала точное название статьи, потом «Имя Фамилия».
    candidates: r[2] === 'ru'
      ? [r[3], r[1], r[3].split(', ').reverse().join(' ')]
      : [r[3]],
  }));

const sleep = ms => new Promise(r => setTimeout(r, ms));

function buildHints(a) {
  const adj = ADJ[a.country] || a.country;
  const role = a.role || 'актёр';
  const h = [];
  h.push({ text: `${adj[0].toUpperCase()}${adj.slice(1)} ${role}, ${a.year} год рождения`, cost: 20 });
  if (a.roles[0]) h.push({ text: `Известен по роли в «${a.roles[0]}»`, cost: 30 });
  if (a.roles[1]) h.push({ text: `Также известен по роли в «${a.roles[1]}»`, cost: 50 });
  else if (a.fact) h.push({ text: a.fact, cost: 50 });
  h.push({ text: `Имя: ${maskName(a.name)}`, cost: 70 });
  return h;
}
function maskName(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0] + '•'.repeat(Math.max(2, parts[0].length - 1));
  return parts[0][0] + ' ' + parts[parts.length - 1].replace(/[^\p{L}]/gu, '•');
}

let lastCall = 0;
async function curlText(url) {
  const { stdout } = await execFileAsync('curl', ['-s', '--compressed', '-A', UA, '--max-time', '60', url],
    { maxBuffer: 32 * 1024 * 1024 });
  return stdout;
}
async function api(url, tries = 6) {
  for (let attempt = 0; attempt < tries; attempt++) {
    const wait = API_DELAY - (Date.now() - lastCall);
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    try {
      const body = await curlText(url);
      if (body && body.trim().startsWith('{')) {
        const d = JSON.parse(body);
        if (d.error) { await sleep(4000 * (attempt + 1)); continue; }
        return d;
      }
    } catch (e) {}
    await sleep(3500 * (attempt + 1));
  }
  return null;
}

/** Батч заголовков -> Map(lookup -> {title, file, qid, enTitle}). */
async function fetchPages(lang, lookups) {
  const out = new Map();
  const CHUNK = 20;
  for (let i = 0; i < lookups.length; i += CHUNK) {
    const chunk = lookups.slice(i, i + CHUNK);
    const params = new URLSearchParams({
      action: 'query', titles: chunk.join('|'),
      prop: 'pageimages|pageprops|langlinks',
      piprop: 'original', ppprop: 'wikibase_item', lllang: 'en',
      redirects: '1', format: 'json', formatversion: '2',
    });
    const data = await api(`https://${lang}.wikipedia.org/w/api.php?${params}`);
    if (!data || !data.query) { console.log('  ! пропущен чанк', lang, i); continue; }
    const map = new Map();
    for (const n of data.query.normalized || []) map.set(n.to, n.from);
    for (const r of data.query.redirects || []) map.set(r.to, r.from);
    for (const p of data.query.pages || []) {
      if (p.missing) continue;
      const key = map.get(p.title) || p.title;
      const en = (p.langlinks || []).find(l => l.lang === 'en');
      const src = (p.original && p.original.source) || null;
      out.set(key, {
        title: p.title,
        file: src ? decodeURIComponent(src.split('/').pop().split('?')[0]) : null,
        src: src || null,
        qid: (p.pageprops && p.pageprops.wikibase_item) || null,
        enTitle: en ? en.title : null,
      });
    }
    console.log('  ' + Math.min(i + CHUNK, lookups.length) + '/' + lookups.length + ' страниц (' + lang + ')');
  }
  return out;
}

/** P18 из Викисклада для тех, у кого в статье нет картинки. */
async function fetchP18(qids) {
  const out = new Map();
  for (let i = 0; i < qids.length; i += 40) {
    const chunk = qids.slice(i, i + 40);
    const params = new URLSearchParams({
      action: 'wbgetentities', ids: chunk.join('|'), props: 'claims', format: 'json',
    });
    const data = await api(`https://www.wikidata.org/w/api.php?${params}`);
    for (const q of chunk) {
      const claims = data && data.entities && data.entities[q] && data.entities[q].claims;
      const p18 = claims && claims.P18 && claims.P18[0];
      const file = p18 && p18.mainsnak && p18.mainsnak.datavalue && p18.mainsnak.datavalue.value;
      if (file) out.set(q, file);
    }
    console.log('  P18 ' + Math.min(i + 40, qids.length) + '/' + qids.length);
  }
  return out;
}

/** Скачивание файла Викисклада + ресайз. */
async function downloadTo(slug, file, directUrl) {
  const out = path.join(PHOTOS, slug + '.jpg');
  const tmp = path.join(PHOTOS, '_tmp_' + slug + '.bin');
  const urls = [];
  if (directUrl) urls.push(directUrl);
  urls.push('https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=900');
  for (let attempt = 0; attempt < 4; attempt++) {
    const url = urls[attempt % urls.length];
    try {
      await execFileAsync('curl', ['-sL', '-A', UA, '--max-time', '120', '-o', tmp, url]);
    } catch (e) { await rm(tmp, { force: true }); return { ok: false, reason: 'curl' }; }
    let st = null;
    try { st = await stat(tmp); } catch (e) {}
    let isImage = false;
    if (st && st.size > 4000) {
      try {
        const { stdout } = await execFileAsync('file', ['-b', tmp]);
        isImage = /JPEG|PNG|WebP|image/i.test(stdout);
      } catch (e) {}
    }
    if (!isImage) { await rm(tmp, { force: true }); await sleep(4000 * (attempt + 1)); continue; }
    try {
      await execFileAsync('convert', [tmp, '-auto-orient', '-resize', '720x720>', '-strip', '-interlace', 'Plane', '-quality', '78', out]);
    } catch (e) { await rm(tmp, { force: true }); return { ok: false, reason: 'convert' }; }
    await rm(tmp, { force: true });
    st = await stat(out);
    if (st.size < 8000) { await rm(out, { force: true }); return { ok: false, reason: 'tiny' }; }
    return { ok: true, size: st.size };
  }
  return { ok: false, reason: 'rate-limited' };
}

async function main() {
  await mkdir(PHOTOS, { recursive: true });
  await mkdir(DATA, { recursive: true });

  const items = [];
  for (const a of raw) {
    const out = path.join(PHOTOS, a.slug + '.jpg');
    let cached = false;
    if (!FORCE) {
      try { const st = await stat(out); if (st.size > 12000) cached = true; } catch (e) {}
    }
    items.push({ a, cached });
  }
  const pending = CACHED_ONLY ? [] : items.filter(i => !i.cached);
  console.log('всего:', items.length, '| скачать:', pending.length, '| готово:', items.length - pending.length);

  const byLang = { ru: [], en: [] };
  for (const it of pending) it.a.candidates.forEach(c => byLang[it.a.wiki].push(c));

  console.log('=== статьи ru ===');
  const pagesRu = await fetchPages('ru', Array.from(new Set(byLang.ru)));
  console.log('=== статьи en ===');
  const pagesEn = await fetchPages('en', Array.from(new Set(byLang.en)));

  // Для русских актёров берём английскую статью, если в русской нет картинки.
  const enExtra = [];
  for (const it of pending) {
    if (it.a.wiki !== 'ru') continue;
    for (const c of it.a.candidates) {
      const p = pagesRu.get(c);
      if (p && p.enTitle && !p.file) { enExtra.push(p.enTitle); break; }
    }
  }
  let pagesEnRu = new Map();
  if (enExtra.length) {
    console.log('=== английские статьи для русских (' + enExtra.length + ') ===');
    pagesEnRu = await fetchPages('en', Array.from(new Set(enExtra)));
  }

  // P18 для тех, у кого картинка не нашлась.
  const qids = [];
  for (const it of pending) {
    for (const c of it.a.candidates) {
      const p = (it.a.wiki === 'ru' ? pagesRu : pagesEn).get(c);
      if (p && p.qid && !p.file) { qids.push(p.qid); break; }
    }
  }
  const p18 = qids.length ? await fetchP18(Array.from(new Set(qids))) : new Map();

  const ok = [], bad = [];
  for (const it of items) {
    const a = it.a;
    if (it.cached) {
      const st = await stat(path.join(PHOTOS, a.slug + '.jpg'));
      ok.push({ ...a, photo: 'photos/' + a.slug + '.jpg', bytes: st.size });
      continue;
    }
    let file = null, title = null, qid = null, srcUrl = null;
    const own = a.wiki === 'ru' ? pagesRu : pagesEn;
    for (const c of a.candidates) {
      const p = own.get(c);
      if (p) { title = p.title; qid = p.qid; if (p.file) { file = p.file; srcUrl = p.src; break; } }
    }
    if (!file && a.wiki === 'ru' && pagesEnRu.size) {
      for (const c of a.candidates) {
        const p = pagesRu.get(c);
        if (p && p.enTitle) {
          const ep = pagesEnRu.get(p.enTitle);
          if (ep && ep.file) { file = ep.file; srcUrl = ep.src; title = ep.title; break; }
        }
      }
    }
    if (!file && qid && p18.get(qid)) file = p18.get(qid);
    if (!file) {
      bad.push({ name: a.name, lookup: a.candidates[0], reason: 'no-image' });
      console.log('· ' + a.name + ' ✗ нет портрета');
      continue;
    }
    const r = await downloadTo(a.slug, file, srcUrl);
    if (r.ok) {
      ok.push({ ...a, photo: 'photos/' + a.slug + '.jpg', bytes: r.size, file });
      console.log('· ' + a.name + ' ✓ ' + Math.round(r.size / 1024) + ' КБ');
    } else {
      bad.push({ name: a.name, lookup: a.candidates[0], reason: r.reason });
      console.log('· ' + a.name + ' ✗ ' + r.reason);
    }
    await sleep(DL_DELAY);
  }

  const actors = ok.map(a => ({
    id: a.slug, name: a.name, photo: a.photo, year: a.year, country: a.country,
    tier: a.tier, roles: a.roles, fact: a.fact, hints: buildHints(a),
  }));

  const payload = { version: 1, updated: new Date().toISOString().slice(0, 10), count: actors.length, actors };
  await writeFile(path.join(DATA, 'actors.json'), JSON.stringify(payload, null, 1));
  await writeFile(path.join(DATA, 'actors.js'), 'window.ACTORS = ' + JSON.stringify(payload) + ';\n');
  await writeFile(path.join(DATA, 'failed.json'), JSON.stringify(bad, null, 1));
  // Исходные файлы Викисклада — источник для атрибуции (tools/build-credits.mjs).
  const srcPath = path.join(DATA, 'credits-source.json');
  let src = {};
  try { src = JSON.parse(await readFile(srcPath, 'utf8')); } catch (e) {}
  ok.forEach(a => { if (a.file) src[a.slug] = a.file; });
  await writeFile(srcPath, JSON.stringify(src, null, 1));

  const byTier = { 1: 0, 2: 0, 3: 0 };
  actors.forEach(a => byTier[a.tier]++);
  console.log('\n=== ИТОГ ===');
  console.log('готово:', actors.length, '| без портрета:', bad.length);
  console.log('по сложности:', JSON.stringify(byTier));
  console.log('провалы:', bad.map(b => b.name).join(', ') || 'нет');
}

main();
