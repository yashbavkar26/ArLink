import { useState, useRef } from 'react';
import { Palette, ImageOff } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { applyFilter, FILTER_NAMES } from '../../utils/filters';

const FILTER_CSS = {
  grayscale: 'grayscale(100%)',
  sepia:     'sepia(100%)',
  invert:    'invert(100%)',
  warm:      'sepia(40%) saturate(150%) brightness(105%)',
  cool:      'hue-rotate(200deg) saturate(120%)',
  vintage:   'sepia(50%) contrast(85%) brightness(90%) saturate(80%)',
  vivid:     'saturate(180%) contrast(110%)',
  fade:      'opacity(75%) brightness(120%) saturate(80%)',
  noir:      'grayscale(100%) contrast(140%) brightness(85%)',
};

export default function FiltersTool() {
  const {
    processedUrl, originalUrl,
    pushHistory, resetToOriginal,
    startProcessing, stopProcessing, isProcessing, showNotification,
  } = useAppStore();

  // Snapshot: capture processedUrl the moment this panel opens.
  // Thumbnails and filter apply always work from this snapshot — not the live processedUrl.
  const snapshotRef = useRef(processedUrl);

  const [selected, setSelected] = useState(null);

  const handleApply = async () => {
    if (!snapshotRef.current || !selected || isProcessing) return;
    startProcessing(`Applying ${selected}…`);
    try {
      // Apply on snapshot so filters don't stack
      const url = await applyFilter(snapshotRef.current, selected);
      // Update snapshot — next filter applies from the newly filtered result
      snapshotRef.current = url;
      pushHistory(url);
      setSelected(null);
      showNotification('success', `Filter "${selected}" applied`);
    } catch {
      showNotification('error', 'Failed to apply filter');
    }
    stopProcessing();
  };

  const handleRevertOriginal = () => {
    resetToOriginal();
    snapshotRef.current = originalUrl;
    setSelected(null);
    showNotification('info', 'Reverted to original image');
  };

  const thumbSrc = snapshotRef.current;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-purple-400" />
          <h2 className="text-sm font-bold text-white">Filters</h2>
        </div>
        <button
          onClick={handleRevertOriginal}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/40 text-red-400 text-xs font-medium transition-colors border border-red-800/30"
        >
          <ImageOff className="w-3.5 h-3.5" />
          Revert Original
        </button>
      </div>

      <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-800/20 text-xs text-purple-300 leading-relaxed">
        💡 Thumbnails preview each filter on your current image. Select one and hit <strong>Apply</strong>. Filters don't stack — each applies from the state at panel-open time.
      </div>

      <div className="grid grid-cols-3 gap-2">
        {/* Original thumbnail */}
        <button
          onClick={() => setSelected(null)}
          className={`group relative rounded-xl overflow-hidden aspect-square border-2 transition-all ${selected === null ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-slate-700 hover:border-slate-500'}`}
        >
          {thumbSrc && <img src={thumbSrc} alt="Original" className="w-full h-full object-cover" />}
          <span className="absolute bottom-0 inset-x-0 text-center text-[10px] font-semibold bg-black/60 py-1 text-slate-200">Original</span>
        </button>

        {FILTER_NAMES.map(name => (
          <button
            key={name}
            onClick={() => setSelected(name)}
            className={`group relative rounded-xl overflow-hidden aspect-square border-2 transition-all ${selected === name ? 'border-purple-500 ring-2 ring-purple-500/30' : 'border-slate-700 hover:border-slate-500'}`}
          >
            {thumbSrc && (
              <img
                src={thumbSrc}
                alt={name}
                className="w-full h-full object-cover"
                style={{ filter: FILTER_CSS[name] }}
              />
            )}
            <span className="absolute bottom-0 inset-x-0 text-center text-[10px] font-semibold bg-black/60 py-1 text-slate-200 capitalize">{name}</span>
          </button>
        ))}
      </div>

      <button
        onClick={handleApply}
        disabled={!selected || isProcessing}
        className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-colors disabled:opacity-40"
      >
        {selected ? `Apply "${selected}"` : 'Select a filter above'}
      </button>
    </div>
  );
}
