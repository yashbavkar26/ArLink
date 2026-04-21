import { useState } from 'react';
import { Settings, Key, Eye, EyeOff, Shield } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

const OR_MODELS = [
  { id: 'meta-llama/llama-4-maverick:free', label: 'Llama 4 Maverick (Free)' },
  { id: 'google/gemini-2.0-flash-exp:free',  label: 'Gemini 2.0 Flash (Free)' },
  { id: 'google/gemini-2.0-pro-exp-02-05:free', label: 'Gemini 2.0 Pro (Free)' },
  { id: 'mistralai/mistral-7b-instruct:free', label: 'Mistral 7B (Free)' },
];

export default function SettingsTool() {
  const { openRouterKey, setOpenRouterKey, openRouterModel, setOpenRouterModel } = useAppStore();
  const [showKey, setShowKey] = useState(false);
  const [keyDraft, setKeyDraft] = useState(openRouterKey);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setOpenRouterKey(keyDraft.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Settings className="w-4 h-4 text-slate-400" />
        <h2 className="text-sm font-bold text-white">Settings</h2>
      </div>

      <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-950/30 border border-emerald-800/30">
        <Shield className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-emerald-300">Privacy First</p>
          <p className="text-xs text-emerald-700 leading-relaxed">
            Your API key is stored only in localStorage and sent directly to OpenRouter. No middle-man.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
          <Key className="w-4 h-4 text-amber-400" />
          OpenRouter API Key
        </label>
        <div className="relative">
          <input
            type={showKey ? 'text' : 'password'}
            value={keyDraft}
            onChange={e => setKeyDraft(e.target.value)}
            placeholder="sk-or-v1-..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 pr-10 text-sm text-white font-mono focus:outline-none focus:border-amber-500 transition-colors"
          />
          <button
            onClick={() => setShowKey(s => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
          >
            {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <button
          onClick={handleSave}
          className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-colors ${saved ? 'bg-emerald-700 text-white' : 'bg-amber-600 hover:bg-amber-500 text-white'}`}
        >
          {saved ? '✓ Saved' : 'Save Key'}
        </button>
      </div>

      <div className="space-y-3">
        <label className="text-sm font-semibold text-slate-300">Default Vision Model (Free)</label>
        <div className="space-y-1.5">
          {OR_MODELS.map(m => (
            <button
              key={m.id}
              onClick={() => setOpenRouterModel(m.id)}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm transition-colors border ${openRouterModel === m.id ? 'bg-blue-600/20 border-blue-500/40 text-blue-300' : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'}`}
            >
              <span className="font-medium">{m.label}</span>
              {openRouterModel === m.id && <span className="w-2 h-2 rounded-full bg-blue-400" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
