#!/usr/bin/env node
/**
 * Атрибуция фотографий: автор и лицензия каждого файла Викисклада.
 *
 *  1) Берём список исходных файлов из data/credits-source.json (его пишет
 *     build-dataset.mjs) либо восстанавливаем по статье Википедии.
 *  2) Commons imageinfo -> extmetadata (Artist, LicenseShortName, LicenseUrl).
 *  3) Пишем data/credits.json и добавляем поле credit в датасет.
 *
 * Запуск: node tools/build-credits.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function api(url, tries = 9) {
  for (let i = 0; i < tries; i++) {
    try {
      const { stdout } = await execFileAsync('curl', ['-s', '--compressed', '-A', UA, '--max-time', '60', url], { maxBuffer: 32 * 1024 * 1024 });
      if (stdout && stdout.trim().startsWith('{')) {
        const d = JSON.parse(stdout);
        if (d.query || d.entities) return d;
      }
    } catch (e) {}
    await sleep(3000 + i * 2500);
  }
  return null;
}
const clean = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const srcPath = path.join(ROOT, 'data/credits-source.json');
let source = {};
try { source = JSON.parse(await readFile(srcPath, 'utf8')); } catch (e) {}
const files = [...new Set(Object.values(source).filter(Boolean))];
console.log('файлов для атрибуции:', files.length);

const meta = new Map();
for (let i = 0; i < files.length; i += 10) {
  const chunk = files.slice(i, i + 10);
  const params = new URLSearchParams({
    action: 'query', titles: chunk.map(f => 'File:' + f).join('|'),
    prop: 'imageinfo', iiprop: 'extmetadata|url', format: 'json', formatversion: '2',
  });
  const d = await api('https://commons.wikimedia.org/w/api.php?' + params);
  if (d && d.query) {
    for (const p of d.query.pages || []) {
      const ii = p.imageinfo && p.imageinfo[0];
      const em = (ii && ii.extmetadata) || {};
      // Ключ нормализуем: API возвращает название с пробелами вместо подчёркиваний.
      meta.set(decodeURIComponent((p.title || '').replace(/^File:/, '')).replace(/_/g, ' '), {
        author: clean(em.Artist && em.Artist.value) || '—',
        license: clean(em.LicenseShortName && em.LicenseShortName.value) || '—',
        licenseUrl: (em.LicenseUrl && em.LicenseUrl.value) || '',
        page: ii ? ii.descriptionurl : '',
      });
    }
  }
  console.log('  ' + Math.min(i + 10, files.length) + '/' + files.length);
  await sleep(2500);
}

const credits = {};
for (const [slug, file] of Object.entries(source)) {
  const m = file ? meta.get(file.replace(/_/g, ' ')) : null;
  credits[slug] = {
    file: file || null,
    author: m ? m.author : '—',
    license: m ? m.license : '—',
    licenseUrl: m ? m.licenseUrl : '',
    page: m ? m.page : '',
  };
}
await writeFile(path.join(ROOT, 'data/credits.json'), JSON.stringify(credits, null, 1));

// Добавляем credit в датасет, чтобы игра могла показать подпись под фото.
const dataPath = path.join(ROOT, 'data/actors.json');
const payload = JSON.parse(await readFile(dataPath, 'utf8'));
payload.actors = payload.actors.map(a => Object.assign({}, a, { credit: credits[a.id] || null }));
await writeFile(dataPath, JSON.stringify(payload, null, 1));
await writeFile(path.join(ROOT, 'data/actors.js'), 'window.ACTORS = ' + JSON.stringify(payload) + ';\n');

const found = Object.values(credits).filter(c => c.file && c.author !== '—').length;
console.log('записей:', Object.keys(credits).length, '| с автором и лицензией:', found);
