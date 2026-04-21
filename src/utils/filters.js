import { loadImage, canvasToBlob } from './imageUtils';

/**
 * Apply CSS-style filters via canvas.
 * All processing is client-side.
 */

const FILTERS = {
  grayscale: { filter: 'grayscale(100%)' },
  sepia: { filter: 'sepia(100%)' },
  invert: { filter: 'invert(100%)' },
  warm: { filter: 'sepia(40%) saturate(150%) brightness(105%)' },
  cool: { filter: 'hue-rotate(200deg) saturate(120%)' },
  vintage: { filter: 'sepia(50%) contrast(85%) brightness(90%) saturate(80%)' },
  vivid: { filter: 'saturate(180%) contrast(110%)' },
  fade: { filter: 'opacity(75%) brightness(120%) saturate(80%)' },
  noir: { filter: 'grayscale(100%) contrast(140%) brightness(85%)' },
};

export const FILTER_NAMES = Object.keys(FILTERS);

export async function applyFilter(url, filterName) {
  const img = await loadImage(url);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');

  const filterDef = FILTERS[filterName];
  if (filterDef) {
    ctx.filter = filterDef.filter;
  }

  ctx.drawImage(img, 0, 0);
  const blob = await canvasToBlob(canvas, 'image/png');
  return URL.createObjectURL(blob);
}

/** Adjust brightness, contrast, saturation via canvas filter */
export async function adjustImage(url, { brightness = 100, contrast = 100, saturation = 100, blur = 0, sharpen = 0 }) {
  const img = await loadImage(url);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');

  const blurVal = blur > 0 ? ` blur(${blur}px)` : '';
  ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)${blurVal}`;
  ctx.drawImage(img, 0, 0);

  // Sharpen using convolution
  if (sharpen > 0) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const sharpened = sharpenMatrix(imageData, sharpen / 10);
    ctx.putImageData(sharpened, 0, 0);
  }

  const blob = await canvasToBlob(canvas, 'image/png');
  return URL.createObjectURL(blob);
}

/** 3x3 sharpen kernel convolution */
function sharpenMatrix(imageData, strength) {
  const kernel = [
     0, -strength,         0,
    -strength, 1 + 4 * strength, -strength,
     0, -strength,         0,
  ];
  return convolve(imageData, kernel, 1);
}

function convolve(imageData, kernel, divisor = 1) {
  const { data, width, height } = imageData;
  const output = new Uint8ClampedArray(data.length);
  const kSize = Math.sqrt(kernel.length);
  const half = Math.floor(kSize / 2);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0;
      for (let ky = 0; ky < kSize; ky++) {
        for (let kx = 0; kx < kSize; kx++) {
          const px = Math.min(Math.max(x + kx - half, 0), width - 1);
          const py = Math.min(Math.max(y + ky - half, 0), height - 1);
          const idx = (py * width + px) * 4;
          const w = kernel[ky * kSize + kx];
          r += data[idx] * w;
          g += data[idx + 1] * w;
          b += data[idx + 2] * w;
        }
      }
      const i = (y * width + x) * 4;
      output[i]     = Math.min(Math.max(r / divisor, 0), 255);
      output[i + 1] = Math.min(Math.max(g / divisor, 0), 255);
      output[i + 2] = Math.min(Math.max(b / divisor, 0), 255);
      output[i + 3] = data[i + 3];
    }
  }

  return new ImageData(output, width, height);
}
