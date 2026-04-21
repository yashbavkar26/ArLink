import { useRef } from 'react';
import { Upload, RotateCcw, RotateCw, FlipHorizontal, FlipVertical, Undo2, Redo2, Download, Shield } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { rotateImage, flipImage, downloadUrl, blobUrlToBase64 } from '../utils/imageUtils';
import imageCompression from 'browser-image-compression';

const TOOLS = [
  { id: 'basic',    label: 'Adjust',    icon: '⚡' },
  { id: 'filters',  label: 'Filters',   icon: '🎨' },
  { id: 'resize',   label: 'Resize',    icon: '📐' },
  { id: 'crop',     label: 'Crop',      icon: '✂️'  },
  { id: 'ai',       label: 'AI Magic',  icon: '✨' },
  { id: 'onnx',     label: 'ONNX Model',icon: '🤖' },
  { id: 'exif',     label: 'Metadata',  icon: '📋' },
  { id: 'settings', label: 'Settings',  icon: '⚙️'  },
];

export default function Sidebar() {
  const fileRef = useRef();
  const {
    activeTool, setActiveTool,
    originalFile, processedUrl,
    setOriginalFile, pushHistory,
    undo, redo, history, historyIndex,
    startProcessing, stopProcessing, showNotification,
    isProcessing,
  } = useAppStore();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotification('error', 'Please upload a valid image file.');
      return;
    }
    setOriginalFile(file);
    showNotification('success', `Loaded: ${file.name}`);
    e.target.value = '';
  };

  const handleRotate = async (deg) => {
    if (!processedUrl || isProcessing) return;
    startProcessing('Rotating…');
    const url = await rotateImage(processedUrl, deg);
    pushHistory(url);
    stopProcessing();
  };

  const handleFlip = async (dir) => {
    if (!processedUrl || isProcessing) return;
    startProcessing('Flipping…');
    const url = await flipImage(processedUrl, dir);
    pushHistory(url);
    stopProcessing();
  };

  const handleDownload = async () => {
    if (!processedUrl) return;
    const ext = processedUrl.includes('png') ? 'png' : 'jpg';
    downloadUrl(processedUrl, `unruggable-edit.${ext}`);
    showNotification('success', 'Download started!');
  };

  return (
    <aside className="w-72 flex-shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col overflow-hidden shadow-2xl relative z-10">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-base font-black text-white leading-tight">Unruggable</h1>
            <p className="text-[10px] text-slate-400 font-medium tracking-widest uppercase">Photo Editor</p>
          </div>
        </div>
      </div>

      {/* Tool nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {TOOLS.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTool(t.id)}
            disabled={!originalFile && t.id !== 'settings'}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group
              ${activeTool === t.id
                ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-transparent'}
              disabled:opacity-30 disabled:cursor-not-allowed`}
          >
            <span className="text-base leading-none">{t.icon}</span>
            <span>{t.label}</span>
            {activeTool === t.id && (
              <span className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400" />
            )}
          </button>
        ))}
      </nav>

      {/* Quick transform bar */}
      {originalFile && (
        <div className="border-t border-slate-800 px-3 py-3 space-y-2">
          <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold px-1">Quick Transform</p>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { icon: <Undo2 className="w-4 h-4" />, fn: undo, disabled: historyIndex <= 0, label: 'Undo' },
              { icon: <Redo2 className="w-4 h-4" />, fn: redo, disabled: historyIndex >= history.length - 1, label: 'Redo' },
              { icon: <RotateCcw className="w-4 h-4" />, fn: () => handleRotate(-90), label: 'CCW' },
              { icon: <RotateCw className="w-4 h-4" />, fn: () => handleRotate(90), label: 'CW' },
              { icon: <FlipHorizontal className="w-4 h-4" />, fn: () => handleFlip('horizontal'), label: 'Flip H' },
              { icon: <FlipVertical className="w-4 h-4" />, fn: () => handleFlip('vertical'), label: 'Flip V' },
            ].map((btn, i) => (
              <button
                key={i}
                onClick={btn.fn}
                disabled={isProcessing || btn.disabled}
                title={btn.label}
                className="flex items-center justify-center p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {btn.icon}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Upload / Download */}
      <div className="border-t border-slate-800 p-3 space-y-2">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
        <button
          onClick={() => fileRef.current?.click()}
          className="w-full py-2.5 flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all shadow-lg shadow-blue-900/30"
        >
          <Upload className="w-4 h-4" /> Upload Image
        </button>
        {processedUrl && (
          <button
            onClick={handleDownload}
            className="w-full py-2.5 flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-all border border-slate-700"
          >
            <Download className="w-4 h-4" /> Download Result
          </button>
        )}
        <p className="text-center text-[10px] text-slate-600 pt-1">🔒 All processing is 100% local</p>
      </div>
    </aside>
  );
}
