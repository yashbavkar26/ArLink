import { gunzipSync } from 'fflate';

const WASM_CANDIDATES = [
  'ort-wasm-simd-threaded.wasm',
  'ort-wasm-simd-threaded.jsep.wasm',
];

let loadPromise = null;

async function gunzipBuffer(gzipArrayBuffer) {
  if (typeof DecompressionStream !== 'undefined') {
    const stream = new Blob([gzipArrayBuffer])
      .stream()
      .pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  }

  const bytes = gunzipSync(new Uint8Array(gzipArrayBuffer));
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

async function fetchWasmBytes(baseUrl, filename) {
  const gzipUrl = `${baseUrl}${filename}.gz`;
  const gzipRes = await fetch(gzipUrl);

  if (gzipRes.ok) {
    const gzipArrayBuffer = await gzipRes.arrayBuffer();
    return gunzipBuffer(gzipArrayBuffer);
  }

  const plainUrl = `${baseUrl}${filename}`;
  const plainRes = await fetch(plainUrl);
  if (plainRes.ok) {
    return plainRes.arrayBuffer();
  }

  throw new Error(`Could not fetch ${filename} or ${filename}.gz from ${baseUrl}`);
}

async function fetchFromAnyBase(baseUrls, filename) {
  let lastError = null;

  for (const baseUrl of baseUrls) {
    try {
      const bytes = await fetchWasmBytes(baseUrl, filename);
      return { bytes, baseUrl };
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error(`Could not fetch ${filename}`);
}

export async function ensureOnnxWasmReady(ort, onProgress = () => {}, onLog = () => {}) {
  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = (async () => {
    const base = import.meta.env.BASE_URL || '/';
    const root = base.replace(/\/?$/, '/');
    const baseUrls = [
      `${root}wasm/`,
      `${root}wasm/node_modules/onnxruntime-web/dist/`,
    ];
    const wasmPaths = {};

    onLog('Preparing ONNX runtime WASM assets...');

    for (let i = 0; i < WASM_CANDIDATES.length; i++) {
      const filename = WASM_CANDIDATES[i];
      const progress = 10 + Math.round(((i + 1) / WASM_CANDIDATES.length) * 25);
      onProgress(progress);
      onLog(`Downloading and unpacking ${filename}.gz ...`);

      const { bytes, baseUrl } = await fetchFromAnyBase(baseUrls, filename);
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/wasm' }));
      wasmPaths[filename] = blobUrl;
      onLog(`Loaded ${filename} from ${baseUrl}`);
    }

    ort.env.wasm.wasmPaths = wasmPaths;
    ort.env.wasm.numThreads = Math.max(1, Math.min(4, navigator.hardwareConcurrency || 1));

    onProgress(40);
    onLog('ONNX runtime WASM assets are ready.');
  })().catch((error) => {
    loadPromise = null;
    throw error;
  });

  return loadPromise;
}
