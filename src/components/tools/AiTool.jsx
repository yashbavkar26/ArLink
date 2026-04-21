import { useState, useEffect } from 'react';
import { Sparkles, Scissors, Wand2, EyeOff, ShieldCheck, UserCheck, Car, Loader2, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { removeBackground } from '@imgly/background-removal';
import { blobUrlToBase64, loadImage, canvasToBlob } from '../../utils/imageUtils';
import * as faceapi from '@vladmandic/face-api';
import { createWorker } from 'tesseract.js';

export default function AiTool() {
  const {
    processedUrl, pushHistory,
    startProcessing, stopProcessing, setProgress, isProcessing,
    showNotification,
    openRouterKey, openRouterModel, setActiveTool,
  } = useAppStore();

  const [aiResult, setAiResult] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [prompt, setPrompt] = useState('Identify sensitive areas like license plates or faces.');

  // Preload face models once
  const [modelsLoaded, setModelsLoaded] = useState(false);

  const loadModels = async () => {
    if (modelsLoaded) return true;
    try {
      setStatus('Loading face models...');
      const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      setModelsLoaded(true);
      return true;
    } catch (e) {
      console.error('FaceAPI load error:', e);
      showNotification('error', 'Failed to load face detection models. Check your internet connection.');
      return false;
    }
  };

  const handleRemoveBg = async () => {
    if (!processedUrl || isProcessing) return;
    startProcessing('Removing background...');
    setStatus('Initializing model...');
    try {
      const blob = await removeBackground(processedUrl, {
        progress: (key, cur, total) => {
          const pct = Math.round((cur / total) * 100);
          setProgress(pct);
          setStatus(`Processing: ${pct}%`);
        }
      });
      const url = URL.createObjectURL(blob);
      pushHistory(url);
      showNotification('success', 'Background removed!');
    } catch (e) {
      console.error(e);
      showNotification('error', 'Background removal failed. This may be due to WASM memory limits.');
    }
    stopProcessing();
    setStatus('');
  };

  const handleAutoBlurFaces = async () => {
    if (!processedUrl || isProcessing) return;
    
    startProcessing('Detecting faces...');
    const ready = await loadModels();
    if (!ready) {
      stopProcessing();
      return;
    }

    try {
      setStatus('Analyzing image for faces...');
      const img = await loadImage(processedUrl);
      const detections = await faceapi.detectAllFaces(img, new faceapi.TinyFaceDetectorOptions());
      
      if (detections.length === 0) {
        showNotification('info', 'No faces detected.');
        stopProcessing();
        return;
      }

      setStatus(`Blurring ${detections.length} faces...`);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      detections.forEach(det => {
        const { x, y, width, height } = det.box;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, width, height);
        ctx.clip();
        ctx.filter = 'blur(20px)';
        ctx.drawImage(canvas, 0, 0);
        ctx.restore();
      });

      const blob = await canvasToBlob(canvas, 'image/png');
      const url = URL.createObjectURL(blob);
      pushHistory(url);
      showNotification('success', `Blurred ${detections.length} faces.`);
    } catch (e) {
      console.error(e);
      showNotification('error', 'Face detection runtime error.');
    }
    stopProcessing();
    setStatus('');
  };

  const handleAutoBlurPlates = async () => {
    if (!processedUrl || isProcessing) return;
    startProcessing('Scanning for plates...');
    setStatus('Initializing OCR engine...');
    
    let worker = null;
    try {
      worker = await createWorker('eng', 1, {
        logger: m => {
          if (m.status === 'recognizing text') {
            setProgress(Math.round(m.progress * 100));
            setStatus(`Scanning: ${Math.round(m.progress * 100)}%`);
          }
        }
      });
      
      const { data: { blocks } } = await worker.recognize(processedUrl);

      if (!blocks || blocks.length === 0) {
        showNotification('info', 'No text or plates detected.');
        await worker.terminate();
        stopProcessing();
        return;
      }

      setStatus('Applying privacy filters...');
      const img = await loadImage(processedUrl);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      blocks.forEach(block => {
        const { x0, y0, x1, y1 } = block.bbox;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y0, x1 - x0, y1 - y0);
        ctx.clip();
        ctx.filter = 'blur(15px)';
        ctx.drawImage(canvas, 0, 0);
        ctx.restore();
      });

      const blob = await canvasToBlob(canvas, 'image/png');
      const url = URL.createObjectURL(blob);
      pushHistory(url);
      showNotification('success', `Blurred ${blocks.length} text regions.`);
      
      await worker.terminate();
    } catch (e) {
      console.error('OCR Error:', e);
      showNotification('error', 'Plate detection failed. OCR engine could not start.');
      if (worker) await worker.terminate();
    }
    stopProcessing();
    setStatus('');
  };

  const handleManualBlur = () => {
    showNotification('info', 'Manual Blur Mode: Click and drag on the image.');
    useAppStore.getState().setBlurMode(true);
  };

  const handleAiPrompt = async () => {
    if (!openRouterKey) {
      showNotification('error', 'Add your OpenRouter API key in Settings first.');
      setActiveTool('settings');
      return;
    }
    if (!processedUrl) return;
    setAiLoading(true);
    setAiResult('');
    try {
      const base64 = await blobUrlToBase64(processedUrl);
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openRouterKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
        },
        body: JSON.stringify({
          model: openRouterModel,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: base64 } },
              ],
            },
          ],
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || 'API error');
      }
      const data = await res.json();
      setAiResult(data.choices?.[0]?.message?.content || 'No response');
      showNotification('success', 'AI Analysis complete!');
    } catch (e) {
      console.error(e);
      showNotification('error', `OpenRouter error: ${e.message}`);
    }
    setAiLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-amber-400" />
        <h2 className="text-sm font-bold text-white">AI Magic & Privacy</h2>
      </div>

      {status && (
        <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-3 animate-fade-in">
          <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
          <span className="text-xs text-blue-300 font-medium">{status}</span>
        </div>
      )}

      {/* Privacy Shield */}
      <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
        <div className="flex items-start gap-2">
          <EyeOff className="w-4 h-4 text-red-400 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-white">Privacy Shield</p>
            <p className="text-xs text-slate-500 mt-0.5">Detect & blur sensitive areas.</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleAutoBlurFaces}
            disabled={isProcessing || !processedUrl}
            className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <UserCheck className="w-3.5 h-3.5" />
            Blur Faces
          </button>
          
          <button
            onClick={handleAutoBlurPlates}
            disabled={isProcessing || !processedUrl}
            className="flex-1 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Car className="w-3.5 h-3.5" />
            Blur Plates
          </button>
        </div>
        
        <button
          onClick={handleManualBlur}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold transition-all border border-slate-700 flex items-center justify-center gap-2"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Manual Blur Brush
        </button>
      </div>

      {/* Background Removal */}
      <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
        <div className="flex items-start gap-2">
          <Scissors className="w-4 h-4 text-purple-400 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-white">Background Removal</p>
            <p className="text-xs text-slate-500 mt-0.5">Local WASM processing.</p>
          </div>
        </div>
        <button
          onClick={handleRemoveBg}
          disabled={isProcessing || !processedUrl}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-semibold transition-all disabled:opacity-50 shadow-lg shadow-purple-900/20"
        >
          {isProcessing ? 'Processing...' : 'Remove Background'}
        </button>
      </div>

      {/* AI Analysis */}
      <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
        <div className="flex items-start gap-2">
          <Wand2 className="w-4 h-4 text-blue-400 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-white">AI Analysis (Free)</p>
            <p className="text-xs text-slate-500 mt-0.5">Ask questions about the image.</p>
          </div>
        </div>

        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          rows={3}
          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white resize-none focus:outline-none focus:border-blue-500 transition-colors"
          placeholder="Ask AI about the image..."
        />

        <button
          onClick={handleAiPrompt}
          disabled={aiLoading || !processedUrl}
          className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
        >
          {aiLoading ? 'Analyzing...' : 'Analyze with AI'}
        </button>

        {aiResult && (
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-300 leading-relaxed max-h-40 overflow-y-auto">
            {aiResult}
          </div>
        )}
      </div>

      <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800 flex items-start gap-2">
        <AlertTriangle className="w-3.5 h-3.5 text-slate-500 flex-shrink-0 mt-0.5" />
        <p className="text-[10px] text-slate-500 leading-tight">
          AI models run in browser. Performance depends on your hardware. Background removal requires significant WASM memory.
        </p>
      </div>
    </div>
  );
}
