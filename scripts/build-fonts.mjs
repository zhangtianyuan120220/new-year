/**
 * Build tiny, self-hosted font subsets for LUMEN 2027.
 *
 * Usage: node scripts/build-fonts.mjs
 * Outputs: assets/fonts/*.woff2 and assets/css/fonts.css
 *
 * We scan every character that might be rendered (HTML, CSS, JS content) and ask
 * Google Fonts for exact text subsets. This keeps the cinematic typography
 * dependable in mainland China without a third-party font CDN at runtime.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const fontsDir = path.join(root, 'assets', 'fonts');
const cssOut = path.join(root, 'assets', 'css', 'fonts.css');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const listFiles = async (dir, ext) => (await fs.readdir(path.join(root, dir)))
  .filter(name => name.endsWith(ext))
  .sort()
  .map(name => `${dir}/${name}`);
const SOURCE_FILES = [
  'index.html',
  'scripts/cover.html',
  ...(await listFiles('assets/css', '.css')),
  ...(await listFiles('assets/js', '.js'))
];
const EXTRA_LATIN = '·—–‘’“”…©®™';
const CHUNK_SIZE_CJK = 230;
const CHUNK_SIZE_LATIN = 170;

function uniqueChars(text, latinOnly = false) {
  const found = new Set();
  for (const ch of Array.from(text)) {
    const cp = ch.codePointAt(0);
    if (cp < 0x20 || cp === 0x7f || cp === 0xfeff) continue;
    if (latinOnly) {
      if ((cp >= 0x20 && cp <= 0x7e) || EXTRA_LATIN.includes(ch)) found.add(ch);
    } else {
      found.add(ch);
    }
  }
  return found;
}

function chunkChars(chars, size) {
  const sorted = Array.from(chars).sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
  const chunks = [];
  for (let i = 0; i < sorted.length; i += size) chunks.push(sorted.slice(i, i + size).join(''));
  return chunks;
}

async function fetchWithRetry(url, asText = true) {
  let lastError;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': UA } });
      if (response.status === 429 || response.status >= 500) throw new Error(`HTTP ${response.status}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return asText ? await response.text() : Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;
      if (attempt < 4) await new Promise(resolve => setTimeout(resolve, 700 * attempt));
    }
  }
  throw new Error(`Could not fetch ${url}: ${lastError.message}`);
}

function parseFaces(css) {
  const faces = [];
  const blocks = css.match(/@font-face\s*\{[^}]*\}/g) || [];
  for (const block of blocks) {
    const get = (name) => {
      const match = block.match(new RegExp(`(?:^|[;\\s])${name}\\s*:\\s*([^;]+);`));
      return match ? match[1].trim() : '';
    };
    const src = get('src');
    const urlMatch = src.match(/url\((['"]?)([^)'"]+)\1\)/);
    if (!urlMatch) continue;
    faces.push({
      family: get('font-family').replace(/^['"]|['"]$/g, ''),
      style: get('font-style') || 'normal',
      weight: get('font-weight') || '400',
      stretch: get('font-stretch') || '',
      display: get('font-display') || 'swap',
      unicodeRange: get('unicode-range'),
      url: urlMatch[2]
    });
  }
  return faces;
}

const FAMILIES = [
  { name: 'Noto Serif SC', prefix: 'noto-serif-sc', query: 'Noto+Serif+SC:wght@400;500;600', latinOnly: false },
  { name: 'Noto Sans SC', prefix: 'noto-sans-sc', query: 'Noto+Sans+SC:wght@400;500', latinOnly: false },
  { name: 'Cormorant Garamond', prefix: 'cormorant-garamond', query: 'Cormorant+Garamond:ital,wght@0,400;0,500;1,400', latinOnly: true },
  { name: 'Manrope', prefix: 'manrope', query: 'Manrope:wght@400;500;600', latinOnly: true }
];

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  const workers = new Array(Math.min(limit, items.length)).fill(0).map(async () => {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      results[index] = await fn(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

async function main() {
  const sources = await Promise.all(SOURCE_FILES.map(file => fs.readFile(path.join(root, file), 'utf8')));
  const allText = sources.join('\n');
  const allChars = uniqueChars(allText, false);
  const latinChars = uniqueChars(allText, true);
  const cjkChunks = chunkChars(allChars, CHUNK_SIZE_CJK);
  const latinChunks = chunkChars(latinChars, CHUNK_SIZE_LATIN);

  console.log(`Scanned ${SOURCE_FILES.length} files: ${allChars.size} unique characters, ${cjkChunks.length} CJK chunks, ${latinChunks.length} Latin chunks.`);

  await fs.mkdir(fontsDir, { recursive: true });
  // Keep the OFL license texts in assets/fonts/licenses/ — replace only the
  // generated font files so chunks can shrink as well as grow.
  for (const name of await fs.readdir(fontsDir)) {
    if (name.endsWith('.woff2')) await fs.rm(path.join(fontsDir, name), { force: true });
  }
  await fs.mkdir(path.dirname(cssOut), { recursive: true });

  const jobs = [];
  for (const family of FAMILIES) {
    const chunks = family.latinOnly ? latinChunks : cjkChunks;
    chunks.forEach((chunk, chunkIndex) => jobs.push({ family, chunk, chunkIndex }));
  }

  // Google serves one variable-font file for every requested weight of these
  // families. Collect all faces first, then download each unique URL once and
  // point every weight descriptor at that same self-hosted file.
  const taskResults = await mapLimit(jobs, 2, async ({ family, chunk, chunkIndex }) => {
    const url = `https://fonts.googleapis.com/css2?family=${family.query}&display=swap&text=${encodeURIComponent(chunk)}`;
    const css = await fetchWithRetry(url);
    const faces = parseFaces(css);
    if (!faces.length) throw new Error(`No @font-face blocks returned for ${family.name} chunk ${chunkIndex + 1}`);
    return faces.map(face => ({
      ...face,
      familyOrder: FAMILIES.findIndex(item => item.name === family.name),
      chunkIndex
    }));
  });

  const faces = taskResults.flat().sort((a, b) => {
    if (a.familyOrder !== b.familyOrder) return a.familyOrder - b.familyOrder;
    if (a.chunkIndex !== b.chunkIndex) return a.chunkIndex - b.chunkIndex;
    if (a.style !== b.style) return a.style === 'normal' ? -1 : 1;
    return (parseInt(a.weight, 10) || 0) - (parseInt(b.weight, 10) || 0);
  });

  const fileByUrl = new Map();
  const usedNames = new Set();
  const downloads = [];
  for (const face of faces) {
    if (fileByUrl.has(face.url)) {
      face.file = fileByUrl.get(face.url);
      continue;
    }
    const family = FAMILIES[face.familyOrder];
    const styleToken = face.style === 'italic' ? 'italic' : 'normal';
    let base = `${family.prefix}-${styleToken}-${face.chunkIndex + 1}`;
    let name = `${base}.woff2`;
    if (usedNames.has(name)) {
      let n = 2;
      while (usedNames.has(`${base}-${n}.woff2`)) n++;
      name = `${base}-${n}.woff2`;
    }
    usedNames.add(name);
    fileByUrl.set(face.url, name);
    face.file = name;
    downloads.push({ name, url: face.url, family: family.name, chunkIndex: face.chunkIndex });
  }

  console.log(`Downloading ${downloads.length} unique variable font files for ${faces.length} font faces…`);
  await mapLimit(downloads, 3, async (item) => {
    const buffer = await fetchWithRetry(item.url, false);
    if (buffer.length < 500) throw new Error(`Unexpectedly small font ${item.name} (${buffer.length} bytes)`);
    await fs.writeFile(path.join(fontsDir, item.name), buffer);
    item.bytes = buffer.length;
    console.log(`✓ ${item.name} — ${buffer.length} bytes`);
  });
  for (const face of faces) {
    const item = downloads.find(download => download.name === face.file);
    face.bytes = item ? item.bytes : 0;
  }

  const cssLines = [
    '/* LUMEN 2027 · 光启新元 — self-hosted Google Fonts subsets',
    '   Generated by scripts/build-fonts.mjs. Do not edit by hand. */',
    ''
  ];
  for (const face of faces) {
    cssLines.push('@font-face {');
    cssLines.push(`  font-family: '${face.family}';`);
    cssLines.push(`  font-style: ${face.style};`);
    cssLines.push(`  font-weight: ${face.weight};`);
    if (face.stretch) cssLines.push(`  font-stretch: ${face.stretch};`);
    cssLines.push(`  font-display: ${face.display};`);
    cssLines.push(`  src: url('../fonts/${face.file}') format('woff2');`);
    if (face.unicodeRange) cssLines.push(`  unicode-range: ${face.unicodeRange};`);
    cssLines.push('}');
    cssLines.push('');
  }
  await fs.writeFile(cssOut, cssLines.join('\n'), 'utf8');

  const totalBytes = downloads.reduce((sum, download) => sum + download.bytes, 0);
  const preloadFile = path.join(fontsDir, 'noto-serif-sc-normal-1.woff2');
  try {
    await fs.access(preloadFile);
    console.log('✓ Preload file exists: noto-serif-sc-normal-1.woff2');
  } catch {
    console.warn('! WARNING: index.html preloads noto-serif-sc-normal-1.woff2 but it was not generated.');
  }
  console.log(`Done: ${downloads.length} woff2 files for ${faces.length} font faces, ${(totalBytes / 1024).toFixed(1)} KiB; CSS at assets/css/fonts.css`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
