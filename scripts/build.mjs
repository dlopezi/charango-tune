// Copia app/ a dist/ y prepara el service worker con la lista de archivos y la versión.
import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { join, relative } from 'node:path';

const SRC = 'app';
const OUT = 'dist';

function version() {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return Date.now().toString(36);
  }
}

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])),
  );
  return files.flat();
}

await rm(OUT, { recursive: true, force: true });
await cp(SRC, OUT, { recursive: true });

const assets = (await walk(OUT))
  .map((f) => './' + relative(OUT, f).split('\\').join('/'))
  .filter((f) => f !== './sw.js')
  .sort();

const swPath = join(OUT, 'sw.js');
const sw = (await readFile(swPath, 'utf8'))
  .replace('__BUILD__', version())
  .replace("/*__ASSETS__*/ ['./']", JSON.stringify(['./', ...assets]));
await writeFile(swPath, sw);
await writeFile(join(OUT, '.nojekyll'), '');

console.log(`dist/ listo: ${assets.length} archivos, versión ${version()}`);
