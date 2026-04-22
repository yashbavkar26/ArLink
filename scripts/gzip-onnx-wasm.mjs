import { readdir, readFile, writeFile, unlink, stat } from 'node:fs/promises';
import { join, resolve, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const projectRoot = process.cwd();
const wasmDir = resolve(projectRoot, 'dist', 'wasm');

async function run() {
  let wasmFiles = [];
  try {
    wasmFiles = await findWasmFiles(wasmDir);
  } catch {
    console.log('[gzip-onnx-wasm] No dist/wasm directory found. Skipping.');
    return;
  }

  if (!wasmFiles.length) {
    console.log('[gzip-onnx-wasm] No .wasm files found. Skipping.');
    return;
  }

  for (const wasmPath of wasmFiles) {
    const wasmFile = relative(wasmDir, wasmPath).replaceAll('\\', '/');
    const gzPath = `${wasmPath}.gz`;

    const data = await readFile(wasmPath);
    const gzData = gzipSync(data, { level: 9 });
    await writeFile(gzPath, gzData);

    const [before, after] = await Promise.all([stat(wasmPath), stat(gzPath)]);
    await unlink(wasmPath);

    const beforeMb = (before.size / 1024 / 1024).toFixed(2);
    const afterMb = (after.size / 1024 / 1024).toFixed(2);
    console.log(`[gzip-onnx-wasm] ${wasmFile}: ${beforeMb} MB -> ${afterMb} MB`);
  }

  await removeBundledOnnxWasm();
  console.log('[gzip-onnx-wasm] Finished compressing ONNX WASM files.');
}

async function findWasmFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await findWasmFiles(fullPath));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith('.wasm')) {
      files.push(fullPath);
    }
  }

  return files;
}

async function removeBundledOnnxWasm() {
  const assetsDir = resolve(projectRoot, 'dist', 'assets');
  let entries = [];

  try {
    entries = await readdir(assetsDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (!entry.isFile()) {
      continue;
    }

    const file = entry.name;
    if (!file.startsWith('ort-wasm') || !file.endsWith('.wasm')) {
      continue;
    }

    const filePath = join(assetsDir, file);
    await unlink(filePath);
    console.log(`[gzip-onnx-wasm] Removed bundled asset ${file}`);
  }
}

run().catch((error) => {
  console.error('[gzip-onnx-wasm] Failed:', error);
  process.exit(1);
});
