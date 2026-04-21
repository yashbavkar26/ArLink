/**
 * Image utility functions — all run client-side, no server calls.
 */

/** Load a URL into an HTMLImageElement */
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Draw image to off-screen canvas and return a Blob */
export async function canvasToBlob(canvas, mimeType = 'image/png', quality = 0.92) {
  return new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality));
}

/** Resize an image URL to target dimensions */
export async function resizeImage(url, width, height, keepAspect = true) {
  const img = await loadImage(url);
  let targetW = width;
  let targetH = height;

  if (keepAspect) {
    const ratio = img.naturalWidth / img.naturalHeight;
    if (width && !height) targetH = Math.round(width / ratio);
    else if (height && !width) targetW = Math.round(height * ratio);
    else {
      const scaleW = width / img.naturalWidth;
      const scaleH = height / img.naturalHeight;
      const scale = Math.min(scaleW, scaleH);
      targetW = Math.round(img.naturalWidth * scale);
      targetH = Math.round(img.naturalHeight * scale);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);
  const blob = await canvasToBlob(canvas, 'image/png');
  return URL.createObjectURL(blob);
}

/** Rotate image by degrees (90, 180, 270) */
export async function rotateImage(url, degrees) {
  const img = await loadImage(url);
  const rad = (degrees * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const newW = Math.round(img.naturalWidth * cos + img.naturalHeight * sin);
  const newH = Math.round(img.naturalWidth * sin + img.naturalHeight * cos);

  const canvas = document.createElement('canvas');
  canvas.width = newW;
  canvas.height = newH;
  const ctx = canvas.getContext('2d');
  ctx.translate(newW / 2, newH / 2);
  ctx.rotate(rad);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

  const blob = await canvasToBlob(canvas, 'image/png');
  return URL.createObjectURL(blob);
}

/** Flip image horizontally or vertically */
export async function flipImage(url, direction = 'horizontal') {
  const img = await loadImage(url);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');

  if (direction === 'horizontal') {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(0, canvas.height);
    ctx.scale(1, -1);
  }
  ctx.drawImage(img, 0, 0);

  const blob = await canvasToBlob(canvas, 'image/png');
  return URL.createObjectURL(blob);
}

/** Crop image to given rect (pixels) */
export async function cropImage(url, x, y, width, height) {
  const img = await loadImage(url);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, x, y, width, height, 0, 0, width, height);
  const blob = await canvasToBlob(canvas, 'image/png');
  return URL.createObjectURL(blob);
}

/** Get EXIF-like metadata from a File object (basic) */
export async function getImageMeta(file) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      resolve({
        fileName: file.name,
        fileSize: (file.size / 1024).toFixed(1) + ' KB',
        mimeType: file.type,
        width: img.naturalWidth,
        height: img.naturalHeight,
        aspectRatio: (img.naturalWidth / img.naturalHeight).toFixed(3),
        lastModified: new Date(file.lastModified).toLocaleString(),
      });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

/** Convert a blob URL to base64 data URL */
export async function blobUrlToBase64(blobUrl) {
  const res = await fetch(blobUrl);
  const blob = await res.blob();
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

/** Download a blob/data URL */
export function downloadUrl(url, filename) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
