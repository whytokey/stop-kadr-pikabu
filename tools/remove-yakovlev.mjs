#!/usr/bin/env node
/**
 * Убирает из датасета актёра, для которого в Викискладе нет свободного фото
 * (Леонид Яковлев): доступное изображение — портрет однофамильца, оперного
 * певца XIX века. Лучше без актёра, чем с чужим лицом.
 */
import { readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const ID = 'leonid-yakovlev';

// 1) Список актёров
const ruPath = path.join(ROOT, 'tools', 'data-ru.js');
let ru = await readFile(ruPath, 'utf8');
const re = new RegExp("\\n\\s*\\['" + ID + "'[^\\]]*\\n[^\\]]*\\n[^\\]]*\\],", 'm');
ru = ru.replace(re, '');
await writeFile(ruPath, ru);

// 2) Датасет
const payload = JSON.parse(await readFile(path.join(DATA, 'actors.json'), 'utf8'));
const before = payload.actors.length;
payload.actors = payload.actors.filter(a => a.id !== ID);
payload.count = payload.actors.length;
payload.updated = new Date().toISOString().slice(0, 10);
await writeFile(path.join(DATA, 'actors.json'), JSON.stringify(payload, null, 1));
await writeFile(path.join(DATA, 'actors.js'), 'window.ACTORS = ' + JSON.stringify(payload) + ';\n');

// 3) Атрибуция
for (const f of ['credits.json', 'credits-source.json']) {
  const p = path.join(DATA, f);
  const j = JSON.parse(await readFile(p, 'utf8'));
  delete j[ID];
  await writeFile(p, JSON.stringify(j, null, 1));
}

// 4) Файл портрета
await rm(path.join(ROOT, 'photos', ID + '.jpg'), { force: true });

console.log('актёров было:', before, '→ стало:', payload.actors.length);
