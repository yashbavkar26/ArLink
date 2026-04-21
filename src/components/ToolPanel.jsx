import { useAppStore } from '../store/useAppStore';
import BasicTool    from './tools/BasicTool';
import FiltersTool  from './tools/FiltersTool';
import ResizeTool   from './tools/ResizeTool';
import CropTool     from './tools/CropTool';
import AiTool       from './tools/AiTool';
import OnnxTool     from './tools/OnnxTool';
import ExifTool     from './tools/ExifTool';
import SettingsTool from './tools/SettingsTool';

const PANEL_MAP = {
  basic:    BasicTool,
  filters:  FiltersTool,
  resize:   ResizeTool,
  crop:     CropTool,
  ai:       AiTool,
  onnx:     OnnxTool,
  exif:     ExifTool,
  settings: SettingsTool,
};

export default function ToolPanel() {
  const { activeTool, originalFile } = useAppStore();

  const Component = PANEL_MAP[activeTool];

  if (!Component) return null;

  // Only block non-settings tools if no image is loaded
  const needsImage = activeTool !== 'settings';
  if (needsImage && !originalFile) {
    return (
      <div className="w-72 flex-shrink-0 border-l border-slate-800 bg-slate-900/60 p-6 flex flex-col items-center justify-center gap-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center border border-slate-700">
          <span className="text-3xl">🖼️</span>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-300">No image loaded</p>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">Upload an image using the sidebar button to use this tool.</p>
        </div>
      </div>
    );
  }

  return (
    <aside className="w-72 flex-shrink-0 border-l border-slate-800 bg-slate-900/60 backdrop-blur-xl flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
        <Component />
      </div>
    </aside>
  );
}
