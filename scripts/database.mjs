// Runs during deployment: finds the bakery's database, creates it the first time, and brings its tables up to date.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const name = 'dessertdelights';
const wrangler = (...args) => execFileSync('npx', ['wrangler', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const find = () => { const out = wrangler('d1', 'list', '--json'); return JSON.parse(out.slice(out.indexOf('['))).find((d) => d.name === name)?.uuid; };
let id;
try { id = find(); if (!id) { wrangler('d1', 'create', name); id = find(); } } catch {
  console.log('::error::The Cloudflare token cannot use the database yet. Add the permission "Account, D1, Edit" to it. The live site is unchanged.');
  process.exit(1);
}
if (!/^[0-9a-f-]{36}$/.test(id ?? '')) throw new Error('The database id is missing.');
writeFileSync('wrangler.jsonc', readFileSync('wrangler.jsonc', 'utf8').replace('"database_id": "local"', `"database_id": "${id}"`));
console.log(wrangler('d1', 'migrations', 'apply', name, '--remote'));
