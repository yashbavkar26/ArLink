import { useState, useRef } from 'react';
import { Bot, Upload, Play, AlertCircle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { loadImage, canvasToBlob } from '../../utils/imageUtils';
import { ensureOnnxWasmReady } from '../../utils/onnxWasmLoader';

export default function OnnxTool() {
  const { processedUrl, pushHistory, startProcessing, stopProcessing, setProgress, isProcessing, showNotification } = useAppStore();

  const [modelFile, setModelFile] = useState(null);
  const [modelName, setModelName] = useState('');
  const [inputSize, setInputSize] = useState({ w: 320, h: 320 });
  const [log, setLog] = useState([]);
  const modelRef = useRef(null);

  const addLog = (msg) => setLog(l => [...l.slice(-20), msg]);

  const handleModelUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.name.endsWith('.onnx')) {
      showNotification('error', 'Please select a valid .onnx file');
      return;
    }
    setModelFile(file);
    setModelName(file.name);
    modelRef.current = null; // reset session
    addLog(`Model file selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`);
    showNotification('success', `Model loaded: ${file.name}`);
  };

  const handleRunInference = async () => {
    if (!modelFile || !processedUrl || isProcessing) return;
    startProcessing('Preparing ONNX runtime...');
    setProgress(5);
    addLog('Starting ONNX Runtime Web session...');

    try {
      // Dynamically import to keep initial bundle small
      const ort = await import('onnxruntime-web');
      await ensureOnnxWasmReady(
        ort,
        (value) => setProgress(value),
        (msg) => addLog(msg),
      );

      setProgress(45);
      addLog('ONNX Runtime loaded');

      // Create session if not cached
      if (!modelRef.current) {
        addLog('Creating inference session…');
        const arrayBuffer = await modelFile.arrayBuffer();
        modelRef.current = await ort.InferenceSession.create(arrayBuffer, {
          executionProviders: ['wasm'],
        });
        addLog(`Session ready. Inputs: ${modelRef.current.inputNames.join(', ')}`);
        addLog(`Outputs: ${modelRef.current.outputNames.join(', ')}`);
      }

      setProgress(55);
      addLog('Pre-processing image…');

      // Pre-process: resize to input size, normalise [0,1]
      const img = await loadImage(processedUrl);
      const canvas = document.createElement('canvas');
      canvas.width = inputSize.w;
      canvas.height = inputSize.h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, inputSize.w, inputSize.h);
      const pixel = ctx.getImageData(0, 0, inputSize.w, inputSize.h).data;

      // NCHW float32 [1, 3, H, W]
      const float32 = new Float32Array(1 * 3 * inputSize.h * inputSize.w);
      const total = inputSize.w * inputSize.h;
      for (let i = 0; i < total; i++) {
        float32[i]           = pixel[i * 4] / 255;       // R
        float32[total + i]   = pixel[i * 4 + 1] / 255;   // G
        float32[2 * total + i] = pixel[i * 4 + 2] / 255; // B
      }

      const inputName = modelRef.current.inputNames[0];
      const tensor = new ort.Tensor('float32', float32, [1, 3, inputSize.h, inputSize.w]);
      const feeds = { [inputName]: tensor };

      setProgress(75);
      addLog('Running inference…');
      const results = await modelRef.current.run(feeds);

      const outName = modelRef.current.outputNames[0];
      const outData = results[outName].data;
      addLog(`Output "${outName}" shape: [${results[outName].dims.join(', ')}]`);

      // If output looks like a mask (same spatial dims), visualise it
      const outH = results[outName].dims.at(-2) || inputSize.h;
      const outW = results[outName].dims.at(-1) || inputSize.w;
      if (outData.length >= outH * outW) {
        addLog('Visualising output mask…');
        const outCanvas = document.createElement('canvas');
        outCanvas.width = outW;
        outCanvas.height = outH;
        const outCtx = outCanvas.getContext('2d');
        const outPixels = outCtx.createImageData(outW, outH);

        const min = Math.min(...outData);
        const max = Math.max(...outData);
        const range = max - min || 1;

        for (let i = 0; i < outW * outH; i++) {
          const v = Math.round(((outData[i] - min) / range) * 255);
          outPixels.data[i * 4] = v;
          outPixels.data[i * 4 + 1] = v;
          outPixels.data[i * 4 + 2] = v;
          outPixels.data[i * 4 + 3] = 255;
        }
        outCtx.putImageData(outPixels, 0, 0);
        const blob = await canvasToBlob(outCanvas, 'image/png');
        const url = URL.createObjectURL(blob);
        pushHistory(url);
        showNotification('success', 'Inference complete — output shown in canvas');
      } else {
        addLog(`Raw output (first 10): ${Array.from(outData.slice(0, 10)).map(v => v.toFixed(4)).join(', ')}`);
        showNotification('info', 'Inference complete — non-spatial output logged');
      }

      setProgress(100);
    } catch (e) {
      console.error(e);
      addLog(`ERROR: ${e.message}`);
      showNotification('error', `Inference failed: ${e.message}`);
    }

    stopProcessing();
  };

  const modelInput = useRef();

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Bot className="w-4 h-4 text-emerald-400" />
        <h2 className="text-sm font-bold text-white">Run Local ONNX Model</h2>
      </div>

      <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-800/30 text-xs text-blue-300 leading-relaxed">
        Upload any <code className="bg-blue-900/40 px-1 rounded">.onnx</code> model file.
        Inference runs 100% in your browser via ONNX Runtime Web (WASM). Nothing is uploaded.
      </div>

      {/* Model upload */}
      <div className="space-y-2">
        <p className="text-xs text-slate-400 font-medium">Step 1: Load ONNX Model</p>
        <input ref={modelInput} type="file" accept=".onnx" className="hidden" onChange={handleModelUpload} />
        <button
          onClick={() => modelInput.current?.click()}
          className="w-full py-2.5 flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors border border-slate-700 border-dashed"
        >
          <Upload className="w-4 h-4 text-emerald-400" />
          {modelName || 'Select .onnx file'}
        </button>
      </div>

      {/* Input tensor size */}
      <div className="space-y-2">
        <p className="text-xs text-slate-400 font-medium">Step 2: Input Tensor Size (H×W)</p>
        <div className="grid grid-cols-2 gap-2">
          {[['Width', 'w'], ['Height', 'h']].map(([label, key]) => (
            <div key={key} className="space-y-1">
              <label className="text-xs text-slate-500">{label}</label>
              <input
                type="number" value={inputSize[key]}
                onChange={e => setInputSize(s => ({ ...s, [key]: Number(e.target.value) }))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
          ))}
        </div>
        <p className="text-[10px] text-slate-600">Common sizes: 224×224 (classification), 320×320 (detection), 512×512 (segmentation)</p>
      </div>

      {/* Run */}
      <button
        onClick={handleRunInference}
        disabled={!modelFile || !processedUrl || isProcessing}
        className="w-full py-2.5 flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold transition-colors disabled:opacity-40"
      >
        <Play className="w-4 h-4" />
        Run Inference
      </button>

      {/* Log */}
      {log.length > 0 && (
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1 max-h-48 overflow-y-auto">
          <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-2">Console</p>
          {log.map((line, i) => (
            <p key={i} className={`text-xs font-mono ${line.startsWith('ERROR') ? 'text-red-400' : 'text-slate-400'}`}>&gt; {line}</p>
          ))}
        </div>
      )}
    </div>
  );
}
