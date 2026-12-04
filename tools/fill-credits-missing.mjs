#!/usr/bin/env node
/**
 * Добирает атрибуцию для актёров, у которых её ещё нет:
 *   1) кандидаты — картинка из статьи ru, из статьи en (langlinks) и P18 из Викисклада;
 *   2) кто совпадает с нашим портретом (RMSE), тот и есть источник;
 *   3) лицензия и автор — с Commons API.
 */
import { readFile, writeFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const PHOTOS = path.join(ROOT, 'photos');
const TMP = path.join(ROOT, 'tools', '.tmp');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* Обычные имена: по «Фамилия, И.О.» статьи часто не находятся. */
const NAMES = {
  'mironov-andrey': 'Андрей Миронов',
  'abulov': 'Александр Абдулов',
  'tabakov': 'Олег Табаков',
  'leonov': 'Евгений Леонов',
  'nikulin': 'Юрий Никулин',
  'vitsin': 'Георгий Вицин',
  'kuravlev': 'Леонид Куравлёв',
  'zolotukhin': 'Валерий Золотухин',
  'dal': 'Олег Даль',
  'vitorgan': 'Максим Виторган',
  'pevцов': 'Дмитрий Певцов',
  'skobtseva': 'Ирина Скобцева',
};

async function api(url, tries = 7) {
  for (let i = 0; i < tries; i++) {
    try {
      const { stdout } = await execFileAsync('curl', ['-s', '--compressed', '-A', UA, '--max-time', '60', url], { maxBuffer: 32 * 1024 * 1024 });
      const s = String(stdout || '').trim();
      if (s.startsWith('{')) { const d = JSON.parse(s); if (d.query || d.entities) return d; }
    } catch (e) {}
    await sleep(4000 + i * 3000);
  }
  return null;
}
async function grab(url, out) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { stderr } = await execFileAsync('curl', ['-sL', '-A', UA, '--max-time', '120', '-o', out, '-w', '%{http_code}', url], { maxBuffer: 1024 });
      const code = String(stderr || '').trim().slice(-3);
      if (code === '429' || code === '503') { await sleep(9000 * (attempt + 1)); continue; }
      const { stdout } = await execFileAsync('file', ['-b', out]);
      if (/JPEG|PNG|WebP|image/i.test(stdout)) return true;
    } catch (e) {}
    await sleep(5000 * (attempt + 1));
  }
  return false;
}
async function rmse(a, b) {
  const ga = path.join(TMP, 'a.pgm');
  const gb = path.join(TMP, 'b.pgm');
  try {
    await execFileAsync('convert', [a, '-resize', '64x64!', '-colorspace', 'Gray', '-depth', '8', ga]);
    await execFileAsync('convert', [b, '-resize', '64x64!', '-colorspace', 'Gray', '-depth', '8', gb]);
    let stderr = '';
    try {
      const res = await execFileAsync('compare', ['-metric', 'RMSE', ga, gb, 'null:']);
      stderr = res.stderr || '';
    } catch (e) { stderr = (e && e.stderr) || ''; }
    const m = /\(([0-9.]+)\)/.exec(String(stderr)) || /([0-9.]+)/.exec(String(stderr));
    return m ? parseFloat(m[1]) : 999;
  } catch (e) { return 999; }
}

async function pageImage(lang, title) {
  const p = 'action=query&titles=' + encodeURIComponent(title) + '&prop=pageimages&piprop=original&redirects=1&format=json&formatversion=2';
  const d = await api('https://' + lang + '.wikipedia.org/w/api.php?' + p);
  const page = d && d.query && d.query.pages && d.query.pages[0];
  if (!page || page.missing || !page.original) return null;
  return page.original.source.split('?')[0];
}
async function langLink(title, lang) {
  const p = 'action=query&titles=' + encodeURIComponent(title) + '&prop=langlinks&lllang=' + lang + '&redirects=1&format=json&formatversion=2';
  const d = await api('https://ru.wikipedia.org/w/api.php?' + p);
  const page = d && d.query && d.query.pages && d.query.pages[0];
  const ll = page && page.langlinks && page.langlinks[0];
  return ll ? ll.title : null;
}

