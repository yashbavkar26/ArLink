import { useState, useEffect } from 'react';
import { FileText, Copy } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { getImageMeta } from '../../utils/imageUtils';

export default function ExifTool() {
  const { originalFile } = useAppStore();
  const [meta, setMeta] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (originalFile) getImageMeta(originalFile).then(setMeta);
  }, [originalFile]);

  const handleCopy = () => {
    if (!meta) return;
    navigator.clipboard.writeText(JSON.stringify(meta, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const rows = meta ? [
    ['File Name', meta.fileName],
    ['File Size', meta.fileSize],
    ['MIME Type', meta.mimeType],
    ['Width', `${meta.width} px`],
    ['Height', `${meta.height} px`],
    ['Aspect Ratio', meta.aspectRatio],
    ['Last Modified', meta.lastModified],
  ] : [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-sky-400" />
          <h2 className="text-sm font-bold text-white">Image Metadata</h2>
        </div>
        {meta && (
          <button onClick={handleCopy} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition-colors border border-slate-700">
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Copied!' : 'Copy JSON'}
          </button>
        )}
      </div>

      {!meta ? (
        <p className="text-sm text-slate-500 text-center py-8">Upload an image to view metadata.</p>
      ) : (
        <div className="rounded-xl border border-slate-800 overflow-hidden">
          <table className="w-full text-sm">
            <tbody>
              {rows.map(([k, v], i) => (
                <tr key={k} className={`${i % 2 === 0 ? 'bg-slate-900/40' : 'bg-slate-900/20'} border-b border-slate-800 last:border-0`}>
                  <td className="px-4 py-2.5 text-xs font-semibold text-slate-400 w-32">{k}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-200 font-mono break-all">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800">
        <p className="text-xs text-slate-500 leading-relaxed">
          Only basic browser-readable metadata is shown. EXIF tags (GPS, camera model) require a dedicated EXIF library and are intentionally excluded to protect your privacy.
        </p>
      </div>
    </div>
  );
}
