import { useState, useRef } from 'react';
import { Sliders, RotateCcw, ImageOff } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { adjustImage } from '../../utils/filters';

const defaults = { brightness: 100, contrast: 100, saturation: 100, blur: 0, sharpen: 0 };

function Slider({ label, min, max, step = 1, value, onChange, unit = '' }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-slate-400 font-medium">{label}</span>
        <span className="text-slate-300 font-mono">{value}{unit}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1.5 appearance-none bg-slate-700 rounded-full accent-blue-500 cursor-pointer"
      />
    </div>
  );
}

export default function BasicTool() {
  const {
    processedUrl, originalUrl,
    pushHistory, resetToOriginal,
    startProcessing, stopProcessing, isProcessing, showNotification,
  } = useAppStore();

  // Snapshot: capture processedUrl the moment this tool panel is opened.
  // All adjustments apply FROM this snapshot so they never stack on each other.
  const snapshotRef = useRef(processedUrl);

  const [adj, setAdj] = useState(defaults);

  const set = (key) => (val) => setAdj(a => ({ ...a, [key]: val }));

  const handleApply = async () => {
    if (!snapshotRef.current || isProcessing) return;
    startProcessing('Applying adjustments…');
    try {
      // Always apply from the snapshot taken when the panel opened
      const url = await adjustImage(snapshotRef.current, adj);
      // Update snapshot so next "Apply" builds on this result
      snapshotRef.current = url;
      pushHistory(url);
      showNotification('success', 'Adjustments applied');
    } catch {
      showNotification('error', 'Failed to apply adjustments');
    }
    stopProcessing();
  };

  const handleResetSliders = () => setAdj(defaults);

  const handleRevertOriginal = () => {
    resetToOriginal();
    snapshotRef.current = originalUrl;
    setAdj(defaults);
    showNotification('info', 'Reverted to original image');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-bold text-white">Adjustments</h2>
        </div>
        <button
          onClick={handleRevertOriginal}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/40 text-red-400 text-xs font-medium transition-colors border border-red-800/30"
          title="Reset image to the original upload"
        >
          <ImageOff className="w-3.5 h-3.5" />
          Revert Original
        </button>
      </div>

      <div className="p-3 rounded-xl bg-blue-950/20 border border-blue-800/20 text-xs text-blue-400 leading-relaxed">
        💡 Adjustments apply from the state when you opened this panel. Hit <strong>Apply</strong> to commit, then adjust further without stacking.
      </div>

      <div className="space-y-4">
        <Slider label="Brightness" min={0} max={200} value={adj.brightness} onChange={set('brightness')} unit="%" />
        <Slider label="Contrast"   min={0} max={200} value={adj.contrast}   onChange={set('contrast')}   unit="%" />
        <Slider label="Saturation" min={0} max={300} value={adj.saturation} onChange={set('saturation')} unit="%" />
        <Slider label="Blur"       min={0} max={20}  value={adj.blur}       onChange={set('blur')}       unit="px" />
        <Slider label="Sharpen"    min={0} max={10}  value={adj.sharpen}    onChange={set('sharpen')} />
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          onClick={handleResetSliders}
          className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition-colors border border-slate-700 flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Sliders
        </button>
        <button
          onClick={handleApply}
          disabled={isProcessing}
          className="py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
        >
          Apply
        </button>
      </div>
    </div>
  );
}