async function main() {
  const data = JSON.parse(await readFile(path.join(DATA, 'actors.json'), 'utf8'));
  const credits = JSON.parse(await readFile(path.join(DATA, 'credits.json'), 'utf8'));
  const src = JSON.parse(await readFile(path.join(DATA, 'credits-source.json'), 'utf8'));
  const ids = data.actors.filter(a => !credits[a.id] && NAMES[a.id]).map(a => a.id);
  console.log('добираем атрибуцию для:', ids.length, ids.join(', '));

  const best = {};
  for (const id of ids) {
    const name = NAMES[id];
    const cands = [];
    const ruUrl = await pageImage('ru', name);
    await sleep(1500);
    if (ruUrl) cands.push({ file: decodeURIComponent(ruUrl.split('/').pop()), url: ruUrl });
    const enTitle = await langLink(name, 'en');
    await sleep(1500);
    if (enTitle) {
      const enUrl = await pageImage('en', enTitle);
      await sleep(1500);
      if (enUrl) cands.push({ file: decodeURIComponent(enUrl.split('/').pop()), url: enUrl });
    }
    const ours = path.join(PHOTOS, id + '.jpg');
    let bestScore = 999, bestFile = null;
    for (const c of cands) {
      const tmp = path.join(TMP, 'cand.jpg');
      if (!await grab(c.url, tmp)) { console.log('  не скачался:', id, c.file); await sleep(1200); continue; }
      const score = await rmse(ours, tmp);
      console.log('  ' + id + ' | ' + c.file + ' | rmse=' + score.toFixed(4));
      if (score < bestScore) { bestScore = score; bestFile = c.file; }
      await rm(tmp, { force: true });
      await sleep(1500);
    }
    if (bestFile && bestScore < 0.2) { best[id] = { file: bestFile, score: bestScore }; src[id] = bestFile; }
    else console.log('  ! не найден источник для', id);
  }
  console.log('найдено:', Object.keys(best).length, '/', ids.length);

  for (const [id, b] of Object.entries(best)) {
    const p = 'action=query&titles=' + encodeURIComponent('File:' + b.file.replace(/ /g, '_')) + '&prop=imageinfo&iiprop=extmetadata%7Curl&format=json&formatversion=2';
    const d = await api('https://commons.wikimedia.org/w/api.php?' + p);
    const page = d && d.query && d.query.pages && d.query.pages[0];
    const info = page && page.imageinfo && page.imageinfo[0];
    if (info && info.extmetadata) {
      const m = info.extmetadata;
      const val = k => (m[k] && m[k].value ? String(m[k].value).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() : '');
      credits[id] = {
        file: b.file,
        author: val('Artist') || 'Wikimedia Commons',
        license: val('LicenseShortName') || 'Свободная лицензия',
        licenseUrl: val('LicenseUrl') || '',
        page: info.descriptionurl || ('https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(b.file)),
      };
      console.log('  + ' + id + ' → ' + credits[id].author + ' / ' + credits[id].license);
    }
    await sleep(2500);
  }

  await writeFile(path.join(DATA, 'credits.json'), JSON.stringify(credits, null, 1));
  await writeFile(path.join(DATA, 'credits-source.json'), JSON.stringify(src, null, 1));
  const payload = JSON.parse(await readFile(path.join(DATA, 'actors.json'), 'utf8'));
  payload.actors = payload.actors.map(a => ({ ...a, credit: credits[a.id] || null }));
  payload.updated = new Date().toISOString().slice(0, 10);
  await writeFile(path.join(DATA, 'actors.json'), JSON.stringify(payload, null, 1));
  await writeFile(path.join(DATA, 'actors.js'), 'window.ACTORS = ' + JSON.stringify(payload) + ';\n');
  console.log('атрибуций:', payload.actors.filter(a => a.credit).length + '/' + payload.actors.length);
}

main().catch(e => { console.error('ОШИБКА', e); process.exit(1); });
