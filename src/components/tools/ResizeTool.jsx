import { useState, useEffect } from 'react';
import { Maximize2 } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { resizeImage, loadImage } from '../../utils/imageUtils';
import imageCompression from 'browser-image-compression';

export default function ResizeTool() {
  const { processedUrl, pushHistory, startProcessing, stopProcessing, isProcessing, showNotification } = useAppStore();

  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [keepAspect, setKeepAspect] = useState(true);
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const [compQuality, setCompQuality] = useState(0.82);
  const [compFormat, setCompFormat] = useState('image/jpeg');
  const [originalSize, setOriginalSize] = useState('');

  useEffect(() => {
    if (!processedUrl) return;
    loadImage(processedUrl).then(img => {
      setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      setWidth(String(img.naturalWidth));
      setHeight(String(img.naturalHeight));
    });
    // estimate size
    fetch(processedUrl).then(r => r.blob()).then(b => setOriginalSize((b.size / 1024).toFixed(0) + ' KB'));
  }, [processedUrl]);

  const handleWidthChange = (v) => {
    setWidth(v);
    if (keepAspect && naturalSize.w) {
      const ratio = naturalSize.h / naturalSize.w;
      setHeight(String(Math.round(Number(v) * ratio)));
    }
  };

  const handleHeightChange = (v) => {
    setHeight(v);
    if (keepAspect && naturalSize.h) {
      const ratio = naturalSize.w / naturalSize.h;
      setWidth(String(Math.round(Number(v) * ratio)));
    }
  };

  const handleResize = async () => {
    if (!processedUrl || isProcessing) return;
    const w = parseInt(width);
    const h = parseInt(height);
    if (!w || !h || w < 1 || h < 1) {
      showNotification('error', 'Enter valid width and height');
      return;
    }
    startProcessing('Resizing…');
    try {
      const url = await resizeImage(processedUrl, w, h, false);
      pushHistory(url);
      showNotification('success', `Resized to ${w}×${h}`);
    } catch {
      showNotification('error', 'Resize failed');
    }
    stopProcessing();
  };

  const handleCompress = async () => {
    if (!processedUrl || isProcessing) return;
    startProcessing('Compressing…');
    try {
      const res = await fetch(processedUrl);
      const blob = await res.blob();
      const file = new File([blob], 'image', { type: blob.type });
      const compressed = await imageCompression(file, {
        maxSizeMB: 2,
        initialQuality: compQuality,
        fileType: compFormat,
        useWebWorker: true,
      });
      const url = URL.createObjectURL(compressed);
      pushHistory(url);
      const newSize = (compressed.size / 1024).toFixed(0) + ' KB';
      showNotification('success', `Compressed → ${newSize}`);
    } catch {
      showNotification('error', 'Compression failed');
    }
    stopProcessing();
  };

  return (
    <div className="space-y-6">
      {/* Resize section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Maximize2 className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-bold text-white">Resize</h2>
          {naturalSize.w > 0 && <span className="ml-auto text-xs text-slate-500">{naturalSize.w}×{naturalSize.h}</span>}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Width (px)</label>
            <input
              type="number" value={width} onChange={e => handleWidthChange(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="Width"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Height (px)</label>
            <input
              type="number" value={height} onChange={e => handleHeightChange(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="Height"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer">
          <input type="checkbox" checked={keepAspect} onChange={e => setKeepAspect(e.target.checked)}
            className="w-4 h-4 rounded accent-blue-500"
          />
          Lock aspect ratio
        </label>

        {/* Quick presets */}
        <div className="space-y-1.5">
          <p className="text-xs text-slate-500 font-medium">Presets</p>
          <div className="grid grid-cols-3 gap-1.5">
            {[['HD', 1280, 720], ['FHD', 1920, 1080], ['4K', 3840, 2160], ['Instagram', 1080, 1080], ['Twitter', 1200, 628], ['Thumb', 300, 300]].map(([name, w, h]) => (
              <button key={name} onClick={() => { setWidth(String(w)); setHeight(String(h)); setKeepAspect(false); }}
                className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition-colors border border-slate-700 font-medium">
                {name}
              </button>
            ))}
          </div>
        </div>

        <button onClick={handleResize} disabled={isProcessing}
          className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors disabled:opacity-50">
          Resize Image
        </button>
      </div>

      <hr className="border-slate-800" />

      {/* Compress section */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-white">Compress</h2>
        {originalSize && <p className="text-xs text-slate-500">Current size: <span className="text-slate-300">{originalSize}</span></p>}

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Quality</span>
            <span className="text-slate-300 font-mono">{Math.round(compQuality * 100)}%</span>
          </div>
          <input type="range" min="0.1" max="1" step="0.05" value={compQuality}
            onChange={e => setCompQuality(Number(e.target.value))}
            className="w-full h-1.5 appearance-none bg-slate-700 rounded-full accent-blue-500 cursor-pointer" />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs text-slate-400 font-medium">Output Format</p>
          <div className="grid grid-cols-3 gap-1.5">
            {['image/jpeg', 'image/png', 'image/webp'].map(fmt => (
              <button key={fmt} onClick={() => setCompFormat(fmt)}
                className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${compFormat === fmt ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'}`}>
                {fmt.split('/')[1].toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <button onClick={handleCompress} disabled={isProcessing}
          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors disabled:opacity-50">
          Compress & Convert
        </button>
      </div>
    </div>
  );
}
