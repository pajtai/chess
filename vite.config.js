import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)]);
}

// Writes dist/sw.js from src/sw.js once the build is done, listing every built file for offline
// use. The version is the last commit's date plus a hash of the built files and the worker, so any change to
// the output makes browsers download the new version.
function offline() {
  let outDir;
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) { outDir = config.build.outDir; },
    closeBundle() {
      const files = listFiles(outDir)
        .map((f) => relative(outDir, f).split(sep).join('/'))
        .filter((f) => f !== 'sw.js' && !f.endsWith('.DS_Store'))
        .sort();
      const template = readFileSync('src/sw.js', 'utf8');
      const hash = createHash('sha256').update(template);
      for (const f of files) hash.update(f).update(readFileSync(join(outDir, f)));
      let date = '';
      try { date = execSync('git log -1 --date=format:%Y.%m.%d --format=%cd', { encoding: 'utf8' }).trim(); } catch {}
      const version = [date, hash.digest('hex').slice(0, 7)].filter(Boolean).join('-');
      const sw = template
        .replace('__VERSION__', version)
        .replace('__FILES__', JSON.stringify(files));
      writeFileSync(join(outDir, 'sw.js'), sw);
    },
  };
}

export default defineConfig({ plugins: [react(), offline()], base: './' });
