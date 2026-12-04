#!/usr/bin/env node
/** Убирает запись актёра из списка tools/data-ru.js (ровно три строки). */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ID = process.argv[2];
const p = path.join(ROOT, 'tools', 'data-ru.js');
const lines = (await readFile(p, 'utf8')).split('\n');
const i = lines.findIndex(l => l.includes("'" + ID + "'"));
if (i < 0) { console.log('не найдено'); process.exit(0); }
const chunk = lines.slice(i, i + 3);
if (!/\],\s*$/.test(chunk[2])) { console.log('неожиданный формат записи, пропуск'); process.exit(1); }
lines.splice(i, 3);
await writeFile(p, lines.join('\n'));
console.log('удалено:\n' + chunk.join('\n'));
