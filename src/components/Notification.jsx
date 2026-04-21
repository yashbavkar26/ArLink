import { useEffect, useRef } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

const ICONS = {
  success: <CheckCircle className="w-5 h-5 text-emerald-400" />,
  error:   <AlertCircle  className="w-5 h-5 text-red-400" />,
  info:    <Info          className="w-5 h-5 text-blue-400" />,
};

const COLORS = {
  success: 'border-emerald-500/30 bg-emerald-950/60',
  error:   'border-red-500/30 bg-red-950/60',
  info:    'border-blue-500/30 bg-blue-950/60',
};

export default function Notification() {
  const { notification } = useAppStore();
  if (!notification) return null;

  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-xl shadow-2xl max-w-sm animate-slide-up ${COLORS[notification.type]}`}>
      {ICONS[notification.type]}
      <p className="text-sm text-slate-200 leading-snug">{notification.message}</p>
    </div>
  );
}
