import { useCallback, useRef, useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Image as ImageIcon, Upload, ShieldOff } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { loadImage, canvasToBlob } from '../utils/imageUtils';

export default function Canvas() {
  const { 
    processedUrl, originalUrl, 
    isProcessing, processingLabel, progress, 
    setOriginalFile, showNotification, 
    blurMode, setBlurMode, pushHistory 
  } = useAppStore();

  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const onDrop = useCallback((files) => {
    const file = files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotification('error', 'Invalid file type. Please drop an image.');
      return;
    }
    setOriginalFile(file);
    showNotification('success', `Loaded: ${file.name}`);
  }, [setOriginalFile, showNotification]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false,
    noClick: !!processedUrl || blurMode,
  });

  const displayUrl = processedUrl || originalUrl;

  const handleMouseDown = (e) => {
    if (!blurMode || !processedUrl) return;
    setIsDrawing(true);
    applyBlur(e);
  };

  const handleMouseMove = (e) => {
    if (!isDrawing || !blurMode) return;
    applyBlur(e);
  };

  const handleMouseUp = async () => {
    if (!isDrawing || !blurMode) return;
    setIsDrawing(false);
    
    // Save the blurred image to history
    const canvas = canvasRef.current;
    if (canvas) {
      const blob = await canvasToBlob(canvas, 'image/png');
      const url = URL.createObjectURL(blob);
      pushHistory(url);
    }
  };

  const applyBlur = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    
    // Scale coordinates
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    
    const brushSize = 40;
    
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
    ctx.clip();
    
    // Use a blur filter and redraw the area
    ctx.filter = 'blur(10px)';
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
  };

  // Initialize canvas when image changes
  useEffect(() => {
    if (displayUrl) {
      loadImage(displayUrl).then(img => {
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
        }
      });
    }
  }, [displayUrl]);

  return (
    <main className="flex-1 flex flex-col bg-slate-950 overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-15%] left-[-5%] w-[40%] h-[40%] bg-blue-600/8 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-15%] right-[-5%] w-[40%] h-[40%] bg-purple-600/8 rounded-full blur-[100px]" />
      </div>

      <div
        {...getRootProps()}
        className={`flex-1 flex items-center justify-center p-6 relative z-10 transition-all duration-200
          ${isDragActive ? 'bg-blue-600/5 border-2 border-dashed border-blue-500/50' : ''}`}
      >
        <input {...getInputProps()} />

        {!displayUrl ? (
          <div className={`flex flex-col items-center gap-6 text-center max-w-lg transition-all duration-300 ${isDragActive ? 'scale-105' : ''}`}>
            <div className={`w-28 h-28 rounded-3xl flex items-center justify-center border-2 border-dashed transition-colors duration-300 ${isDragActive ? 'border-blue-400 bg-blue-500/10' : 'border-slate-700 bg-slate-900/60'}`}>
              {isDragActive
                ? <Upload className="w-12 h-12 text-blue-400 animate-bounce" />
                : <ImageIcon className="w-12 h-12 text-slate-600" />
              }
            </div>
            <div className="space-y-3">
              <h2 className="text-3xl font-extrabold text-white leading-tight">Private Image Editor</h2>
              <p className="text-slate-400">100% Client-side. Your data stays here.</p>
            </div>
          </div>
        ) : (
          <div className="relative max-h-full max-w-full flex flex-col items-center gap-4">
            {blurMode && (
              <div className="absolute top-[-40px] left-0 right-0 flex justify-center animate-fade-in">
                <div className="bg-red-600/20 border border-red-500/50 px-4 py-1 rounded-full flex items-center gap-2 text-red-400 text-xs font-bold">
                  <ShieldOff className="w-3 h-3" />
                  SENSITIVE INFO BLUR MODE ACTIVE
                  <button onClick={() => setBlurMode(false)} className="ml-2 hover:text-white underline">Done</button>
                </div>
              </div>
            )}
            
            <div
              className={`relative rounded-2xl overflow-hidden shadow-2xl border border-slate-800/80 transition-all duration-300 ${isProcessing ? 'scale-[0.98] opacity-50' : ''}`}
              style={{ background: 'repeating-conic-gradient(#1e293b 0% 25%, #0f172a 0% 50%) 0 0 / 20px 20px' }}
            >
              <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                className={`max-h-[calc(100vh-12rem)] max-w-full object-contain block ${blurMode ? 'cursor-crosshair' : ''}`}
                style={{ touchAction: 'none' }}
              />
            </div>

            {isProcessing && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-slate-950/80 backdrop-blur-sm">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-white font-semibold text-sm">{processingLabel}</p>
                  <p className="text-blue-300 text-xs font-medium">{Math.max(0, Math.min(100, Math.round(progress)))}%</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
