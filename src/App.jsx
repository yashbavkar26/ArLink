import Sidebar       from './components/Sidebar';
import Canvas        from './components/Canvas';
import ToolPanel     from './components/ToolPanel';
import Notification  from './components/Notification';

export default function App() {
  return (
    <div className="h-screen flex overflow-hidden bg-slate-950 text-slate-200" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* Left sidebar: nav + quick transforms */}
      <Sidebar />

      {/* Centre: main canvas / drop zone */}
      <Canvas />

      {/* Right: active tool panel */}
      <ToolPanel />

      {/* Global toast notifications */}
      <Notification />
    </div>
  );
}
