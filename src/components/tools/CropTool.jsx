import { useState, useEffect, useRef } from 'react';
import { Crop } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { cropImage, loadImage } from '../../utils/imageUtils';

export default function CropTool() {
  const { processedUrl, pushHistory, startProcessing, stopProcessing, isProcessing, showNotification } = useAppStore();

  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [crop, setCrop] = useState({ x: 0, y: 0, w: 100, h: 100 });
  const [unit, setUnit] = useState('px'); // 'px' or '%'

  useEffect(() => {
    if (!processedUrl) return;
    loadImage(processedUrl).then(img => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      setNatural({ w, h });
      setCrop({ x: 0, y: 0, w, h });
    });
  }, [processedUrl]);

  const setField = (key) => (e) => {
    const val = Number(e.target.value);
    setCrop(c => ({ ...c, [key]: val }));
  };

  const resolvedCrop = () => {
    if (unit === '%') {
      return {
        x: Math.round(natural.w * crop.x / 100),
        y: Math.round(natural.h * crop.y / 100),
        w: Math.round(natural.w * crop.w / 100),
        h: Math.round(natural.h * crop.h / 100),
      };
    }
    return crop;
  };

  const handleCrop = async () => {
    if (!processedUrl || isProcessing) return;
    const c = resolvedCrop();
    if (c.w < 1 || c.h < 1) {
      showNotification('error', 'Invalid crop dimensions');
      return;
    }
    startProcessing('Cropping…');
    try {
      const url = await cropImage(processedUrl, c.x, c.y, c.w, c.h);
      pushHistory(url);
      showNotification('success', `Cropped to ${c.w}×${c.h}`);
    } catch {
      showNotification('error', 'Crop failed');
    }
    stopProcessing();
  };

  const PRESETS = [
    { label: '1:1',   fn: () => { const s = Math.min(natural.w, natural.h); setCrop({ x: 0, y: 0, w: s, h: s }); setUnit('px'); } },
    { label: '16:9',  fn: () => { const h = Math.round(natural.w * 9/16); setCrop({ x: 0, y: 0, w: natural.w, h }); setUnit('px'); } },
    { label: '4:3',   fn: () => { const h = Math.round(natural.w * 3/4);  setCrop({ x: 0, y: 0, w: natural.w, h }); setUnit('px'); } },
    { label: '9:16',  fn: () => { const w = Math.round(natural.h * 9/16); setCrop({ x: 0, y: 0, w, h: natural.h }); setUnit('px'); } },
    { label: 'Full',  fn: () => { setCrop({ x: 0, y: 0, w: natural.w, h: natural.h }); setUnit('px'); } },
  ];

  const inputClass = "w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors";

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Crop className="w-4 h-4 text-amber-400" />
        <h2 className="text-sm font-bold text-white">Crop</h2>
        {natural.w > 0 && <span className="ml-auto text-xs text-slate-500">{natural.w}×{natural.h}</span>}
      </div>

      {/* Unit toggle */}
      <div className="flex gap-1.5">
        {['px', '%'].map(u => (
          <button key={u} onClick={() => { setUnit(u); setCrop({ x: 0, y: 0, w: u === '%' ? 100 : natural.w, h: u === '%' ? 100 : natural.h }); }}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${unit === u ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}>
            {u}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[['X', 'x'], ['Y', 'y'], ['Width', 'w'], ['Height', 'h']].map(([label, key]) => (
          <div key={key} className="space-y-1">
            <label className="text-xs text-slate-400">{label} ({unit})</label>
            <input type="number" value={crop[key]} onChange={setField(key)} className={inputClass} />
          </div>
        ))}
      </div>

      {/* Aspect presets */}
      <div className="space-y-1.5">
        <p className="text-xs text-slate-500 font-medium">Quick Ratios</p>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map(p => (
            <button key={p.label} onClick={p.fn}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition-colors border border-slate-700 font-medium">
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <button onClick={handleCrop} disabled={isProcessing}
        className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold transition-colors disabled:opacity-50">
        Apply Crop
      </button>
    </div>
  );
}
