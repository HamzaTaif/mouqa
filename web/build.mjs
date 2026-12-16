import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = resolve(fileURLToPath(new URL('./', import.meta.url)));
const assetsRoot = resolve(webRoot, '../assets');
const presentationSrc = resolve(webRoot, '../Mauqa-3D.html');
const outDir = resolve(webRoot, 'public');

const clientFiles = [
  'index.html',
  'styles.css',
  'app.js',
  'viewers.js',
  'opportunities.js',
  'pip.js',
  'points.json',
  'portable.js',
  'feed.js',
  'agents/finder.js',
  'agents/scam.js',
  'agents/agent.js',
];

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

for (const rel of clientFiles) {
  const src = resolve(webRoot, rel);
  const dst = resolve(outDir, rel);
  await mkdir(dirname(dst), { recursive: true });
  if (['index.html', 'styles.css', 'app.js'].includes(rel)) {
    const content = await readFile(src, 'utf8');
    await writeFile(dst, content.replaceAll('../assets/', './assets/'), 'utf8');
  } else {
    await cp(src, dst);
  }
}

await cp(assetsRoot, resolve(outDir, 'assets'), { recursive: true });
await cp(presentationSrc, resolve(outDir, 'presentation.html'));
console.log('Built Vercel public output at', outDir);
